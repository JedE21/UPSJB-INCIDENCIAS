import Image from "next/image";
import {
  BellRing,
  Camera,
  Download,
  Handshake,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";
import { FadeIn } from "@/components/motion/fade-in";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

/** Enlace de descarga oficial del APK móvil para técnicos. */
export const APP_MOVIL_URL = "https://www.mediafire.com/file/y0lyr5oyt94a2i2/SIR-UPSJB_Movil.apk/file";
export const APP_MOVIL_VERSION = "1.0.0";

const MEJORAS = [
  {
    icon: BellRing,
    texto: "Novedades al instante: la cola de incidencias disponibles siempre a la mano.",
  },
  {
    icon: Handshake,
    texto: "Toma incidencias y atiende en campo sin necesidad de abrir el navegador.",
  },
  {
    icon: Camera,
    texto: "Adjunta evidencias fotográficas del problema directamente desde tu celular.",
  },
];

/**
 * AppMovilPromo — apartado profesional para el USUARIO TÉCNICO en el inicio:
 * invita a descargar SIR-UPSJB Móvil (v1.0.0, APK Android) con la descarga
 * oficial vía MediaFire. Se muestra solo cuando la sesión tiene rol TÉCNICO.
 */
export function AppMovilPromo() {
  return (
    <section
      aria-labelledby="app-movil-titulo"
      className="mx-auto w-full max-w-6xl px-seguro py-10 sm:py-12"
    >
      <FadeIn>
        <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-primary/10 via-transparent to-emerald-500/10">
          <div className="flex flex-col gap-8 p-6 sm:p-10 md:flex-row md:items-center">
            {/* Mensaje principal */}
            <div className="flex flex-1 flex-col gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950 dark:text-emerald-300">
                  <Star className="size-3.5" aria-hidden />
                  Recomendado
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                  <Sparkles className="size-3.5" aria-hidden />
                  Versión {APP_MOVIL_VERSION}
                </span>
                <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                  APK · Android
                </span>
              </div>

              <div className="flex flex-col gap-2">
                <p className="text-sm font-medium uppercase tracking-widest text-muted-foreground">
                  Exclusivo para el usuario técnico
                </p>
                <h2
                  id="app-movil-titulo"
                  className="text-balance text-2xl font-semibold tracking-tight sm:text-3xl"
                >
                  Descarga{" "}
                  <span className="text-primary">SIR-UPSJB Móvil</span>
                </h2>
                <p className="max-w-xl text-balance text-sm text-muted-foreground sm:text-base">
                  Lleva tu panel de técnico a donde ocurre la incidencia. La app móvil
                  incluye muchas mejoras respecto al navegador y agiliza todo tu trabajo
                  en campo.
                </p>
              </div>

              <ul className="mt-1 flex flex-col gap-2.5">
                {MEJORAS.map((m) => (
                  <li key={m.texto} className="flex items-start gap-2.5 text-sm">
                    <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md bg-primary/10">
                      <m.icon className="size-3.5 text-primary" aria-hidden />
                    </span>
                    <span className="text-muted-foreground">{m.texto}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Tarjeta de descarga */}
            <Card className="w-full shrink-0 border-2 shadow-sm md:w-80">
              <CardContent className="flex flex-col items-center gap-4 p-6 text-center">
                {/* Ícono REAL de la app (iconapp.png, optimizado por next/image) */}
                <Image
                  src="/iconapp.png"
                  alt="Ícono de la app SIR-UPSJB Móvil"
                  width={148}
                  height={148}
                  sizes="64px"
                  className="size-16 rounded-xl shadow-md ring-1 ring-black/10"
                />
                <div className="flex flex-col gap-1">
                  <h3 className="text-lg font-semibold">SIR-UPSJB Móvil</h3>
                  <p className="text-xs text-muted-foreground">
                    Versión {APP_MOVIL_VERSION} · App oficial para técnicos
                  </p>
                </div>
                <Button asChild size="lg" className="w-full">
                  <a href={APP_MOVIL_URL} target="_blank" rel="noopener noreferrer">
                    <Download aria-hidden />
                    Descargar app SIR-UPSJB Móvil
                  </a>
                </Button>
                <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                  <ShieldCheck className="size-3.5 " aria-hidden />
                  Descarga segura vía MediaFire · APK Android
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </FadeIn>
    </section>
  );
}
