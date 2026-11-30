import type { Metadata } from "next";
import Image from "next/image";
import { Clock, ShieldCheck, AlertCircle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LogoUpsjb } from "@/components/layout/logo-upsjb";
import { siteConfig } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";
import { estadoMfa } from "@/lib/auth/mfa";
import { getSesion } from "@/lib/auth/session";
import { homeDeRoles } from "@/lib/auth/roles";
import { cerrarSesion } from "@/lib/auth/actions";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: "Solicitud pendiente" };

export default async function SolicitudPendientePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const estado = await estadoMfa();
  if (estado?.paso === "completo") {
    const sesion = await getSesion();
    if (sesion) redirect(homeDeRoles(sesion.roles));
  }

  return (
    <main className="relative flex flex-1 flex-col items-center justify-center gap-4 px-4 py-16">
      <Image
        src="/filial-ica.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-20 object-cover object-center"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-background/55"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-background/40 via-transparent to-background"
      />

      <Card className="w-full max-w-md border-t-4 border-t-amber-500 bg-card/90 shadow-2xl">
        <CardHeader>
          <LogoUpsjb className="mb-4 h-12" />
          <div className="flex items-center gap-3 mb-4">
            <div className="flex size-12 items-center justify-center rounded-xl bg-amber-500/10">
              <Clock className="size-6 text-amber-600" aria-hidden />
            </div>
            <CardTitle className="text-xl">Solicitud en revisión</CardTitle>
          </div>
          <CardDescription className="text-center">
            Tu solicitud de acceso fue recibida correctamente. El administrador revisará tus datos y
            comprobará tu identidad institucional. Te notificaremos por correo cuando se tome una decisión.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="rounded-lg border bg-amber-50 p-4 text-center">
            <p className="text-sm text-amber-800">
              <strong>Estado:</strong> PENDIENTE
            </p>
            <p className="mt-2 text-sm text-amber-700">
              No puedes acceder a los módulos internos hasta que un administrador apruebe tu solicitud.
            </p>
          </div>

          <div className="rounded-lg border bg-muted/30 p-4">
            <h4 className="font-medium mb-2 flex items-center gap-2">
              <ShieldCheck className="size-4 text-primary" aria-hidden />
              ¿Qué sigue?
            </h4>
            <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
              <li>El administrador verificará tu identidad institucional.</li>
              <li>Comprobará que los datos coincidan con los registros oficiales.</li>
              <li>Recibirás un correo cuando se apruebe o rechace la solicitud.</li>
              <li>Si es aprobada, podrás acceder con tu correo y código OTP.</li>
            </ul>
          </div>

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