import type { Metadata } from "next";
import { Bell } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { CentroNotificaciones } from "@/components/notificaciones/centro-notificaciones";
import {
  listarNotificaciones,
  listarPreferencias,
  EVENTOS_NOTIFICACION,
} from "@/lib/notificaciones/datos";

export const metadata: Metadata = { title: "Notificaciones coordinador" };

/**
 * CENTRO DE NOTIFICACIONES del COORDINADOR (versión del panel coordinador).
 * Comparte lógica con /notificaciones del panel usuario.
 */
export default async function CoordinadorNotificacionesPage() {
  const [notificaciones, preferenciasGuardadas] = await Promise.all([
    listarNotificaciones({ limite: 50 }),
    listarPreferencias(),
  ]);

  const guardadas = new Map(preferenciasGuardadas.map((p) => [p.evento, p.habilitado]));
  const preferencias = EVENTOS_NOTIFICACION.map((e) => ({
    evento: e.evento,
    habilitado: guardadas.get(e.evento) ?? true,
  }));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        icon={Bell}
        title="Notificaciones"
        description="Novedades de tus reportes: cambios de estado, asignaciones, derivaciones y comentarios."
      />
      <CentroNotificaciones notificaciones={notificaciones} preferencias={preferencias} />
    </div>
  );
}