"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Menu, X } from "lucide-react";
import { LogoUpsjb } from "@/components/layout/logo-upsjb";
import { PanelSidebar } from "@/components/layout/panel-sidebar";
import type { SesionPanel } from "@/components/layout/panel-shell";
import { contextNav, type AppContext } from "@/lib/navigation";
import { cn } from "@/lib/utils";

type PanelContext = Exclude<AppContext, "public">;

const ETIQUETA_PANEL: Record<PanelContext, string> = {
  admin: "Administración",
  tecnico: "Técnico",
  coordinador: "Coordinación",
  usuario: "Mi espacio",
};

export function PanelHeader({
  context,
  children,
  conSidebar = false,
  sesion,
}: {
  context: PanelContext;
  /** Acciones a la derecha (menú de usuario / sesión). */
  children?: ReactNode;
  /** El sidebar es la navegación principal en ≥lg; la cabecera cubre móvil. */
  conSidebar?: boolean;
  sesion?: SesionPanel;
}) {
  const pathname = usePathname();
  const items = contextNav[context];
  const [menuAbierto, setMenuAbierto] = useState(false);
  const reduceMotion = useReducedMotion();

  // Cerrar el panel al navegar o con Escape.
  useEffect(() => {
    setMenuAbierto(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuAbierto) return;
    const alEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuAbierto(false);
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", alEscape);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", alEscape);
    };
  }, [menuAbierto]);

  return (
    <>
    <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#090909]/85 backdrop-blur-xl supports-[backdrop-filter]:bg-[#090909]/72">
      <div className="flex h-16 w-full items-center gap-3 px-seguro">
        {conSidebar ? (
          <button
            type="button"
            onClick={() => setMenuAbierto(true)}
            aria-label="Abrir navegación"
            aria-expanded={menuAbierto}
            className="flex size-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground lg:hidden"
          >
            <Menu className="size-4" aria-hidden />
          </button>
        ) : null}

        <Link
          href="/"
          className="group flex items-center gap-2.5 rounded-lg text-muted-foreground transition-colors hover:text-foreground"
          aria-label="Volver al inicio"
        >
          <span className="flex size-8 items-center justify-center rounded-lg border border-white/10 bg-card transition-colors group-hover:border-primary/40">
            <ArrowLeft className="size-4" aria-hidden />
          </span>
          <span className="rounded-md bg-white px-2 py-1 shadow-sm shadow-black/30 lg:hidden">
            <LogoUpsjb className="h-5" />
          </span>
        </Link>

        <span aria-hidden className="hidden h-5 w-px bg-white/10 lg:block" />
        <div className="hidden min-w-0 flex-col lg:flex">
          <p className="truncate text-[13px] font-semibold leading-tight">SIR-UPSJB</p>
          <p className="truncate text-[11px] leading-tight text-muted-foreground">
            {ETIQUETA_PANEL[context]}
          </p>
        </div>

        <nav
          className={cn("ml-auto items-center gap-1", conSidebar ? "hidden" : "hidden md:flex")}
          aria-label={`Navegación ${context}`}
        >
          {items.map((item) => {
            const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors",
                  active
                    ? "bg-primary/12 font-medium text-primary"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                <item.icon className="size-4" aria-hidden />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {children}
          <span className="rounded-full border border-white/10 bg-card px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground lg:hidden">
            {ETIQUETA_PANEL[context]}
          </span>
        </div>
      </div>

    </header>

      {/* Navegación deslizante para móvil y tablet.
          Vive FUERA del <header>: su backdrop-filter sería el bloque contenedor
          de position:fixed y recortaría el panel al alto de la cabecera. */}
      <AnimatePresence>
        {menuAbierto ? (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navegación del panel">
            <motion.button
              type="button"
              aria-label="Cerrar navegación"
              onClick={() => setMenuAbierto(false)}
              className="absolute inset-0 bg-black/70 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.2 }}
            />
            <motion.div
              className="absolute inset-y-0 left-0 flex w-[86%] max-w-[19rem] flex-col border-r border-white/10 bg-[#0c0c0e] shadow-[0_0_80px_rgb(0_0_0/80%)]"
              initial={{ x: reduceMotion ? 0 : "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: reduceMotion ? 0 : "-100%" }}
              transition={{ type: "tween", duration: reduceMotion ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              <button
                type="button"
                onClick={() => setMenuAbierto(false)}
                aria-label="Cerrar navegación"
                className="absolute right-3 top-4 z-10 flex size-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-muted-foreground transition-colors hover:text-foreground"
              >
                <X className="size-4" aria-hidden />
              </button>
              <PanelSidebar context={context} sesion={sesion} />
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
