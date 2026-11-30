"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { DoorOpen, Grab, Handshake } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PriorityBadge } from "@/components/incidencias/badges";
import { EmptyState } from "@/components/shared/empty-state";
import { Spinner } from "@/components/ui/spinner";
import { fechaCorta } from "@/lib/fechas";
import { tomarIncidenciaDisponible } from "@/lib/incidencias/actions";
import type { IncidenciaDisponible } from "@/lib/incidencias/datos";

/**
 * ListaDisponibles — COLA de incidencias sin dueño (modelo «inDrive»):
 * cada tarjeta puede ser tomada al instante por el técnico (auto-asignación
 * RPC 0025); al tomarla pasa a «Mis incidencias asignadas» y desaparece de
 * la cola en la revalidación. La decisión real de autorización vive en la BD.
 */
export function ListaDisponibles({ incidencias }: { incidencias: IncidenciaDisponible[] }) {
  const router = useRouter();
  const [tomandoId, setTomandoId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  async function tomar(i: IncidenciaDisponible) {
    if (tomandoId) return; // una toma a la vez (la BD revalida igual)
    setTomandoId(i.id);
    setError(null);
    const resultado = await tomarIncidenciaDisponible(i.id);
    if (resultado.error) {
      setError(resultado.error);
      setTomandoId(null);
      return;
    }
    setTomandoId(null);
    router.refresh();
  }

  if (incidencias.length === 0) {
    return (
      <EmptyState
        icon={Handshake}
        title="No hay incidencias disponibles"
        description="Las incidencias reportadas sin asignar aparecerán aquí para que las tomes al instante, sin esperar al coordinador."
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
      <ul className="flex flex-col gap-3" aria-label="Incidencias disponibles para tomar">
        {incidencias.map((i) => (
          <li key={i.id}>
            <Card className="py-4 transition-colors hover:bg-accent/40">
              <CardContent className="flex flex-col gap-3 px-4 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-semibold">{i.codigo}</span>
                    <PriorityBadge prioridad={i.prioridad} />
                    <span
                      className="inline-flex items-center rounded-md border px-1.5 py-0.5 text-xs font-medium"
                      aria-label="Área responsable"
                    >
                      {i.area_responsable ?? "Sin clasificar · cualquiera"}
                    </span>
                  </div>
                  <p className="text-sm font-medium">
                    {i.tipo}
                    {i.subtipo ? ` · ${i.subtipo}` : ""}
                  </p>
                  <p className="line-clamp-1 text-sm text-muted-foreground">{i.descripcion}</p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <DoorOpen className="size-3.5" aria-hidden />
                      {[i.sede, i.pabellon, i.piso, i.ambiente_nombre].filter(Boolean).join(" · ")}
                    </span>
                    <span>{fechaCorta(i.fecha_reporte)}</span>
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  className="w-full shrink-0 sm:w-auto"
                  disabled={tomandoId !== null}
                  aria-disabled={tomandoId !== null}
                  onClick={() => tomar(i)}
                  aria-label={`Tomar la incidencia ${i.codigo}`}
                >
                  {tomandoId === i.id ? (
                    <>
                      <Spinner className="text-primary-foreground" />
                      Tomando…
                    </>
                  ) : (
                    <>
                      <Grab aria-hidden />
                      Tomar
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
