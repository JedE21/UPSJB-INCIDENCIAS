import type { Metadata } from "next";
import { ClipboardList, Handshake } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { ListaAsignadas } from "@/components/tecnico/lista-asignadas";
import { ListaDisponibles } from "@/components/tecnico/lista-disponibles";
import { listarIncidenciasAsignadas, listarIncidenciasDisponibles } from "@/lib/incidencias/datos";

export const metadata: Metadata = { title: "Incidencias" };

/**
 * MIS INCIDENCIAS DEL TÉCNICO (§34): cola de DISPONIBLES al estilo
 * «inDrive» (la reporta/sin asignar → la toma el propio técnico, RPC 0025)
 * arriba, y la lista completa de asignaciones activas debajo. La asignación
 * manual del coordinador sigue siendo válida y también aparece aquí.
 */
export default async function TecnicoIncidenciasPage() {
  const [disponibles, asignadas] = await Promise.all([
    listarIncidenciasDisponibles(),
    listarIncidenciasAsignadas(),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        icon={ClipboardList}
        title="Incidencias"
        description="Toma incidencias disponibles de la cola o atiende las asignadas a tu nombre."
      />

      {/* Cola de disponibles (toma directa sin coordinador) */}
      <section aria-labelledby="disponibles-titulo" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="disponibles-titulo" className="flex items-center gap-2 text-sm font-semibold">
            <Handshake className="size-4" aria-hidden />
            Disponibles para tomar
          </h2>
          <p className="text-xs text-muted-foreground">
            {disponibles.length > 0
              ? "Toca «Tomar» y ponte en camino: la incidencia queda a tu nombre."
              : "Sin incidencias sin asignar ahora mismo."}
          </p>
        </div>
        <ListaDisponibles incidencias={disponibles} />
      </section>

      {/* Mis asignaciones (toma directa + asignación del coordinador) */}
      <section aria-labelledby="asignadas-titulo" className="flex flex-col gap-3">
        <h2 id="asignadas-titulo" className="text-sm font-semibold">
          Mis incidencias asignadas
        </h2>
        <ListaAsignadas incidencias={asignadas} />
      </section>
    </div>
  );
}
