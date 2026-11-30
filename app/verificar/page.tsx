import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { destinoInterno } from "@/lib/auth/institucional";
import { createClient } from "@/lib/supabase/server";
import { estadoMfa } from "@/lib/auth/mfa";
import { getSesion } from "@/lib/auth/session";
import { homeDeRoles } from "@/lib/auth/roles";
import { cerrarSesion } from "@/lib/auth/actions";
import { FormularioVinculacion, FormularioOtp } from "@/components/auth/formulario-seguridad";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LogoUpsjb } from "@/components/layout/logo-upsjb";

export const metadata: Metadata = { title: "Verificación de identidad" };

export default async function VerificarPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const estado = await estadoMfa();

  // Si el estado está completo, redirigir al panel correspondiente
  if (estado?.paso === "completo") {
    const sesion = await getSesion();
    if (sesion) redirect(destinoInterno((await cookies()).get("sir_siguiente")?.value) ?? homeDeRoles(sesion.roles));
  }

  // Redirigir según el estado de la identidad institucional
  if (estado?.paso === "pendiente") redirect("/solicitud-pendiente");
  if (estado?.paso === "rechazado") redirect("/solicitud-rechazada");
  if (estado?.paso === "suspendido") redirect("/solicitud-suspendida");

  const vincular = estado?.paso === "vincular";

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md border-t-4 border-t-primary bg-card/90 shadow-2xl">
        <CardHeader>
          <LogoUpsjb className="mb-4 h-12" />
          <CardTitle>
            {vincular ? "Vincular correo institucional" : "Verificación de identidad"}
          </CardTitle>
          <CardDescription>
            {vincular
              ? "Para proteger tu cuenta, debes vincular y verificar tu correo institucional. Podrás seguir iniciando sesión con tus credenciales actuales."
              : "Ingresa el código de seis dígitos enviado a tu correo institucional"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {!estado && (
            <p role="alert">
              No se pudo consultar la seguridad de la cuenta. Intenta nuevamente o contacta al administrador.
            </p>
          )}
          {vincular && <FormularioVinculacion />}
          {estado?.paso === "verificar" && <FormularioOtp estado={estado} />}
          <a href="/verificar" className="block text-center text-sm underline">
            Actualizar estado
          </a>
          <form action={cerrarSesion}>
            <Button type="submit" variant="ghost" className="w-full">
              Cerrar sesión
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}