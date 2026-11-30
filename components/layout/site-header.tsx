"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MenuUsuario } from "@/components/auth/menu-usuario";
import { loginNavItem, publicNav } from "@/lib/navigation";
import { LogoUpsjb } from "@/components/layout/logo-upsjb";
import { siteConfig } from "@/lib/site";
import { cn } from "@/lib/utils";

export function SiteHeader({
  sesion,
}: {
  /** Sesión resuelta en el layout (servidor). Si existe, se muestra el menú de usuario. */
  sesion?: { nombre: string; rol: string; rutaPerfil?: string };
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const reduceMotion = useReducedMotion();

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-seguro sm:gap-4">
        <Link href="/" className="flex items-center gap-2" aria-label="Inicio">
          <span className="rounded-md bg-white px-2 py-1.5 shadow-sm shadow-black/20">
            <LogoUpsjb className="h-6 sm:h-7" />
          </span>
          <span className="sr-only">
            {siteConfig.name} — {siteConfig.institution}
          </span>
        </Link>

        <nav className="ml-auto hidden items-center gap-1 md:flex" aria-label="Navegación principal">
          {publicNav.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm transition-colors",
                  active
                    ? "bg-primary/10 font-medium text-primary ring-1 ring-inset ring-primary/20"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground"
                )}
              >
                <item.icon className="size-4" aria-hidden />
                {item.label}
              </Link>
            );
          })}
          {sesion ? (
            <div className="ml-2">
              <MenuUsuario
                nombre={sesion.nombre}
                rol={sesion.rol}
                rutaPerfil={sesion.rutaPerfil}
              />
            </div>
          ) : (
            <Button asChild size="sm" className="ml-2">
              <Link href={loginNavItem.href}>
                <loginNavItem.icon className="size-4" aria-hidden />
                {loginNavItem.label}
              </Link>
            </Button>
          )}
        </nav>

        <Button
          variant="ghost"
          size="icon"
          className="ml-auto md:hidden"
          aria-expanded={open}
          aria-label={open ? "Cerrar menú" : "Abrir menú"}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </Button>
      </div>

      <AnimatePresence>
        {open && (
        <motion.nav
          initial={reduceMotion ? { opacity: 1 } : { opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={reduceMotion ? { opacity: 1 } : { opacity: 0, height: 0 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="overflow-hidden border-t border-border/60 bg-background shadow-2xl shadow-black/40 md:hidden"
          aria-label="Navegación principal móvil"
        >
          <div className="px-seguro pb-seguro pt-3">
          <ul className="flex flex-col gap-1">
            {publicNav.map((item) => {
              const active = item.exact
                ? pathname === item.href
                : pathname.startsWith(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors",
                      active
                        ? "bg-primary/10 font-medium text-primary ring-1 ring-inset ring-primary/20"
                        : "text-muted-foreground hover:bg-accent hover:text-foreground"
                    )}
                  >
                    <item.icon className="size-4" aria-hidden />
                    {item.label}
                  </Link>
                </li>
              );
            })}
            <li className="mt-2 border-t pt-2">
              {sesion ? (
                <div className="flex flex-col gap-2">
                  <MenuUsuario
                    nombre={sesion.nombre}
                    rol={sesion.rol}
                    rutaPerfil={sesion.rutaPerfil}
                  />
                </div>
              ) : (
                <Button asChild className="w-full">
                  <Link href={loginNavItem.href} onClick={() => setOpen(false)}>
                    <loginNavItem.icon className="size-4" aria-hidden />
                    {loginNavItem.label}
                  </Link>
                </Button>
              )}
            </li>
          </ul>
          </div>
        </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
