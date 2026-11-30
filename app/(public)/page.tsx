import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  Building2,
  Camera,
  CheckCircle2,
  ClipboardList,
  FileSearch,
  History,
  Lock,
  MapPin,
  QrCode,
  ScanLine,
  ShieldCheck,
  Users,
} from "lucide-react";
import { FadeIn } from "@/components/motion/fade-in";
import { Button } from "@/components/ui/button";
import { AppMovilPromo } from "@/components/shared/app-movil-promo";
import { LogoUpsjb } from "@/components/layout/logo-upsjb";
import { tieneRol } from "@/lib/auth/session";
import { siteConfig } from "@/lib/site";

const pasos = [
  {
    icon: QrCode,
    title: "Escanea el QR",
    description:
      "Cada aula, laboratorio y oficina cuenta con un código QR institucional único en un lugar visible.",
  },
  {
    icon: ClipboardList,
    title: "Reporta la incidencia",
    description:
      "El sistema identifica sede, pabellón y ambiente automáticamente. Tú solo describes qué ocurrió.",
  },
  {
    icon: FileSearch,
    title: "Haz seguimiento",
    description:
      "Recibe un código único y consulta el estado, la atención y el historial de tu reporte.",
  },
];

const beneficios = [
  {
    icon: MapPin,
    title: "Ubicación automática",
    description:
      "El QR identifica el ambiente exacto. Sin escribir sede, pabellón ni piso, y sin errores de ubicación.",
  },
  {
    icon: History,
    title: "Trazabilidad completa",
    description:
      "Cada reporte conserva su historial de estados y atenciones, de principio a fin.",
  },
  {
    icon: Users,
    title: "Acceso por roles",
    description:
      "Estudiantes, docentes, técnicos y administración ven únicamente lo que les corresponde.",
  },
  {
    icon: Camera,
    title: "Evidencia fotográfica",
    description:
      "Adjunta una foto del problema para que el equipo técnico llegue preparado a atenderlo.",
  },
  {
    icon: Bell,
    title: "Notificaciones",
    description:
      "Recibe avisos cuando tu incidencia cambia de estado o cuando se te asigna una atención.",
  },
  {
    icon: Lock,
    title: "Datos protegidos",
    description:
      "Acceso con verificación institucional y políticas de seguridad. La información se mantiene reservada.",
  },
];

const capacidades = [
  { icon: Building2, label: "Infraestructura", detalle: "Sedes, pabellones y ambientes" },
  { icon: QrCode, label: "Códigos QR", detalle: "Un identificador por ambiente" },
  { icon: Users, label: "Roles y permisos", detalle: "Cada perfil con su alcance" },
  { icon: ShieldCheck, label: "Acceso seguro", detalle: "Sesiones y políticas RLS" },
];

/**
 * Inicio público del sistema — composición Institutional Obsidian.
 *
 * Capas del hero: fotografía institucional → velo oscuro → luz roja →
 * rejilla técnica → objetos flotantes en perspectiva → tipografía y CTA.
 */
