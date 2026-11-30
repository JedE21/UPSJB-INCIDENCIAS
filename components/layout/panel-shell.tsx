"use client";

import { useEffect, useState, type ReactNode } from "react";
import { PanelHeader } from "@/components/layout/panel-header";
import { PanelSidebar } from "@/components/layout/panel-sidebar";
import { MenuUsuario } from "@/components/auth/menu-usuario";
import { CampanaNotificaciones } from "@/components/notificaciones/campana-notificaciones";
import type { AppContext } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export interface SesionPanel {
  nombre: string;
  rol: string;
  rutaPerfil?: string;
}

/**
 * Contenedor común de los paneles autenticados.
 *
 * La protección real de rutas por rol vive en el proxy + guards de layout;
 * aquí solo se muestra la sesión ya resuelta por el layout del panel.
 *
 * Composición Institutional Obsidian: cabecera fija, sidebar agrupado por
 * áreas (colapsable y persistente) y lienzo de contenido con ancho legible.
 * En móvil la navegación se abre como panel deslizante desde la cabecera.
 */
export function PanelShell({
  context,
  sesion,
  children,
}: {
  context: Exclude<AppContext, "public">;
  /** Datos del menú de usuario; si falta, el header no muestra el menú. */
  sesion?: SesionPanel;
  children: ReactNode;
}) {
  const [colapsado, setColapsado] = useState(false);

  useEffect(() => {
    try {
      setColapsado(window.localStorage.getItem("sir:sidebar-colapsado") === "1");
    } catch {
      // Almacenamiento no disponible: se mantiene expandido.
    }
  }, []);

  function alternar() {
    setColapsado((valor) => {
      const siguiente = !valor;
      try {
        window.localStorage.setItem("sir:sidebar-colapsado", siguiente ? "1" : "0");
      } catch {
        // Sin persistencia: el estado sigue funcionando en esta sesión.
      }
      return siguiente;
    });
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <PanelHeader context={context} conSidebar sesion={sesion}>
        {sesion ? <CampanaNotificaciones contexto={context} /> : null}
        {sesion ? (
          <MenuUsuario nombre={sesion.nombre} rol={sesion.rol} rutaPerfil={sesion.rutaPerfil} />
        ) : null}
      </PanelHeader>

      <div className="flex flex-1">
        <aside
          className={cn(
            "sticky top-16 hidden h-[calc(100dvh-4rem)] shrink-0 flex-col border-r border-white/[0.07] bg-[#0c0c0e]/85 backdrop-blur-xl transition-[width] duration-300 ease-out lg:flex",
            colapsado ? "w-[4.75rem]" : "w-[17rem]",
          )}
        >
          <PanelSidebar
            context={context}
            sesion={sesion}
            colapsado={colapsado}
            onAlternar={alternar}
          />
        </aside>

        <main className="min-w-0 flex-1">
          <div className="mx-auto w-full max-w-7xl px-seguro py-8 lg:py-10">{children}</div>
        </main>
      </div>
    </div>
  );
}
