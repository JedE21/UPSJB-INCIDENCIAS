"use server";

import { headers, cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createClientEfimero } from "@/lib/supabase/efimero";
import { getSesion } from "@/lib/auth/session";
import type { EstadoAccion, EstadoOTP } from "@/lib/auth/types";
import { destinoInterno } from "@/lib/auth/institucional";
import { correoInstitucional } from "@/lib/auth/institucional";
import { seguridadBackend } from "@/lib/auth/seguridad-backend";
import { homeDeRoles } from "@/lib/auth/roles";

/**
 * SERVER ACTIONS DE AUTENTICACIÓN · SIR-UPSJB
 *
 * Las CREDENCIALES las gestiona exclusivamente Supabase Auth (auth.users):
 * aquí NUNCA se lee ni escribe una contraseña en perfiles ni en ninguna tabla
 * propia. perfiles almacena solo información complementaria (nombres, docs,
 * contacto) — ver migración 0001 y docs/01.
 *
 * Contratos con la UI (useActionState):
 *  · Con éxito de login → redirect() al home del panel del rol.
 *  · Con éxito de recovery/reset → redirect() a la página informativa.
 *  · Errores → { error: "mensaje humano" } (nunca datos internos).
 */

/** Solo corre en servidor; blinda contra uso accidental desde el browser. */
function assertServer(): void {
  if (typeof window !== "undefined") {
    throw new Error("Las acciones de autenticación solo corren en el servidor.");
  }
}

/** Origen de la petición para los enlaces de email (recovery/reset). */
async function origenSitio(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

// ============================================================================
// 1. LOGIN PASSWORDLESS (OTP POR CORREO INSTITUCIONAL)
//
// Flujo real en dos pasos sobre Supabase Auth:
//   1) signInWithOtp({ shouldCreateUser: false }) → GoTrue genera un token de
//      un solo uso y lo envía al buzón. NUNCA crea cuentas desde el login: el
//      alta institucional pasa por registro + aprobación administrativa.
//   2) verifyOtp({ type: "email" }) → valida el token, establece la sesión y
//      recién entonces se resuelve el rol y el panel de destino.
//
// Antes este bloque redirigía al panel inmediatamente después de pedir el
// código: no se verificaba nada y el código del correo no se usaba. Ese era el
// defecto funcional, además de la plantilla de correo (ver
// supabase/templates/otp-acceso.html).
// ============================================================================

const OTP_COOLDOWN_MS = 45_000;
const OTP_INTENTOS_MAX = 8;
const OTP_VENTANA_MS = 15 * 60_000;

function enmascararCorreo(correo: string): string {
  const [usuario, dominio] = correo.split("@");
  const visible = usuario.slice(0, 2);
  return `${visible}${"*".repeat(Math.max(2, Math.min(6, usuario.length - 2)))}@${dominio}`;
}

/** Estado de intentos OTP en cookies httpOnly (complementa el límite de GoTrue). */
interface ControlOtp {
  envio: number;
  intentos: number;
  desde: number;
}

async function leerControlOtp(): Promise<ControlOtp> {
  const bruto = (await cookies()).get("sir_otp")?.value;
  if (!bruto) return { envio: 0, intentos: 0, desde: 0 };
  try {
    const datos = JSON.parse(bruto) as Partial<ControlOtp>;
    return {
      envio: Number(datos.envio) || 0,
      intentos: Number(datos.intentos) || 0,
      desde: Number(datos.desde) || 0,
    };
  } catch {
    return { envio: 0, intentos: 0, desde: 0 };
  }
}

async function guardarControlOtp(control: ControlOtp): Promise<void> {
  try {
    (await cookies()).set("sir_otp", JSON.stringify(control), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 30,
    });
  } catch {
    // Sin permiso de escritura (p. ej. render en RSC): el límite de GoTrue sigue activo.
  }
}

