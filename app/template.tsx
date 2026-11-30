/**
 * Transición de entrada entre rutas.
 * Solo opacidad: no crea bloque contenedor para position:fixed (modales,
 * drawers) ni altera el layout. El movimiento se anula con
 * prefers-reduced-motion desde globals.css.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="entrada-pagina">{children}</div>;
}
