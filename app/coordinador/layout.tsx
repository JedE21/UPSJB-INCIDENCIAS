import { PanelShell } from "@/components/layout/panel-shell";
import { PuertaRealtime } from "@/components/notificaciones/puerta-realtime";
import { exigirPanel } from "@/lib/auth/session";
import { nombreCompleto } from "@/lib/auth/types";
import { PANEL_PERFIL } from "@/lib/auth/roles";

/**
 * Panel del COORDINADOR.
 * Guard (servidor): exige sesión y rol COORDINADOR; si no, redirige.
 */
export default async function CoordinadorLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const sesion = await exigirPanel("coordinador");

  return (
    <PuertaRealtime
      habilitado={Boolean(sesion)}
      usuarioId={sesion.usuarioId}
      rutasRefresco={["/notificaciones", "/coordinador"]}>
      <PanelShell
        context="coordinador"
        sesion={{
          nombre: nombreCompleto(sesion.perfil),
          rol: sesion.roles[0] ?? "—",
          rutaPerfil: PANEL_PERFIL.coordinador,
        }}>
        {children}
      </PanelShell>
    </PuertaRealtime>
  );
}