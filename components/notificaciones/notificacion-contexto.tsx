import type { AppContext } from "@/lib/navigation";

/**
 * Ruta de notificaciones según el contexto del panel.
 * Cada panel tiene su propio centro de notificaciones.
 */
export function notificacionRuta(contexto: AppContext): string {
  switch (contexto) {
    case "admin":
      return "/admin/notificaciones";
    case "tecnico":
      return "/tecnico/notificaciones";
    case "coordinador":
      return "/coordinador/notificaciones";
    case "usuario":
      return "/notificaciones";
    default:
      return "/notificaciones";
  }
}