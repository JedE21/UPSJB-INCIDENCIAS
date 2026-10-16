"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronDown, LogOut, User } from "lucide-react";
import { cerrarSesion } from "@/lib/auth/actions";
import { cn } from "@/lib/utils";

/**
 * Menú de sesión del header de paneles.
 * Recibe nombre y rol principal ya resueltos en el servidor (layout guard);
 * el logout llama a la Server Action cerrarSesion (signOut + cookies limpias).
 *
 * Desplegable profesional: panel con entrada suave (≤0.2s), ficha de usuario
 * con avatar, items con iconos en chip y cierre por clic fuera / Escape.
 */
export function MenuUsuario({
  nombre,
  rol,
  rutaPerfil = "/perfil",
}: {
  nombre: string;
  rol: string;
  rutaPerfil?: string;
}) {
  const [abierto, setAbierto] = useState(false);
  const contenedor = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!abierto) return;
    function alClickearFuera(e: MouseEvent) {
      if (contenedor.current && !contenedor.current.contains(e.target as Node)) {
        setAbierto(false);
      }
    }
    function alConfirmar(e: KeyboardEvent) {
      if (e.key === "Escape") setAbierto(false);
    }
    document.addEventListener("mousedown", alClickearFuera);
    document.addEventListener("keydown", alConfirmar);
    return () => {
      document.removeEventListener("mousedown", alClickearFuera);
      document.removeEventListener("keydown", alConfirmar);
    };
  }, [abierto]);

  return (
    <div ref={contenedor} className="relative">
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-expanded={abierto}
        aria-haspopup="menu"
        className={cn(
          "flex items-center gap-2 rounded-md border border-transparent px-2.5 py-1.5 text-sm outline-none transition-colors",
          "hover:bg-accent hover:text-accent-foreground",
          "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
          abierto && "border-border bg-accent text-accent-foreground"
        )}
      >
        <span className="flex size-6 items-center justify-center rounded-full bg-primary/10">
          <User className="size-3.5 text-primary" aria-hidden />
        </span>
        <span className="hidden max-w-36 truncate sm:inline" title={nombre}>
          {nombre}
        </span>
        <ChevronDown
          className={cn(
            "size-3.5 text-muted-foreground transition-transform duration-200",
            abierto && "rotate-180"
          )}
          aria-hidden
        />
      </button>

      <AnimatePresence>
        {abierto ? (
          <motion.div
            role="menu"
            initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -2, scale: 0.98 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            className="absolute right-0 z-50 mt-2 w-64 max-w-[calc(100vw-2rem)] origin-top-right overflow-hidden rounded-xl border bg-popover shadow-lg shadow-black/5"
          >
            {/* Ficha de usuario */}
            <div className="flex items-center gap-2.5 bg-muted/30 px-3 py-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 border border-primary/20">
                <User className="size-4 text-primary" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium" title={nombre}>
                  {nombre}
                </p>
                <span className="mt-0.5 inline-flex rounded-full border bg-background px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {rol}
                </span>
              </div>
            </div>

            <div className="p-1.5">
              <Link
                href={rutaPerfil}
                role="menuitem"
                onClick={() => setAbierto(false)}
                className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm outline-none transition-colors hover:bg-accent focus-visible:bg-accent"
              >
                <span className="flex size-7 items-center justify-center rounded-md bg-muted/50">
                  <User className="size-3.5" aria-hidden />
                </span>
                Mi perfil
              </Link>

              <form action={cerrarSesion}>
                <button
                  type="submit"
                  role="menuitem"
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-destructive outline-none transition-colors hover:bg-destructive/10 focus-visible:bg-destructive/10"
                >
                  <span className="flex size-7 items-center justify-center rounded-md bg-destructive/10">
                    <LogOut className="size-3.5" aria-hidden />
                  </span>
                  Cerrar sesión
                </button>
              </form>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
