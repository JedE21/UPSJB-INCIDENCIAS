import type { Metadata } from "next";
import Image from "next/image";
import { FormularioRegistroTipo } from "@/components/auth/formulario-registro-tipo";

export const metadata: Metadata = { title: "Solicitar acceso — SIR UPSJB" };

interface Props {
  searchParams: Promise<{ tipo?: "ALUMNO" | "DOCENTE" }>;
}

export default async function RegistroPage({ searchParams }: Props) {
  const params = await searchParams;
  const tipo = params.tipo === "DOCENTE" ? "DOCENTE" : "ALUMNO";

  return (
    <main className="relative flex flex-1 flex-col items-center justify-center gap-4 px-4 py-16 min-h-screen">
      {/* Fondo: campus universitario (Filial Ica) */}
      <Image
        src="/filial-ica.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-20 object-cover object-center"
      />
      {/* Velo oscuro institucional */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-background/55"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-background/40 via-transparent to-background"
      />

      <FormularioRegistroTipo tipo={tipo} />

      <p className="absolute bottom-4 right-4 hidden text-[11px] text-muted-foreground/80 sm:block">
        Campus universitario — Filial Ica
      </p>
    </main>
  );
}