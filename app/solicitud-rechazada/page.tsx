import type { Metadata } from "next";
import Image from "next/image";
import { XCircle, ShieldX, Mail } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LogoUpsjb } from "@/components/layout/logo-upsjb";
import { siteConfig } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";
import { estadoMfa } from "@/lib/auth/mfa";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: "Solicitud rechazada" };

export default async function SolicitudRechazadaPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const estado = await estadoMfa();
  if (estado?.paso !== "rechazado") {
    if (estado?.paso === "completo") redirect("/");
    if (estado?.paso === "pendiente") redirect("/solicitud-pendiente");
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
              <XCircle className="size-6 text-destructive" aria-hidden />
            </div>
            <CardTitle className="text-xl">Solicitud no aprobada</CardTitle>
          </div>
          <CardDescription className="text-center">
            Tu solicitud de acceso no fue aprobada por el administrador. A continuación se muestra
            la información de referencia para que puedas contactar con la administración.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="rounded-lg border bg-destructive/10 p-4 text-center">
            <p className="text-sm text-destructive">
              <strong>Estado:</strong> RECHAZADA
            </p>
          </div>

          <div className="rounded-lg border bg-muted/30 p-4">
            <h4 className="font-medium mb-2 flex items-center gap-2">
              <Mail className="size-4 text-primary" aria-hidden />
              Pasos a seguir
            </h4>
            <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
              <li>Contacta al administrador del sistema para conocer el motivo.</li>
              <li>Proporciona la referencia de revisión si está disponible.</li>
              <li>Si consideras que hubo un error, puedes solicitar una nueva revisión.</li>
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