export default async function HomePage() {
  const esTecnico = await tieneRol("TECNICO");

  return (
    <div className="flex flex-col overflow-x-clip">
      {/* ================= HERO ================= */}
      <section className="relative isolate overflow-hidden border-b border-border/60">
        <div className="absolute inset-0 -z-30">
          <Image
            src="/upsjb-ica.jpg"
            alt="Campus de la Universidad Privada San Juan Bautista, Filial Ica"
            fill
            priority
            sizes="100vw"
            className="entrada-foto object-cover object-center opacity-45"
          />
        </div>
        <div aria-hidden className="absolute inset-0 -z-20 bg-[#090909]/72" />
        <div
          aria-hidden
          className="absolute inset-0 -z-20 bg-gradient-to-r from-[#090909] via-[#090909]/86 to-[#090909]/35"
        />
        <div aria-hidden className="luz-roja pointer-events-none absolute inset-0 -z-10" />
        <div
          aria-hidden
          className="rejilla-institucional pointer-events-none absolute inset-0 -z-10 opacity-60"
        />
        <div
          aria-hidden
          className="textura-grano pointer-events-none absolute inset-0 -z-10"
        />

        <div className="mx-auto grid w-full max-w-7xl items-center gap-16 px-seguro pb-20 pt-14 lg:grid-cols-[1.02fr_0.98fr] lg:gap-10 lg:pb-28 lg:pt-20">
          {/* Copy institucional */}
          <div className="flex flex-col items-start gap-7 text-left">
            <div className="entrada-hero flex items-center gap-3">
              <Link
                href="/"
                aria-label="Universidad Privada San Juan Bautista"
                className="rounded-xl bg-white px-3 py-2 shadow-[0_18px_40px_-18px_rgb(0_0_0/80%)] ring-1 ring-white/25"
              >
                <LogoUpsjb className="h-7" />
              </Link>
              <span className="h-8 w-px bg-white/15" aria-hidden />
              <p className="text-[11px] font-semibold uppercase leading-relaxed tracking-[0.16em] text-white/70">
                <span className="block">{siteConfig.institution}</span>
                <span className="block text-white/45">{siteConfig.branch}</span>
              </p>
            </div>

            <h1 className="entrada-hero retraso-1 max-w-2xl text-balance font-[Manrope] text-[38px] font-extrabold leading-[1.03] tracking-tight sm:text-6xl lg:text-[68px]">
              Incidencias del campus,
              <span className="mt-2 block texto-degradado">gestión de nivel institucional.</span>
            </h1>

            <p className="entrada-hero retraso-2 max-w-lg text-pretty text-base leading-relaxed text-white/65 sm:text-lg">
              {siteConfig.name} centraliza el registro, la atención y el seguimiento de las
              incidencias del campus. Un flujo claro, trazable y seguro para toda la comunidad
              universitaria.
            </p>

            <div className="entrada-hero retraso-3 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Button asChild size="lg" className="group h-12 rounded-full px-7 text-[15px]">
                <Link href="/reportar">
                  Reportar incidencia
                  <ArrowRight
                    className="transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden
                  />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-12 rounded-full border-white/20 bg-white/[0.04] px-7 text-[15px] backdrop-blur hover:bg-white/[0.09]"
              >
                <Link href="/seguimiento">
                  <FileSearch aria-hidden />
                  Consultar seguimiento
                </Link>
              </Button>
            </div>

            <ul className="entrada-hero retraso-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-white/55">
              {[
                "Escaneo QR por ambiente",
                "Seguimiento con código único",
                "Verificación institucional",
              ].map((item) => (
                <li key={item} className="inline-flex items-center gap-2">
                  <CheckCircle2 className="size-3.5 text-primary" aria-hidden />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Composición de producto en perspectiva */}
          <FadeIn delay={0.18} className="relative mx-auto w-full max-w-md lg:mx-0 lg:max-w-none">
            <div className="escena-3d relative">
              <div
                aria-hidden
                className="pointer-events-none absolute -inset-10 -z-10 rounded-[3rem] bg-[radial-gradient(closest-side,rgb(255_10_65/24%),transparent)] blur-3xl"
              />

              {/* Tarjeta principal del reporte */}
              <div className="capa-3d tarjeta-3d relative rounded-[26px] border border-white/12 bg-[#131315]/92 p-5 shadow-[0_60px_120px_-50px_rgb(0_0_0/100%)] backdrop-blur-xl sm:p-6">
                <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-9 items-center justify-center rounded-xl border border-primary/30 bg-primary/12 text-primary">
                      <ScanLine className="size-4" aria-hidden />
                    </span>
                    <div>
                      <p className="text-sm font-semibold">Estado del reporte</p>
                      <p className="text-[11px] text-white/45">Seguimiento institucional</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-2 rounded-full border border-[#a0b034]/30 bg-[#a0b034]/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#c3d26a]">
                    <span className="size-1.5 rounded-full bg-[#a0b034]" aria-hidden />
                    Activo
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between rounded-xl border border-white/10 bg-black/40 px-3 py-2.5">
                  <span className="font-tecnica text-[11px] text-white/45">
                    Código de seguimiento
                  </span>
                  <span className="font-tecnica text-xs font-semibold tracking-wider text-white">
                    INC-2026-XXXXX
                  </span>
                </div>

                <div className="mt-3 flex items-start gap-3 rounded-xl border border-primary/25 bg-primary/[0.07] px-3 py-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                    <MapPin className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">Aula B-104</p>
                    <p className="text-[11px] text-white/50">
                      Pabellón B · Piso 1 · Filial Ica
                    </p>
                  </div>
                  <span className="ml-auto shrink-0 rounded-md border border-white/12 bg-black/40 px-2 py-0.5 text-[10px] text-white/55">
                    QR verificado
                  </span>
                </div>

                <ol className="mt-5 flex flex-col gap-0">
                  {[
                    { titulo: "Reporte registrado", detalle: "Ubicación y categoría confirmadas" },
                    { titulo: "Asignación técnica", detalle: "Derivado al área responsable" },
                    { titulo: "Atención y cierre", detalle: "Resolución con historial trazable" },
                  ].map((etapa, i) => (
                    <li key={etapa.titulo} className="relative flex gap-3 pb-4 last:pb-0">
                      {i < 2 ? (
                        <span
                          aria-hidden
                          className="absolute left-[11px] top-6 h-[calc(100%-1rem)] w-px bg-gradient-to-b from-primary/60 to-white/10"
                        />
                      ) : null}
                      <span
                        className={
                          i === 0
                            ? "relative z-10 mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-primary bg-primary text-[10px] font-bold text-white shadow-[0_0_18px_-2px_rgb(255_10_65/60%)]"
                            : "relative z-10 mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-white/15 bg-[#090909] text-[10px] font-bold text-white/45"
                        }
                        aria-hidden
                      >
                        {i + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13px] font-medium leading-6">{etapa.titulo}</p>
                        <p className="text-[11px] text-white/45">{etapa.detalle}</p>
                      </div>
                    </li>
                  ))}
                </ol>

                <div className="mt-4 flex items-center gap-2 border-t border-white/10 pt-4 text-[11px] text-white/45">
                  <ShieldCheck className="size-3.5 text-primary" aria-hidden />
                  Visibilidad del reporte según el rol y las políticas de acceso.
                </div>
              </div>

              {/* Objetos flotantes 3D */}
              <div
                aria-hidden
                className="flotante absolute -top-16 left-3 hidden rounded-2xl border border-white/14 bg-[#171719]/95 px-3.5 py-3 shadow-[0_30px_60px_-30px_rgb(0_0_0/100%)] backdrop-blur-md sm:block"
                style={{ ["--retraso" as string]: "0.8s", ["--giro" as string]: "-4deg" }}
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex size-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
                    <QrCode className="size-4" />
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold">Ambiente verificado</p>
                    <p className="font-tecnica text-[10px] text-white/45">AMB-ICA-B104</p>
                  </div>
                </div>
              </div>

              <div
                aria-hidden
                className="flotante-lento absolute -bottom-12 right-4 hidden rounded-2xl border border-white/14 bg-[#171719]/95 px-3.5 py-3 shadow-[0_30px_60px_-30px_rgb(0_0_0/100%)] backdrop-blur-md sm:block"
                style={{ ["--retraso" as string]: "1.6s", ["--giro" as string]: "3deg" }}
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex size-8 items-center justify-center rounded-lg bg-[#a0b034]/15 text-[#c3d26a]">
                    <CheckCircle2 className="size-4" />
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold">Historial trazable</p>
                    <p className="text-[10px] text-white/45">Cada cambio, registrado</p>
                  </div>
                </div>
              </div>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* ============ CAPACIDADES / FRANJA INSTITUCIONAL ============ */}
      <section aria-label="Capacidades del sistema" className="border-b border-border/60 bg-card/40">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-px px-seguro py-2 sm:grid-cols-4">
          {capacidades.map((cap) => (
            <div
              key={cap.label}
              className="flex items-start gap-3 border-l border-white/[0.06] px-2 py-6 first:border-l-0 sm:px-6"
            >
              <cap.icon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              <div>
                <p className="text-[13px] font-semibold">{cap.label}</p>
                <p className="text-[11px] text-muted-foreground">{cap.detalle}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Descarga de la app móvil (ROL TÉCNICO) */}
      {esTecnico ? <AppMovilPromo /> : null}

      {/* ================= CÓMO FUNCIONA ================= */}
      <section className="relative mx-auto w-full max-w-7xl px-seguro py-24">
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-0 -z-10 h-64 w-[42rem] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(255_10_65/10%),transparent)] blur-2xl"
        />
        <FadeIn>
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">
                Proceso institucional
              </p>
              <h2 className="mt-3 text-balance text-3xl font-bold tracking-tight sm:text-[42px] sm:leading-[1.1]">
                De un reporte aislado a un proceso trazable
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
              Registro, clasificación, asignación, atención y cierre con seguimiento en cada etapa
              del servicio.
            </p>
          </div>
        </FadeIn>

        <div className="escena-3d mt-14 grid gap-5 md:grid-cols-3">
          {pasos.map((paso, i) => (
            <FadeIn key={paso.title} delay={0.08 + i * 0.09}>
              <div className="tarjeta-3d group relative flex h-full flex-col gap-6 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-white/[0.055] to-transparent p-7">
                <div
                  aria-hidden
                  className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-[radial-gradient(closest-side,rgb(255_10_65/16%),transparent)] opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                />
                <div className="flex items-center justify-between">
                  <span className="flex size-12 items-center justify-center rounded-2xl border border-primary/30 bg-gradient-to-b from-primary/25 to-primary/5 text-primary shadow-[0_18px_40px_-20px_rgb(255_10_65/80%)]">
                    <paso.icon className="size-5" aria-hidden />
                  </span>
                  <span className="font-[Manrope] text-5xl font-extrabold text-white/[0.07] transition-colors group-hover:text-primary/25">
                    0{i + 1}
                  </span>
                </div>
                <div>
                  <h3 className="text-lg font-semibold">{paso.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {paso.description}
                  </p>
                </div>
              </div>
            </FadeIn>
          ))}
        </div>
      </section>

      {/* ================= EDITORIAL + BENEFICIOS ================= */}
      <section className="border-y border-border/60 bg-[#0c0c0e]">
        <div className="mx-auto w-full max-w-7xl px-seguro py-24">
          <div className="grid items-start gap-14 lg:grid-cols-[0.9fr_1.1fr]">
            {/* Fotografía institucional enmarcada */}
            <FadeIn className="relative">
              <div className="escena-3d relative">
                <div className="marco-foto entrada-foto relative aspect-[4/5] w-full overflow-hidden rounded-[28px]">
                  <Image
                    src="/filial-ica2.jpg"
                    alt="Instalaciones de la Filial Ica de la Universidad Privada San Juan Bautista"
                    fill
                    sizes="(min-width: 1024px) 40vw, 100vw"
                    className="object-cover"
                  />
                  <div
                    aria-hidden
                    className="absolute inset-0 bg-gradient-to-t from-[#090909] via-[#090909]/25 to-transparent"
                  />
                  <div
                    aria-hidden
                    className="absolute inset-0 bg-[radial-gradient(30rem_20rem_at_20%_0%,rgb(255_10_65/22%),transparent_60%)]"
                  />
                  <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2 p-7">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-primary">
                      Campus UPSJB
                    </p>
                    <p className="font-[Manrope] text-2xl font-bold leading-tight text-white">
                      Una sola plataforma para todo el campus
                    </p>
                    <p className="text-sm text-white/65">
                      {siteConfig.institution} · {siteConfig.branch}
                    </p>
                  </div>
                </div>

                <div
                  className="flotante absolute -right-5 top-10 hidden rounded-2xl border border-white/14 bg-[#171719]/95 px-4 py-3 shadow-[0_30px_70px_-30px_rgb(0_0_0/100%)] backdrop-blur-md sm:block"
                  aria-hidden
                  style={{ ["--retraso" as string]: "0.4s" }}
                >
                  <p className="font-tecnica text-[10px] uppercase tracking-[0.16em] text-white/45">
                    Cobertura
                  </p>
                  <p className="mt-1 text-sm font-semibold">Sedes y filiales</p>
                  <p className="text-[11px] text-white/45">Infraestructura institucional</p>
                </div>
              </div>
            </FadeIn>

            <div>
              <FadeIn>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">
                  Por qué SIR-UPSJB
                </p>
                <h2 className="mt-3 max-w-xl text-balance text-3xl font-bold tracking-tight sm:text-[40px] sm:leading-[1.1]">
                  Diseñado para la operación institucional
                </h2>
                <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                  Cada capacidad responde a una necesidad real del campus: reportar rápido, atender
                  con orden y mantener la información segura.
                </p>
              </FadeIn>

              <div className="mt-10 grid gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/[0.06] sm:grid-cols-2">
                {beneficios.map((b, i) => (
                  <FadeIn key={b.title} delay={0.03 * i}>
                    <div className="group flex h-full flex-col gap-3 bg-[#0c0c0e] p-6 transition-colors hover:bg-[#141416]">
                      <span className="flex size-10 items-center justify-center rounded-xl border border-white/12 bg-white/[0.04] text-primary transition-colors group-hover:border-primary/40 group-hover:bg-primary/10">
                        <b.icon className="size-[18px]" aria-hidden />
                      </span>
                      <h3 className="text-[15px] font-semibold">{b.title}</h3>
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {b.description}
                      </p>
                    </div>
                  </FadeIn>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= QR / UBICACIÓN ================= */}
      <section className="relative mx-auto w-full max-w-7xl px-seguro py-24">
        <div className="grid items-center gap-14 lg:grid-cols-2">
          <FadeIn>
            <div className="flex flex-col gap-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">
                Identificación por QR
              </p>
              <h2 className="text-balance text-3xl font-bold tracking-tight sm:text-[40px] sm:leading-[1.1]">
                La ubicación correcta, sin escribirla
              </h2>
              <p className="max-w-lg text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">
                Al escanear el código del ambiente, el sistema determina la sede, el pabellón, el
                piso y el aula. El reporte nace con la ubicación exacta y llega al área
                responsable, sin pasos manuales ni datos ambiguos.
              </p>

              <ul className="mt-1 flex flex-col gap-3">
                {[
                  "Identificación jerárquica completa del ambiente",
                  "Reporte desde cualquier teléfono con cámara",
                  "El código QR permanece vinculado al ambiente",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                    <span className="text-foreground/90">{item}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-1">
                <Button asChild variant="outline" className="rounded-full">
                  <Link href="/informacion">
                    Cómo funciona el sistema
                    <ArrowUpRight aria-hidden />
                  </Link>
                </Button>
              </div>
            </div>
          </FadeIn>

          <FadeIn delay={0.12}>
            <div className="escena-3d relative mx-auto aspect-[4/3] w-full max-w-lg">
              <div className="tarjeta-3d relative h-full overflow-hidden rounded-[28px] border border-white/12 bg-[#101012] p-6">
                <div aria-hidden className="lector-grid absolute inset-0 opacity-50" />
                <div
                  aria-hidden
                  className="absolute inset-0 bg-[radial-gradient(28rem_18rem_at_50%_50%,rgb(255_10_65/14%),transparent_70%)]"
                />
                <div className="relative flex h-full flex-col">
                  <div className="flex items-center justify-between">
                    <span className="chip-tecnico rounded-full border border-white/12 bg-black/40 px-2.5 py-1 text-white/55">
                      Lector institucional
                    </span>
                    <span className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-[#c3d26a]">
                      <span className="live-dot" aria-hidden />
                      Listo
                    </span>
                  </div>

                  <div className="relative flex flex-1 items-center justify-center">
                    <div className="relative flex size-44 items-center justify-center rounded-3xl border border-primary/25 bg-black/45">
                      {[
                        "left-3 top-3 border-l-2 border-t-2",
                        "right-3 top-3 border-r-2 border-t-2",
                        "left-3 bottom-3 border-l-2 border-b-2",
                        "right-3 bottom-3 border-r-2 border-b-2",
                      ].map((pos) => (
                        <span
                          key={pos}
                          aria-hidden
                          className={`esquina-qr absolute size-6 rounded-[4px] border-primary ${pos}`}
                        />
                      ))}
                      <QrCode className="size-24 text-primary/85" aria-hidden />
                      <span
                        aria-hidden
                        className="lector-scanline absolute inset-x-5 h-px bg-gradient-to-r from-transparent via-primary to-transparent"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/45 px-3 py-2.5">
                    <span className="flex size-8 items-center justify-center rounded-lg bg-primary/12 text-primary">
                      <MapPin className="size-4" aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium">Aula B-104</p>
                      <p className="text-[11px] text-white/45">
                        Filial Ica · Pabellón B · Piso 1
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* ================= CTA FINAL ================= */}
      <section className="relative overflow-hidden border-t border-border/60">
        <div aria-hidden className="absolute inset-0 -z-20">
          <Image
            src="/filial-ica.jpg"
            alt=""
            fill
            sizes="100vw"
            className="object-cover opacity-25"
            aria-hidden
          />
        </div>
        <div aria-hidden className="absolute inset-0 -z-10 bg-[#090909]/80" />
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[radial-gradient(38rem_22rem_at_50%_120%,rgb(255_10_65/28%),transparent_70%)]"
        />
        <FadeIn className="relative mx-auto w-full max-w-4xl px-seguro py-24 text-center">
          <div className="mx-auto flex max-w-2xl flex-col items-center gap-6">
            <span className="flex size-14 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary shadow-[0_20px_50px_-20px_rgb(255_10_65/90%)]">
              <Building2 className="size-6" aria-hidden />
            </span>
            <h2 className="text-balance text-3xl font-bold tracking-tight sm:text-[44px] sm:leading-[1.05]">
              Una sola plataforma para todo el campus
            </h2>
            <p className="max-w-xl text-pretty text-sm leading-relaxed text-white/60 sm:text-base">
              Reporta una incidencia escaneando el QR de tu ambiente o consulta el estado de un
              reporte con su código de seguimiento.
            </p>
            <div className="mt-1 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Button asChild size="lg" className="h-12 rounded-full px-7">
                <Link href="/reportar">
                  Reportar incidencia
                  <ArrowRight aria-hidden />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-12 rounded-full border-white/20 bg-white/[0.04] px-7 hover:bg-white/[0.09]"
              >
                <Link href="/seguimiento">Consultar seguimiento</Link>
              </Button>
            </div>
          </div>
        </FadeIn>
      </section>
    </div>
  );
}
