import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { EstadoMfa } from "@/lib/auth/institucional";

export const estadoMfa = cache(async (): Promise<EstadoMfa | null> => {
  const supabase=await createClient();
  const {data,error}=await supabase.rpc("sir_estado_mfa");
  // Sin migración o fallo de red: cerrar acceso. Nunca continuar con primer factor.
  return error ? null : data as EstadoMfa;
});
