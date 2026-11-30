"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { seguridadBackend } from "@/lib/auth/seguridad-backend";
import { exigirAdminConPermiso } from "@/lib/admin/guardia";
import type { EstadoAccion } from "@/lib/auth/types";

export async function solicitarRevisionAdmin(
  accion: "aprobar" | "rechazar" | "revocar",
  datos: { perfil_id: string; referencia: string },
): Promise<EstadoAccion> {
  const guardia = await exigirAdminConPermiso("gestionar_usuarios");
  if (!guardia.ok) return { error: guardia.error };

  if (!datos.referencia.trim() || datos.referencia.trim().length < 10) {
    return { error: "La referencia de revisión debe tener al menos 10 caracteres." };
  }
  if (datos.referencia.trim().length > 1000) {
    return { error: "La referencia de revisión no puede exceder 1000 caracteres." };
  }

  const r = await seguridadBackend(accion, {
    perfil_id: datos.perfil_id,
    referencia: datos.referencia.trim(),
  });

  if (r.error) return { error: r.error };

  revalidatePath("/admin/solicitudes-acceso");
  revalidatePath("/admin/usuarios");

  return { error: null, exito: `Solicitud ${accion === "aprobar" ? "aprobada" : accion === "rechazar" ? "rechazada" : "revocada"} correctamente.` };
}