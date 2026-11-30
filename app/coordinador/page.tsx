import { redirect } from "next/navigation";

/**
 * Redirección a dashboard - página principal del panel coordinador.
 * El layout coordinador ya valida el acceso mediante exigirPanel("coordinador").
 */
export default function CoordinadorHomePage() {
  redirect("/coordinador/dashboard");
}