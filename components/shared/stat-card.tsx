import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { FadeIn } from "@/components/motion/fade-in";
import { cn } from "@/lib/utils";

/**
 * StatCard — tarjeta de indicador para dashboards.
 *
 * Composición Executive Dark: etiqueta técnica en mayúsculas, valor
 * protagonista en Manrope, icono en superficie propia y un halo sutil
 * de estado. La semántica (`tono`) nunca depende solo del color: el
 * borde y el icono refuerzan el significado.
 */
export function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  className,
  delay = 0,
  /** Semántica del indicador (refuerza el estado sin depender solo del color). */
  tono = "neutral",
}: {
  icon?: LucideIcon;
  label: string;
  value: React.ReactNode;
  /** Nota adicional bajo el valor (tendencia, contexto…). */
  hint?: string;
  className?: string;
  /** Retardo de la animación de aparición (segundos). */
  delay?: number;
  /** neutro (por defecto) | alerta (riesgo) | peligro (vencido) | exito. */
  tono?: "neutral" | "alerta" | "peligro" | "exito";
}) {
  const bordeTono =
    tono === "peligro"
      ? "border-red-500/30"
      : tono === "alerta"
        ? "border-amber-500/30"
        : tono === "exito"
          ? "border-emerald-500/30"
          : "";

  const cajaTono =
    tono === "peligro"
      ? "bg-red-500/10 text-red-400 ring-red-500/20"
      : tono === "alerta"
        ? "bg-amber-500/10 text-amber-400 ring-amber-500/20"
        : tono === "exito"
          ? "bg-emerald-500/10 text-emerald-400 ring-emerald-500/20"
          : "bg-primary/10 text-primary ring-primary/20";

  const puntoTono =
    tono === "peligro"
      ? "bg-red-400"
      : tono === "alerta"
        ? "bg-amber-400"
        : tono === "exito"
          ? "bg-emerald-400"
          : "bg-primary";

  return (
    <FadeIn delay={delay} className={className}>
      <Card
        className={cn(
          "group relative h-full gap-0 overflow-hidden py-0 transition-colors hover:border-primary/30",
          bordeTono
        )}
      >
        {/* Hairline superior que se enciende al pasar el puntero. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        />
        <CardContent className="flex flex-col gap-4 px-5 py-5">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              {label}
            </p>
            {Icon ? (
              <span
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset",
                  cajaTono
                )}
              >
                <Icon className="size-[18px]" aria-hidden />
              </span>
            ) : null}
          </div>

          <div>
            <p className="font-[Manrope] text-[28px] font-bold leading-none tracking-tight tabular-nums">
              {value}
            </p>
            {hint ? (
              <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className={cn("size-1.5 shrink-0 rounded-full", puntoTono)} aria-hidden />
                {hint}
              </p>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </FadeIn>
  );
}
