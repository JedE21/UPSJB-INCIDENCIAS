"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronsLeft, ChevronsRight, ShieldCheck } from "lucide-react";
import { LogoUpsjb } from "@/components/layout/logo-upsjb";
import { contextNav, navGroups, type AppContext, type NavItem } from "@/lib/navigation";
import { siteConfig } from "@/lib/site";
import { cn } from "@/lib/utils";

type PanelContext = Exclude<AppContext, "public">;

const ETIQUETA_PANEL: Record<PanelContext, string> = {
  admin: "Panel administrativo",
  tecnico: "Panel técnico",
  coordinador: "Panel de coordinación",
  usuario: "Mi espacio",
};

function iniciales(nombre: string): string {
  return nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0]?.toUpperCase() ?? "")
    .join("");
}

/**
 * BARRA LATERAL INSTITUCIONAL · SIR-UPSJB
 *
 * Navegación agrupada por áreas de responsabilidad (lib/navigation.ts es la
 * única fuente). Los permisos siguen viviendo en el servidor: aquí solo se
 * oculta/ordena lo que cada panel ya expone.
 */
export function PanelSidebar({
  context,
  sesion,
  colapsado = false,
  onAlternar,
}: {
  context: PanelContext;
  sesion?: { nombre: string; rol: string; rutaPerfil?: string };
  colapsado?: boolean;
  onAlternar?: () => void;
}) {
  const pathname = usePathname();
  const items = contextNav[context];
  const grupos = navGroups[context];

  const esActivo = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(href + "/");

  const grupoActivo = useMemo(
    () => grupos.find((g) => g.hrefs.some((href) => esActivo(href, items.find((i) => i.href === href)?.exact))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pathname, context],
  );

  const [abiertos, setAbiertos] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(grupos.map((g) => [g.id, g.abierto !== false])),
  );

  // La sección activa siempre queda visible al navegar.
  useEffect(() => {
    if (!grupoActivo) return;
    setAbiertos((prev) => (prev[grupoActivo.id] ? prev : { ...prev, [grupoActivo.id]: true }));
  }, [grupoActivo]);

  const alternarGrupo = (id: string) =>
    setAbiertos((prev) => ({ ...prev, [id]: !prev[id] }));

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Identidad del espacio de trabajo + control de contracción. */}
      <div
        className={cn(
          "flex items-center gap-3 border-b border-white/[0.07] px-4 py-4",
          colapsado && "justify-center px-2",
        )}
      >
        {colapsado ? (
          <span
            className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-[#b90832] font-[Manrope] text-[10px] font-extrabold tracking-tight text-white shadow-[0_10px_24px_-12px_rgb(255_10_65/90%)]"
            aria-label="SIR-UPSJB"
          >
            SIR
          </span>
        ) : (
          <span className="shrink-0 rounded-lg bg-white px-2 py-1.5 shadow-sm shadow-black/30">
            <LogoUpsjb className="h-6" />
          </span>
        )}
        {!colapsado ? (
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold leading-tight">SIR-UPSJB</p>
            <p className="line-clamp-2 break-words text-[11px] leading-snug text-muted-foreground">
              {ETIQUETA_PANEL[context]}
            </p>
          </div>
        ) : null}
        {onAlternar ? (
          <button
            type="button"
            onClick={onAlternar}
            aria-label={colapsado ? "Expandir navegación" : "Contraer navegación"}
            aria-expanded={!colapsado}
            className={cn(
              "hidden size-7 shrink-0 items-center justify-center rounded-md border border-white/[0.08] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground lg:flex",
              colapsado && "mt-2",
            )}
          >
            {colapsado ? (
              <ChevronsRight className="size-3.5" aria-hidden />
            ) : (
              <ChevronsLeft className="size-3.5" aria-hidden />
            )}
          </button>
        ) : null}
      </div>

      {/* Identificación de la sesión. */}
      {sesion ? (
        <div className={cn("border-b border-white/[0.07] p-3", colapsado && "px-2")}>
          <div
            className={cn(
              "flex items-center gap-2.5 rounded-xl border border-white/[0.07] bg-white/[0.025] p-2.5",
              colapsado && "justify-center border-transparent bg-transparent p-0",
            )}
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-[#b90832] text-[11px] font-bold text-white shadow-[0_12px_28px_-14px_rgb(255_10_65/90%)]">
              {iniciales(sesion.nombre) || "US"}
            </span>
            {!colapsado ? (
              <div className="min-w-0">
                <p className="line-clamp-2 break-words text-[12px] font-semibold leading-tight">
                  {sesion.nombre}
                </p>
                <p className="truncate text-[10px] font-medium uppercase tracking-wider text-primary">
                  {sesion.rol}
                </p>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      <nav
        className={cn(
          "flex-1 overflow-y-auto overflow-x-hidden py-4 pb-6",
          colapsado ? "px-2" : "px-3",
        )}
        aria-label={`Navegación ${context}`}
      >
        <div className={cn("flex flex-col", colapsado ? "gap-3" : "gap-5")}>
          {grupos.map((grupo) => {
            const delGrupo = grupo.hrefs
              .map((href) => items.find((item) => item.href === href))
              .filter((item): item is NavItem => Boolean(item));
            if (delGrupo.length === 0) return null;

            const abierto = abiertos[grupo.id] !== false;
            const activoEnGrupo = grupo.id === grupoActivo?.id;

            if (colapsado) {
              return (
                <div key={grupo.id} className="flex flex-col items-center gap-1">
                  <span aria-hidden className="mb-1 h-px w-6 bg-white/[0.08]" />
                  {delGrupo.map((item) => {
                    const active = esActivo(item.href, item.exact);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        aria-label={item.label}
                        className={cn(
                          "group/item relative flex size-10 items-center justify-center rounded-xl transition-colors",
                          active
                            ? "bg-primary/15 text-primary ring-1 ring-inset ring-primary/30"
                            : "text-muted-foreground hover:bg-white/[0.06] hover:text-foreground",
                        )}
                      >
                        <item.icon className="size-[18px]" aria-hidden />
                        <span
                          role="tooltip"
                          className="pointer-events-none absolute left-full z-50 ml-2 hidden whitespace-nowrap rounded-md border border-white/10 bg-[#171719] px-2 py-1 text-[11px] font-medium text-foreground shadow-xl group-hover/item:block"
                        >
                          {item.label}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              );
            }

            return (
              <div key={grupo.id} className="flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => alternarGrupo(grupo.id)}
                  aria-expanded={abierto}
                  className={cn(
                    "flex items-start gap-2 rounded-md px-2.5 py-2 text-left text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors",
                    activoEnGrupo
                      ? "text-white/80"
                      : "text-muted-foreground/70 hover:text-foreground",
                  )}
                >
                  <grupo.icon className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                  {/* Los títulos se parten en dos líneas en lugar de truncarse. */}
                  <span className="line-clamp-2 min-w-0 flex-1 break-words leading-relaxed">
                    {grupo.titulo}
                  </span>
                  <ChevronDown
                    className={cn(
                      "mt-0.5 size-3.5 shrink-0 transition-transform duration-200",
                      !abierto && "-rotate-90",
                    )}
                    aria-hidden
                  />
                </button>

                <div
                  className={cn(
                    "grid transition-[grid-template-rows,opacity] duration-200 ease-out",
                    abierto ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                  )}
                >
                  <div className="min-h-0 overflow-hidden">
                    <div className="flex flex-col gap-0.5 pb-1">
                      {delGrupo.map((item) => {
                        const active = esActivo(item.href, item.exact);
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            aria-current={active ? "page" : undefined}
                            tabIndex={abierto ? undefined : -1}
                            className={cn(
                              "group relative flex items-start gap-2.5 rounded-lg py-2 pl-3.5 pr-3 text-[13px] transition-colors",
                              active
                                ? "bg-primary/[0.14] font-medium text-white ring-1 ring-inset ring-primary/25"
                                : "text-muted-foreground hover:bg-white/[0.05] hover:text-foreground",
                            )}
                          >
                            {active ? (
                              <span
                                aria-hidden
                                className="absolute inset-y-2 left-0 w-[2px] rounded-full bg-primary shadow-[0_0_10px_1px_rgb(255_10_65/60%)]"
                              />
                            ) : null}
                            <item.icon
                              className={cn(
                                "mt-0.5 size-4 shrink-0 transition-colors",
                                active
                                  ? "text-primary"
                                  : "text-muted-foreground/70 group-hover:text-foreground",
                              )}
                              aria-hidden
                            />
                            {/* Dos líneas máximo: nombres largos sin puntos suspensivos. */}
                            <span className="line-clamp-2 min-w-0 flex-1 break-words leading-snug">
                              {item.label}
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </nav>

      {/* Pie institucional. */}
      <div className={cn("border-t border-white/[0.07]", colapsado ? "p-2" : "p-3")}>
        <div
          className={cn(
            "flex items-start gap-2.5 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2.5",
            colapsado && "justify-center border-transparent bg-transparent px-0 py-1",
          )}
          title={
            colapsado ? `${siteConfig.institution} · ${siteConfig.branch}` : undefined
          }
        >
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          {!colapsado ? (
            <div className="min-w-0">
              <p className="text-[11px] font-medium leading-tight">Sesión protegida</p>
              <p className="line-clamp-2 break-words text-[10px] leading-snug text-muted-foreground">
                {siteConfig.institution} · {siteConfig.branch}
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
