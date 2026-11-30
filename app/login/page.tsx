import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Bell, Fingerprint, FileSearch, ShieldCheck, Users } from "lucide-react";
import { FormularioLoginOTP } from "@/components/auth/formulario-login-otp";
import { LogoUpsjb } from "@/components/layout/logo-upsjb";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = { title: "Iniciar sesión" };

interface Props {
  searchParams: Promise<{ siguiente?: string; error?: string; cerrado?: string; registro?: string }>;
}

const capacidades = [
  {
    icon: FileSearch,
    title: "Seguimiento con código único",
    description: "Consulta el estado y el historial de cada incidencia.",
  },
  {
    icon: Bell,
    title: "Notificaciones de avance",
    description: "Recibe avisos cuando tu reporte cambia de estado.",
  },
  {
    icon: Users,
    title: "Acceso por roles institucionales",
    description: "Cada perfil accede únicamente a lo que le corresponde.",
  },
];

export default async function LoginPage({ searchParams }: Props) {
  const params = await searchParams;
  const siguiente =
    params.siguiente && params.siguiente.startsWith("/") && !params.siguiente.startsWith("//")
      ? params.siguiente
      : undefined;

  return (
    <main className="relative flex min-h-dvh flex-col bg-[#090909] lg:grid lg:grid-cols-[1.06fr_1fr]">
      {/* ============ PANEL INSTITUCIONAL FOTOGRÁFICO ============ */}
      <section className="relative hidden overflow-hidden lg:flex lg:flex-col">
        <Image
          src="/filial-ica2.jpg"
          alt="Campus de la Universidad Privada San Juan Bautista, Filial Ica"
          fill
          priority
          sizes="(min-width: 1024px) 55vw, 100vw"
          className="entrada-foto object-cover object-center"
        />
        {/* Capas: duotono oscuro, luz roja ambiental, rejilla y grano. */}
        <div aria-hidden className="absolute inset-0 bg-[#090909]/45" />
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-b from-[#090909]/70 via-[#090909]/72 to-[#090909]"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-r from-[#090909]/40 to-transparent"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(46rem_32rem_at_10%_0%,rgb(255_10_65/32%),transparent_62%)]"
        />
        <div
          aria-hidden
          className="rejilla-institucional pointer-events-none absolute inset-0 opacity-35"
        />
        <div aria-hidden className="textura-grano pointer-events-none absolute inset-0" />

        <div className="relative z-10 flex min-h-dvh flex-col justify-between p-10 xl:p-14">
          <div className="entrada-hero flex items-center justify-between gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 shadow-[0_18px_40px_-18px_rgb(0_0_0/80%)] ring-1 ring-white/25"
              aria-label="Ir al inicio"
            >
              <LogoUpsjb className="h-7" />
            </Link>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/80 backdrop-blur">
              <span className="live-dot" aria-hidden />
              Sistema institucional
            </span>
          </div>

          <div className="entrada-hero retraso-2 max-w-lg">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#ff8fa3]">
              {siteConfig.institution} · {siteConfig.branch}
            </p>
            <h1 className="mt-4 text-balance font-[Manrope] text-[42px] font-extrabold leading-[1.06] tracking-tight text-white">
              El campus, atendido con
              <span className="block texto-degradado">estándar institucional.</span>
            </h1>
            <p className="mt-5 max-w-md text-pretty text-sm leading-relaxed text-white/65">
              {siteConfig.name} reúne el registro, la atención y el seguimiento de las incidencias
              del campus en una sola plataforma segura y trazable.
            </p>

            <ul className="mt-9 flex flex-col gap-4">
              {capacidades.map((cap) => (
                <li key={cap.title} className="flex items-start gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/[0.07] text-[#ff8fa3]">
                    <cap.icon className="size-4" aria-hidden />
                  </span>
                  <div>
                    <p className="text-[13px] font-medium text-white">{cap.title}</p>
                    <p className="text-xs text-white/50">{cap.description}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="entrada-hero retraso-3 flex items-center justify-between gap-4 border-t border-white/10 pt-6 text-[11px] text-white/40">
            <span>
              © {new Date().getFullYear()} {siteConfig.institution}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Fingerprint className="size-3.5" aria-hidden />
              Acceso con verificación en dos pasos
            </span>
          </div>
        </div>
      </section>

      {/* ============ PANEL DE ACCESO ============ */}
      <section className="relative flex flex-1 flex-col justify-center overflow-hidden px-4 py-12 sm:px-8 lg:px-12">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(40rem_28rem_at_84%_0%,rgb(255_10_65/12%),transparent_70%)]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-0 hidden w-px bg-gradient-to-b from-transparent via-white/12 to-transparent lg:block"
        />

        <div className="mx-auto flex w-full max-w-[440px] flex-col gap-6">
          {/* Marca en móvil / tablet. */}
          <div className="flex flex-col items-start gap-4 lg:hidden">
            <Link href="/" className="inline-flex items-center gap-2" aria-label="Ir al inicio">
              <span className="rounded-xl bg-white px-3 py-2 shadow-[0_18px_40px_-18px_rgb(0_0_0/80%)]">
                <LogoUpsjb className="h-7" />
              </span>
            </Link>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              {siteConfig.institution} · {siteConfig.branch}
            </p>
          </div>

          {/* Avisos de contexto (conservan los parámetros originales). */}
          {params.cerrado ? (
            <p
              role="status"
              className="rounded-xl border border-border/80 bg-card px-4 py-2.5 text-sm text-muted-foreground"
            >
              Sesión cerrada correctamente.
            </p>
          ) : null}
          {params.registro ? (
            <p
              role="status"
              className="rounded-xl border border-primary/25 bg-primary/[0.07] p-4 text-sm text-foreground/90"
            >
              Cuenta registrada. Inicia sesión para verificar tu correo institucional. Tu acceso
              quedará pendiente de aprobación.
            </p>
          ) : null}
          {params.error ? (
            <p
              role="alert"
              className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm text-destructive"
            >
              El enlace no es válido o expiró. Inicia sesión normalmente.
            </p>
          ) : null}

          <div className="superficie relative rounded-3xl p-6 shadow-[0_50px_120px_-60px_rgb(0_0_0/100%)] sm:p-8">
            <div
              aria-hidden
              className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-primary/70 to-transparent"
            />
            <FormularioLoginOTP siguiente={siguiente} />
          </div>

          <div className="flex flex-col gap-3 border-t border-border/70 pt-5 text-xs text-muted-foreground">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
            >
              <ArrowLeft className="size-3.5" aria-hidden />
              Volver al inicio del sistema
            </Link>
            <p>
              {siteConfig.institution} — {siteConfig.branch}. El acceso está reservado a la
              comunidad universitaria autorizada.
            </p>
            <p className="inline-flex items-center gap-1.5">
              <ShieldCheck className="size-3.5 text-primary" aria-hidden />
              Conexión cifrada · Sesión verificada por correo institucional
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
