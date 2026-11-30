import type { Metadata } from "next";
import Image from "next/image";
import { Lock, ShieldAlert, UserX } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LogoUpsjb } from "@/components/layout/logo-upsjb";
import { siteConfig } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";
import { estadoMfa } from "@/lib/auth/mfa";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: "Cuenta suspendida" };

export default async function SolicitudSuspendidaPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const estado = await estadoMfa();
  if (estado?.paso !== "suspendido") {
    if (estado?.paso === "completo") redirect("/");
    if (estado?.paso === "pendiente") redirect("/solicitud-pendiente");
    if (estado?.paso === "rechazado") redirect("/solicitud-rechazada");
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

      <Card className="w-full max-w-md border-t-4 border-t-destructive bg-card/90 shadow-2xl">
        <CardHeader>
          <div className="flex items-center gap-3 mb-4">
            <div className="flex size-12 items-center justify-center rounded-xl bg-destructive/10">
              <Lock className="size-6 text-destructive" aria-hidden />
            </div>
            <CardTitle className="text-xl">Cuenta suspendida</CardTitle>
          </div>
          <CardDescription className="text-center">
            Tu cuenta ha sido suspendida por el administrador. No puedes acceder a los módulos
            del sistema hasta que se restablezca tu acceso.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="rounded-lg border bg-destructive/10 p-4 text-center">
            <p className="text-sm text-destructive">
              <strong>Estado:</strong> SUSPENDIDA
            </p>
          </div>

          <div className="rounded-lg border bg-muted/30 p-4">
            <h4 className="font-medium mb-2 flex items-center gap-2">
              <UserX className="size-4 text-primary" aria-hidden />
              ¿Qué significa esto?
            </h4>
            <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
              <li>Tu acceso al sistema ha sido desactivado temporalmente.</li>
              <li>No podrás iniciar sesión ni acceder a ningún módulo.</li>
              <li>Contacta al administrador para conocer el motivo y solicitar la reactivación.</li>
            </ul>
          </div>

          <a href="/verificar" className="block text-center text-sm underline">
            Volver a verificación
          </a>
        </CardContent>
      </Card>
    </main>
  );
}