/** Paso 1 · solicitar (o reenviar) el código de acceso. */
export async function solicitarCodigoOTP(
  _estadoPrevio: EstadoOTP | null,
  formData: FormData,
): Promise<EstadoOTP> {
  assertServer();

  const correo = correoInstitucional(formData.get("correo"));
  if (!correo) {
    return { error: "Utiliza exclusivamente tu correo institucional @upsjb.edu.pe." };
  }

  const control = await leerControlOtp();
  const ahora = Date.now();
  if (control.envio > 0 && ahora - control.envio < OTP_COOLDOWN_MS) {
    const espera = Math.ceil((OTP_COOLDOWN_MS - (ahora - control.envio)) / 1000);
    return { error: `Espera ${espera} s antes de solicitar otro código.`, correo };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: correo,
    options: {
      // Solo cuentas ya habilitadas por el registro institucional.
      shouldCreateUser: false,
      // Sin enlace mágico: el correo debe mostrar el token de 6 dígitos.
      emailRedirectTo: undefined,
    },
  });

  if (error) {
    const mensaje = error.message.toLowerCase();
    if (mensaje.includes("signups not allowed") || mensaje.includes("user not found")) {
      return {
        error:
          "No existe una cuenta habilitada con ese correo. Si eres estudiante o docente nuevo, solicita acceso.",
        correo,
      };
    }
    if (mensaje.includes("rate limit") || error.status === 429) {
      return { error: "Demasiadas solicitudes. Espera un minuto e inténtalo nuevamente.", correo };
    }
    return { error: "No se pudo enviar el código. Intenta nuevamente en unos minutos.", correo };
  }

  await guardarControlOtp({ envio: ahora, intentos: 0, desde: ahora });

  return {
    error: null,
    correo,
    exito: `Enviamos un código de 6 dígitos a ${enmascararCorreo(correo)}.`,
  };
}

/** Paso 2 · verificar el código y establecer la sesión autenticada. */
export async function verificarCodigoOTP(
  _estadoPrevio: EstadoOTP | null,
  formData: FormData,
): Promise<EstadoOTP> {
  assertServer();

  const correo = correoInstitucional(formData.get("correo"));
  const token = String(formData.get("codigo") ?? "").replace(/\D/g, "");

  if (!correo) {
    return { error: "Solicita un código nuevo con tu correo institucional." };
  }
  if (!/^\d{6}$/.test(token)) {
    return { error: "Ingresa los 6 dígitos del código recibido.", correo };
  }

  const control = await leerControlOtp();
  const ahora = Date.now();
  const vigente = ahora - control.desde < OTP_VENTANA_MS;
  if (vigente && control.intentos >= OTP_INTENTOS_MAX) {
    return {
      error: "Alcanzaste el máximo de intentos. Solicita un código nuevo.",
      correo,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ email: correo, token, type: "email" });

  if (error) {
    await guardarControlOtp({
      envio: control.envio,
      intentos: vigente ? control.intentos + 1 : 1,
      desde: vigente ? control.desde : ahora,
    });

    const mensaje = error.message.toLowerCase();
    if (mensaje.includes("expired")) {
      return { error: "El código venció. Solicita uno nuevo.", correo };
    }
    return { error: "Código incorrecto. Revisa el último correo recibido.", correo };
  }

  // Sesión establecida. Se resuelve el rol desde BD y el destino por jerarquía.
  const sesion = await getSesion();
  const destino =
    destinoInterno(formData.get("siguiente")) ??
    (sesion ? homeDeRoles(sesion.roles) : "/mis-incidencias");

  await guardarControlOtp({ envio: 0, intentos: 0, desde: 0 });
  revalidatePath("/", "layout");

  return { error: null, exito: "Acceso verificado", destino };
}

// ============================================================================
// 1b. LOGIN CON CONTRASEÑA (LEGACY - para usuarios existentes)
// ============================================================================
export async function iniciarSesion(
  _estadoPrevio: EstadoAccion | null,
  formData: FormData,
): Promise<EstadoAccion> {
  assertServer();

  const correo = String(formData.get("correo") ?? "").trim().toLowerCase();
  const contrasena = String(formData.get("contrasena") ?? "");

  if (!correo || !contrasena) {
    return { error: "Ingresa tu correo y contraseña." };
  }

  const supabase = await createClient();

  const { error } = await supabase.auth.signInWithPassword({ email: correo, password: contrasena });

  if (error) {
    const mensaje =
      error.message === "Invalid login credentials"
        ? "Correo o contraseña incorrectos."
        : error.message === "Email not confirmed"
          ? "Tu cuenta aún no fue confirmada. Revisa tu correo."
          : "No se pudo iniciar sesión. Intenta nuevamente.";
    return { error: mensaje };
  }

  // MFA deshabilitado temporalmente: obtener sesión y redirigir al panel
  const sesion = await getSesion();
  const destino = destinoInterno(formData.get("siguiente")) ?? (sesion ? homeDeRoles(sesion.roles) : "/");
  redirect(destino);
}

