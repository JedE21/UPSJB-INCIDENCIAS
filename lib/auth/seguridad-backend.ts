import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { supabaseUrl, supabaseAnonKey } from "@/lib/supabase/env";
import { firmarBackend } from "@/lib/auth/firma-servidor.mjs";

export interface RespuestaSeguridad {
  error?: string;
  ok?: boolean;
  identidades?: IdentidadRevision[];
}
export interface IdentidadRevision {
  perfil_id: string; correo: string; correo_login: string; nombres: string;
  apellido_paterno: string; origen: string; estado: string;
  verificado_en: string | null; referencia: string | null;
}

/** Firma el cuerpo para que el origen usado en límites no pueda falsificarse en Edge. */
export async function seguridadBackend(accion: string, datos: Record<string,unknown> = {}): Promise<RespuestaSeguridad> {
  const secreto=process.env.SIR_BACKEND_SECRET ?? "";
  if (secreto.length<32) return {error:"El servicio de seguridad aún no está configurado. Contacta al administrador."};
  const supabase=await createClient();
  const {data:{session}}=await supabase.auth.getSession();
  if (accion!=="registrar" && !session) return {error:"Vuelve a iniciar sesión."};
  const h=await headers();
  // Vercel sobrescribe este header. En local todos comparten un origen restringido.
  const ip=process.env.VERCEL ? h.get("x-vercel-forwarded-for") ?? "desconocido" : "local";
  const origen=createHmac("sha256",secreto).update(ip).digest("hex");
  const transporte=accion==="enviar"?{
    apiKey:process.env.RESEND_API_KEY ?? "",remitente:process.env.OTP_REMITENTE ?? "",
  }:undefined;
  if (transporte && (!transporte.apiKey || !transporte.remitente)) {
    return {error:"El envío de correo aún no está configurado. Contacta al administrador."};
  }
  const body=JSON.stringify({accion,datos,origen,instante:Date.now(),transporte});
  try {
    const respuesta=await fetch(`${supabaseUrl()}/functions/v1/seguridad-institucional`,{
      method:"POST",headers:{"Content-Type":"application/json",apikey:supabaseAnonKey(),
        Authorization:`Bearer ${session?.access_token ?? supabaseAnonKey()}`,
        "x-sir-firma":firmarBackend(secreto,body)},
      body,cache:"no-store",signal:AbortSignal.timeout(20000),
    });
    const resultado=await respuesta.json() as RespuestaSeguridad;
    return respuesta.ok ? resultado : {error:resultado.error ?? "No se pudo completar la operación."};
  } catch { return {error:"No se pudo conectar con el servicio de seguridad. Intenta nuevamente."}; }
}
