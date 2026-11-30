"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { seguridadBackend } from "@/lib/auth/seguridad-backend";
import { correoInstitucional } from "@/lib/auth/institucional";
import { exigirAdminConPermiso } from "@/lib/admin/guardia";
import type { EstadoAccion } from "@/lib/auth/types";

export async function registrarEstudiante(_prev: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const correo=correoInstitucional(fd.get("correo"));
  const contrasena=String(fd.get("contrasena") ?? "");
  if (!correo) return {error:"Utiliza exclusivamente tu correo @upsjb.edu.pe."};
  if (contrasena.length<12 || contrasena.length>128) return {error:"Usa una contraseña de 12 a 128 caracteres."};
  if (contrasena!==fd.get("confirmacion")) return {error:"Las contraseñas no coinciden."};
  const nombres=String(fd.get("nombres") ?? "").trim();
  const apellido_paterno=String(fd.get("apellido_paterno") ?? "").trim();
  const apellido_materno=String(fd.get("apellido_materno") ?? "").trim();
  if (!nombres || !apellido_paterno) return {error:"Completa nombres y apellido paterno."};
  const r=await seguridadBackend("registrar",{correo,contrasena,nombres,apellido_paterno,apellido_materno});
  if (r.error) return {error:r.error};
  redirect("/login?registro=1");
}

export async function solicitarVinculacion(_prev: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const correo=correoInstitucional(fd.get("correo"));
  if (!correo) return {error:"Utiliza exclusivamente tu correo @upsjb.edu.pe."};
  const r=await seguridadBackend("proponer",{correo});
  if (r.error) return {error:r.error};
  revalidatePath("/verificar");
  redirect("/verificar");
}

export async function enviarCodigo(_prev: EstadoAccion, _fd: FormData): Promise<EstadoAccion> {
  const r=await seguridadBackend("enviar");
  revalidatePath("/verificar");
  return r.error ? {error:r.error} : {error:null,exito:"Código enviado. Revisa tu buzón institucional."};
}

export async function verificarCodigo(_prev: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const codigo=String(fd.get("codigo") ?? "");
  if (!/^\d{6}$/.test(codigo)) return {error:"Ingresa los seis dígitos."};
  const r=await seguridadBackend("verificar",{codigo});
  if (r.error) return {error:r.error};
  revalidatePath("/", "layout");
  // Nueva petición: evita reutilizar el cache de estado de esta Server Action.
  redirect("/verificar");
}

export async function revisarIdentidad(_prev: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const guardia=await exigirAdminConPermiso("usuarios");
  if (!guardia.ok) return {error:guardia.error};
  const accion=String(fd.get("decision"));
  if (!["aprobar","rechazar","revocar"].includes(accion)) return {error:"Selecciona una decisión válida."};
  const r=await seguridadBackend(accion,{perfil_id:String(fd.get("perfil_id")),referencia:String(fd.get("referencia") ?? "").trim()});
  revalidatePath("/admin/usuarios");
  return r.error ? {error:r.error} : {error:null,exito:"Revisión registrada y sesiones anteriores revocadas."};
}
