/** Una sola validación para formulario, Next.js y Edge Function. */
export { normalizarInstitucional as correoInstitucional } from "../../supabase/functions/_shared/otp.mjs";

export function destinoInterno(valor: unknown): string | null {
  if (typeof valor!=="string" || !valor.startsWith("/") || valor.startsWith("//") || /[\\\u0000-\u0020]/.test(valor)) return null;
  if (valor.split(/[?#]/)[0]==="/verificar") return null;
  return valor;
}

export interface EstadoMfa {
  paso: "vincular" | "verificar" | "pendiente" | "rechazado" | "completo" | "suspendido";
  correo: string | null;
  proposito: "buzon" | "acceso";
  expira: string | null;
  reenviar_en: string | null;
}
