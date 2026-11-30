import { createClient } from "https://esm.sh/@supabase/supabase-js@2.116.0";
import { generarOtp, hmac, normalizarInstitucional } from "../_shared/otp.mjs";
import { verificarFirmaPublica } from "../_shared/firma.mjs";
import { BACKEND_PUBLIC_KEY } from "../_shared/backend-public-key.mjs";

const json = (status: number, data: unknown) => new Response(JSON.stringify(data), {
  status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
});

export function crearManejadorSeguridad(clavePublica=BACKEND_PUBLIC_KEY) {
return async function manejarSeguridad(req: Request) {
  if (req.method !== "POST") return json(405, { error: "Método no permitido." });
  try {
    const serviceRole = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    if (serviceRole.length<32) {
      return json(503, { error: "El servicio de seguridad aún no está configurado. Contacta al administrador." });
    }
    const bruto = await req.text();
    if (bruto.length>16000 || !await verificarFirmaPublica(clavePublica,bruto,req.headers.get("x-sir-firma") ?? "")) {
      return json(403, { error: "Petición no autorizada." });
    }
    const { accion, datos = {}, origen, instante, transporte } = JSON.parse(bruto);
    if (typeof instante!=="number" || Math.abs(Date.now()-instante)>60000 || typeof origen!=="string") {
      return json(400,{ error:"Petición vencida." });
    }
    // Secreto nativo de la plataforma, fuera de PostgreSQL. Rotarlo invalida OTP pendientes.
    const pepper=await hmac(serviceRole,"sir-upsjb/otp-pepper/v1");
    const admin = createClient(Deno.env.get("SUPABASE_URL")!,serviceRole,
      { auth: { persistSession:false, autoRefreshToken:false } });
    const limitar = async (clave: string, limite: number, segundos=3600) => {
      const {data,error}=await admin.rpc("sir_limitar",{p_clave:clave,p_limite:limite,p_segundos:segundos});
      return !error && data===true;
    };
    if (!await limitar(`origen:${origen}`,120)) return json(429,{error:"Demasiadas solicitudes. Intenta más tarde."});
    if (accion === "estado_servicio") {
      const {data:registro,error}=await admin.rpc("sir_registro_habilitado");
      if (error) return json(503,{error:"La preparación de seguridad aún no está completa."});
      return json(200,{ok:true,proyecto:new URL(Deno.env.get("SUPABASE_URL")!).hostname.split(".")[0],registro_habilitado:registro===true});
    }
    if (accion === "registrar") {
      if (!await limitar(`registro:${origen}`,5)) return json(429,{error:"Límite de registros alcanzado. Intenta más tarde."});
      const correo=normalizarInstitucional(datos.correo);
      if (!correo || typeof datos.contrasena!=="string" || datos.contrasena.length<12 || datos.contrasena.length>128
        || typeof datos.nombres!=="string" || !datos.nombres.trim() || datos.nombres.length>100
        || typeof datos.apellido_paterno!=="string" || !datos.apellido_paterno.trim() || datos.apellido_paterno.length>100
        || typeof datos.apellido_materno!=="string" || datos.apellido_materno.length>100) {
        return json(400,{error:"Completa tus nombres y apellidos, correo institucional y contraseña de 12 a 128 caracteres."});
      }
      const {data:habilitado,error:activacionError}=await admin.rpc("sir_registro_habilitado");
      if (activacionError || habilitado!==true) return json(503,{error:"El registro institucional está pendiente de activación. Contacta al administrador."});
      // No se lee rol ni app_metadata del cliente. Trigger asigna ESTUDIANTE.
      const {error}=await admin.auth.admin.createUser({email:correo,password:datos.contrasena,email_confirm:true,
        app_metadata:{sir_alta:"autorizada",sir_origen:"registro"},
        user_metadata:{nombres:datos.nombres.trim(),apellido_paterno:datos.apellido_paterno.trim(),apellido_materno:datos.apellido_materno.trim()}});
      if (error) return json(400,{error:"No se pudo registrar la cuenta. Si ya existe, inicia sesión o recupera tu contraseña."});
      return json(200,{ok:true});
    }
    const jwt=(req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i,"");
    const {data:{user},error:authError}=await admin.auth.getUser(jwt);
    if (authError || !user) return json(401,{error:"Sesión expirada. Vuelve a iniciar sesión."});
    // Solo decodificar DESPUÉS de validar firma y usuario mediante Auth.
    const claims=JSON.parse(atob(jwt.split(".")[1].replace(/-/g,"+").replace(/_/g,"/")));
    const sid=claims.session_id;
    if (claims.sub!==user.id || typeof sid!=="string") return json(401,{error:"Sesión no válida."});
    const operar = async (operacion: string, entrada: Record<string,unknown>={}) => {
      const {data,error}=await admin.rpc("sir_seguridad_operar",{p_accion:operacion,p_uid:user.id,p_sesion:sid,p_datos:entrada});
      if (error) throw new Error("Error de persistencia");
      return data;
    };
    if (!await limitar(`cuenta:${user.id}`,120)) return json(429,{error:"Demasiadas solicitudes para esta cuenta."});
    if (accion === "enviar") {
      // Solo llega desde un cuerpo firmado por el backend; nunca desde el formulario.
      const apiKey=typeof transporte?.apiKey==="string"?transporte.apiKey:Deno.env.get("RESEND_API_KEY");
      const remitente=typeof transporte?.remitente==="string"?transporte.remitente:Deno.env.get("OTP_REMITENTE");
      if (!apiKey || !remitente) return json(503,{error:"El envío de correo aún no está configurado."});
      if (!await limitar(`envio:${origen}`,20)) return json(429,{error:"Límite de envíos alcanzado. Intenta más tarde."});
      const codigo=generarOtp(), id=crypto.randomUUID();
      const hash=await hmac(pepper,`${id}:${user.id}:${sid}:${codigo}`);
      const preparado=await operar("preparar",{id,hash});
      if (preparado.error) return json(400,preparado);
      const correo=normalizarInstitucional(preparado.correo);
      if (!correo) { await operar("cancelar",{id}); return json(400,{error:"Correo institucional no válido."}); }
      try {
        const resp=await fetch("https://api.resend.com/emails",{method:"POST",
          headers:{Authorization:`Bearer ${apiKey}`,"Content-Type":"application/json","Idempotency-Key":`sir-otp/${id}`},
          body:JSON.stringify({from:remitente,to:[correo],subject:"SIR UPSJB | Código de seguridad",
            text:`Hola:\n\nSe ha solicitado el acceso a tu cuenta de SIR UPSJB.\n\nTu código de verificación es:\n\n${codigo}\n\nEste código vence en cinco minutos.\n\nSi no realizaste esta solicitud, comunícate con el administrador del sistema.\n\nEquipo SIR UPSJB`}),
          signal:AbortSignal.timeout(10000)});
        if (!resp.ok) throw new Error("Envío rechazado");
        await operar("enviado",{id});
      } catch {
        await operar("cancelar",{id});
        return json(503,{error:"No se pudo enviar el correo. Espera 60 segundos e inténtalo nuevamente."});
      }
      return json(200,{ok:true});
    }
    if (accion === "verificar") {
      if (!await limitar(`intentos:${user.id}`,30) || !/^\d{6}$/.test(datos.codigo ?? "")) {
        return json(400,{error:"Ingresa seis dígitos o espera antes de volver a intentar."});
      }
      const desafio=await operar("desafio");
      if (desafio.error) return json(400,desafio);
      const hash=await hmac(pepper,`${desafio.id}:${user.id}:${sid}:${datos.codigo}`);
      const resultado=await operar("comprobar",{id:desafio.id,hash});
      return json(resultado.error?400:200,resultado);
    }
    if (["proponer","listar","aprobar","rechazar","revocar","salir"].includes(accion)) {
      if (accion==="proponer" && !normalizarInstitucional(datos.correo)) return json(400,{error:"Usa tu correo @upsjb.edu.pe."});
      const resultado=await operar(accion,datos);
      return json(resultado.error?400:200,resultado);
    }
    return json(400,{error:"Operación no válida."});
  } catch {
    // No registrar cuerpos, JWT, contraseñas, códigos, hashes ni respuestas del proveedor.
    return json(500,{error:"No se pudo completar la operación de seguridad."});
  }
};
}

export const manejarSeguridad=crearManejadorSeguridad();

