import { redirect } from "next/navigation";

/**
 * Redirección a dashboard - página principal del panel técnico.
 * El layout técnico ya valida el acceso mediante exigirPanel("tecnico").
 */
export default function TecnicoHomePage() {
  redirect("/tecnico/dashboard");
}