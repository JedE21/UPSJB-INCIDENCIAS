import type { LucideIcon } from "lucide-react";
import { FadeIn } from "@/components/motion/fade-in";
import { cn } from "@/lib/utils";

/**
 * PageHeader — encabezado estándar de página para todos los paneles:
 * título + descripción + icono + acciones (botones, filtros, etc.).
 *
 * La jerarquía editorial es intencional: icono en superficie propia,
 * título Manrope de gran tamaño y descripción contenida.
 */
export function PageHeader({
  icon: Icon,
  title,
  description,
  actions,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  /** Acciones a la derecha (botones, etc.). */
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <FadeIn className={cn("mb-7", className)}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3.5">
          {Icon ? (
            <div className="mt-0.5 flex size-11 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-gradient-to-b from-primary/15 to-primary/5 text-primary shadow-[0_0_30px_-12px_rgb(255_10_65/70%)]">
              <Icon className="size-5" aria-hidden />
            </div>
          ) : null}
          <div className="min-w-0">
            <h1 className="text-balance font-[Manrope] text-2xl font-bold tracking-tight sm:text-[28px]">
              {title}
            </h1>
            {description ? (
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                {description}
              </p>
            ) : null}
          </div>
        </div>
        {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </FadeIn>
  );
}