// ============================================================================
// 2. LOGOUT
// ============================================================================
export async function cerrarSesion(): Promise<void> {
  assertServer();

  const supabase = await createClient();
  await supabase.rpc("sir_revocar_sesion_actual");
  await supabase.auth.signOut();

  revalidatePath("/", "layout");
  redirect("/login?cerrado=1");
}

// ============================================================================
// 3. RECUPERACIÓN DE CONTRASEÑA (envía el correo con enlace mágico)
// ============================================================================
export async function recuperarContrasena(
  _estadoPrevio: EstadoAccion | null,
  formData: FormData,
): Promise<EstadoAccion> {
  assertServer();

  const correo = String(formData.get("correo") ?? "").trim().toLowerCase();
  if (!correo) return { error: "Ingresa el correo de tu cuenta." };

  const supabase = await createClient();
  const redirectTo = `${await origenSitio()}/auth/callback?tipo=recuperacion`;

  const { error } = await supabase.auth.resetPasswordForEmail(correo, { redirectTo });

  // Respuesta neutra: no revelar si el correo existe o no (enumeración).
  if (error) {
    return { error: "No se pudo enviar el correo. Intenta nuevamente." };
  }

  return {
    error: null,
    exito:
      "Si el correo corresponde a una cuenta activa, recibirás un enlace para restablecer tu contraseña. Revisa también tu carpeta de spam.",
  };
}

// ============================================================================
// 4. RESTABLECER CONTRASEÑA (llega desde el enlace del correo)
// ============================================================================
export async function restablecerContrasena(
  _estadoPrevio: EstadoAccion | null,
  formData: FormData,
): Promise<EstadoAccion> {
  assertServer();

  const contrasena = String(formData.get("contrasena") ?? "");
  const confirmacion = String(formData.get("confirmacion") ?? "");

  if (contrasena.length < 8) {
    return { error: "La contraseña debe tener al menos 8 caracteres." };
  }
  if (contrasena !== confirmacion) {
    return { error: "Las contraseñas no coinciden." };
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/restablecer?estado=enlace-invalido");
  }

  const { error } = await supabase.auth.updateUser({ password: contrasena });
  if (error) {
    return { error: "No se pudo actualizar la contraseña. Solicita un nuevo enlace." };
  }

  redirect("/restablecer?estado=exito");
}

// ============================================================================
// 5. PERFIL: actualizar datos complementarios (NUNCA credenciales)
// ============================================================================
export async function actualizarPerfil(
  _estadoPrevio: EstadoAccion | null,
  formData: FormData,
): Promise<EstadoAccion> {
  assertServer();
  if (!(await getSesion())) return { error: "Completa la verificación de identidad." };

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesión expirada. Vuelve a iniciar sesión." };

  const nombres = String(formData.get("nombres") ?? "").trim();
  const apellidoPaterno = String(formData.get("apellido_paterno") ?? "").trim();
  const apellidoMaterno = String(formData.get("apellido_materno") ?? "").trim();
  const telefono = String(formData.get("telefono") ?? "").trim();
  const documento = String(formData.get("documento") ?? "").trim();

  if (!nombres || !apellidoPaterno) {
    return { error: "Nombres y apellido paterno son obligatorios." };
  }
  if (telefono && !/^[0-9+\-\s()]{6,20}$/.test(telefono)) {
    return { error: "El teléfono no tiene un formato válido." };
  }

  // RLS garantiza que solo pueda actualizar SU fila (p_perfiles_update).
  const { error } = await supabase
    .from("perfiles")
    .update({
      nombres,
      apellido_paterno: apellidoPaterno,
      apellido_materno: apellidoMaterno || null,
      telefono: telefono || null,
      documento: documento || null,
    })
    .eq("id", user.id);

  if (error) {
    return { error: "No se pudo guardar el perfil. Intenta nuevamente." };
  }

  revalidatePath("/perfil");
  revalidatePath("/tecnico/perfil");
  revalidatePath("/admin/usuarios");
  return { error: null, exito: "Perfil actualizado correctamente." };
}

