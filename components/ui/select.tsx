import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Select nativo estilizado (mismos tokens que <Input />).
 * Se usa el <select> del navegador por accesibilidad y cero dependencias;
 * los <option> se pasan como children.
 *
 * Trigger profesional: superficie sólida, hover marcado, y un "chip" de
 * chevron con separador a la derecha (misma silueta que un combobox nativo
 * de escritorio) — sin perder la altura h-9 y el radio compacto base.
 */
function Select({ className, children, ...props }: React.ComponentProps<"select">) {
  return (
    <div className="relative w-full min-w-0" data-slot="select-wrapper">
      <select
        data-slot="select"
        className={cn(
          "border-input bg-background flex h-9 w-full appearance-none items-center rounded-md border pl-3 pr-10 text-base shadow-xs transition-[color,border-color,box-shadow] outline-none md:text-sm",
          "hover:border-ring/50 hover:bg-accent/30",
          "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
          "aria-invalid:ring-destructive/20 aria-invalid:border-destructive",
          "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        {...props}
      >
        {children}
      </select>

      {/* Chip de chevron: separador fino + área táctil estable, siempre alineado. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0.5 right-0.5 flex w-8 items-center justify-center rounded-r-md border-l border-border/60 bg-muted/40"
      >
        <ChevronDown className="size-3.5 shrink-0 text-muted-foreground/80" />
      </span>
    </div>
  );
}

export { Select };