// ============================================================================
// 6. PERFIL: cambiar contraseña (cuenta logueada, sección "Seguridad")
// ============================================================================
export async function cambiarContrasena(
  _estadoPrevio: EstadoAccion | null,
  formData: FormData,
): Promise<EstadoAccion> {
  assertServer();
  const sesionCompleta = await getSesion();
  if (!sesionCompleta) return { error: "Completa la verificación de identidad." };

  const actual = String(formData.get("actual") ?? "");
  const nueva = String(formData.get("nueva") ?? "");
  const confirmacion = String(formData.get("confirmacion") ?? "");

  if (nueva.length < 8) return { error: "La nueva contraseña debe tener al menos 8 caracteres." };
  if (nueva !== confirmacion) return { error: "Las contraseñas no coinciden." };

  const supabase = await createClient();
  const correo = sesionCompleta.correo;

  // Verificación de la contraseña actual con un cliente EFÍMERO (no toca las
  // cookies de la sesión activa del usuario).
  const { error: errorVerificacion } = await (await createClientEfimero()).auth.signInWithPassword({
    email: correo,
    password: actual,
  });

  if (errorVerificacion) {
    return { error: "La contraseña actual no es correcta." };
  }

  const { error } = await supabase.auth.updateUser({ password: nueva });
  if (error) {
    return { error: "No se pudo cambiar la contraseña. Intenta nuevamente." };
  }

  return { error: null, exito: "Contraseña actualizada correctamente." };
}

// ============================================================================
// 7. REGISTRO DE NUEVOS USUARIOS (ALUMNO / DOCENTE)
// ============================================================================

type TipoRegistro = "ALUMNO" | "DOCENTE";

interface DatosRegistroAlumno {
  nombres: string;
  apellido_paterno: string;
  apellido_materno: string;
  codigo_universitario: string;
  documento: string;
  carrera: string;
  sede: string;
  telefono: string;
}

interface DatosRegistroDocente {
  nombres: string;
  apellido_paterno: string;
  apellido_materno: string;
  codigo_docente: string;
  documento: string;
  facultad: string;
  area_academica: string;
  sede: string;
  telefono: string;
}

function validarAlumno(datos: FormData): { ok: boolean; error?: string; datos?: DatosRegistroAlumno } {
  const nombres = String(datos.get("nombres") ?? "").trim();
  const apellido_paterno = String(datos.get("apellido_paterno") ?? "").trim();
  const apellido_materno = String(datos.get("apellido_materno") ?? "").trim();
  const codigo_universitario = String(datos.get("codigo_universitario") ?? "").trim();
  const documento = String(datos.get("documento") ?? "").trim();
  const carrera = String(datos.get("carrera") ?? "").trim();
  const sede = String(datos.get("sede") ?? "").trim();
  const telefono = String(datos.get("telefono") ?? "").trim();

  if (!nombres || !apellido_paterno || !apellido_materno) {
    return { ok: false, error: "Completa tus nombres y apellidos." };
  }
  if (!codigo_universitario) {
    return { ok: false, error: "El código universitario es obligatorio." };
  }
  if (!documento) {
    return { ok: false, error: "El documento de identidad es obligatorio." };
  }
  if (!carrera) {
    return { ok: false, error: "La carrera profesional es obligatoria." };
  }
  if (!sede) {
    return { ok: false, error: "La sede es obligatoria." };
  }
  if (!telefono || !/^[0-9+\-\s()]{6,20}$/.test(telefono)) {
    return { ok: false, error: "El teléfono de contacto no tiene un formato válido." };
  }

  return { ok: true, datos: { nombres, apellido_paterno, apellido_materno, codigo_universitario, documento, carrera, sede, telefono } };
}

function validarDocente(datos: FormData): { ok: boolean; error?: string; datos?: DatosRegistroDocente } {
  const nombres = String(datos.get("nombres") ?? "").trim();
  const apellido_paterno = String(datos.get("apellido_paterno") ?? "").trim();
  const apellido_materno = String(datos.get("apellido_materno") ?? "").trim();
  const codigo_docente = String(datos.get("codigo_docente") ?? "").trim();
  const documento = String(datos.get("documento") ?? "").trim();
  const facultad = String(datos.get("facultad") ?? "").trim();
  const area_academica = String(datos.get("area_academica") ?? "").trim();
  const sede = String(datos.get("sede") ?? "").trim();
  const telefono = String(datos.get("telefono") ?? "").trim();

  if (!nombres || !apellido_paterno || !apellido_materno) {
    return { ok: false, error: "Completa tus nombres y apellidos." };
  }
  if (!documento) {
    return { ok: false, error: "El documento de identidad es obligatorio." };
  }
  if (!facultad) {
    return { ok: false, error: "La facultad o escuela académica es obligatoria." };
  }
  if (!area_academica) {
    return { ok: false, error: "El área académica es obligatoria." };
  }
  if (!sede) {
    return { ok: false, error: "La sede es obligatoria." };
  }
  if (!telefono || !/^[0-9+\-\s()]{6,20}$/.test(telefono)) {
    return { ok: false, error: "El teléfono de contacto no tiene un formato válido." };
  }

  return { ok: true, datos: { nombres, apellido_paterno, apellido_materno, codigo_docente, documento, facultad, area_academica, sede, telefono } };
}

function construirDatosRegistro(tipo: TipoRegistro, datos: DatosRegistroAlumno | DatosRegistroDocente) {
  const base = {
    nombres: datos.nombres,
    apellido_paterno: datos.apellido_paterno,
    apellido_materno: datos.apellido_materno,
    documento: datos.documento,
    telefono: datos.telefono,
    sede: datos.sede,
  };

  if (tipo === "ALUMNO") {
    const d = datos as DatosRegistroAlumno;
    return {
      ...base,
      codigo_universitario: d.codigo_universitario,
      carrera: d.carrera,
      tipo: "ALUMNO",
      rol: "ESTUDIANTE",
    };
  } else {
    const d = datos as DatosRegistroDocente;
    return {
      ...base,
      codigo_docente: d.codigo_docente,
      facultad: d.facultad,
      area_academica: d.area_academica,
      tipo: "DOCENTE",
      rol: "DOCENTE",
    };
  }
}

export async function registrarUsuario(
  _estadoPrevio: EstadoAccion | null,
  formData: FormData,
): Promise<EstadoAccion> {
  assertServer();

  const tipo = String(formData.get("tipo") ?? "").toUpperCase() as TipoRegistro;
  if (tipo !== "ALUMNO" && tipo !== "DOCENTE") {
    return { error: "Tipo de registro no válido. Debe ser ALUMNO o DOCENTE." };
  }

  const correo = correoInstitucional(formData.get("correo"));
  if (!correo) {
    return { error: "Utiliza exclusivamente tu correo @upsjb.edu.pe." };
  }

  let validacion: { ok: boolean; error?: string; datos?: DatosRegistroAlumno | DatosRegistroDocente };
  if (tipo === "ALUMNO") {
    validacion = validarAlumno(formData);
  } else {
    validacion = validarDocente(formData);
  }

  if (!validacion.ok) {
    return { error: validacion.error! };
  }

  const datosRegistro = construirDatosRegistro(tipo, validacion.datos!);

  // Llamar a la función RPC para solicitar acceso
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("sir_solicitar_acceso", {
    p_tipo: tipo,
    p_datos: {
      correo,
      ...datosRegistro,
    },
  });

  if (error) {
    return { error: `No se pudo registrar la solicitud: ${error.message}` };
  }

  const resultado = data as { error?: string; ok?: boolean };
  if (resultado.error) {
    return { error: resultado.error };
  }

  redirect("/login?registro=1");
}
