"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  Unlock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  solicitarCodigoOTP,
  verificarCodigoOTP,
  iniciarSesion,
} from "@/lib/auth/actions";
import type { EstadoAccion, EstadoOTP } from "@/lib/auth/types";
import { cn } from "@/lib/utils";

const estadoAccionInicial: EstadoAccion = { error: null };
const estadoOtpInicial: EstadoOTP = { error: null };

const SEGUNDOS_CODIGO = 300;
const SEGUNDOS_REENVIO = 45;

function Segundos({ desde, total }: { desde: number; total: number }) {
  const [ahora, setAhora] = useState<number | null>(null);

  useEffect(() => {
    setAhora(Date.now());
    const timer = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (ahora === null) return <span className="tabular-nums">—</span>;
  const restante = Math.max(0, Math.ceil((desde + total * 1000 - ahora) / 1000));
  const minutos = Math.floor(restante / 60);
  return (
    <span className="tabular-nums">
      {minutos}:{String(restante % 60).padStart(2, "0")}
    </span>
  );
}

export function FormularioLoginOTP({ siguiente }: { siguiente?: string }) {
  const [modo, setModo] = useState<"otp" | "password">("otp");
  const [mostrarContrasena, setMostrarContrasena] = useState(false);

  // Flujo OTP: paso 1 (correo) → paso 2 (código).
  const [paso, setPaso] = useState<"correo" | "codigo">("correo");
  const [correoEnviado, setCorreoEnviado] = useState("");
  const [enviadoEn, setEnviadoEn] = useState<number>(0);
  const [digitos, setDigitos] = useState<string[]>(Array(6).fill(""));
  const [verificado, setVerificado] = useState<string | null>(null);
  const inputs = useRef<Array<HTMLInputElement | null>>([]);

  const [estadoEnvio, accionEnvio, pendienteEnvio] = useActionState(
    solicitarCodigoOTP,
    estadoOtpInicial,
  );
  const [estadoVerif, accionVerif, pendienteVerif] = useActionState(
    verificarCodigoOTP,
    estadoOtpInicial,
  );
  const [estadoPass, accionPass, pendientePass] = useActionState(
    iniciarSesion,
    estadoAccionInicial,
  );

  const pendiente = pendienteEnvio || pendienteVerif || pendientePass;

  // El envío correcto abre el paso del código y arranca los temporizadores.
  useEffect(() => {
    if (estadoEnvio.correo && estadoEnvio.exito && !estadoEnvio.error) {
      setCorreoEnviado(estadoEnvio.correo);
      setPaso("codigo");
      setEnviadoEn(Date.now());
      setDigitos(Array(6).fill(""));
      requestAnimationFrame(() => inputs.current[0]?.focus());
    }
  }, [estadoEnvio]);

  // Verificación correcta: confirmación visual breve y navegación completa
  // (garantiza que el servidor renderice el panel con la nueva sesión).
  useEffect(() => {
    if (!estadoVerif.destino) return;
    setVerificado(estadoVerif.destino);
    const timer = setTimeout(() => window.location.assign(estadoVerif.destino!), 850);
    return () => clearTimeout(timer);
  }, [estadoVerif.destino]);

  function escribir(valor: string, indice: number) {
    const limpio = valor.replace(/\D/g, "");
    if (!limpio) {
      setDigitos((prev) => {
        const copia = [...prev];
        copia[indice] = "";
        return copia;
      });
      return;
    }
    setDigitos((prev) => {
      const copia = [...prev];
      const destino = limpio.slice(0, 6 - indice).split("");
      destino.forEach((d, i) => {
        copia[indice + i] = d;
      });
      return copia;
    });
    const fin = Math.min(5, indice + limpio.length);
    requestAnimationFrame(() => inputs.current[fin]?.focus());
  }

  const codigoCompleto = digitos.every((d) => d !== "");
  const exito = estadoVerif.destino ? "Acceso verificado" : null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
          Acceso institucional
        </p>
        <h2 className="font-[Manrope] text-3xl font-bold tracking-tight">Iniciar sesión</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {modo === "otp"
            ? "Recibe un código de un solo uso en tu correo institucional. Sin contraseñas compartidas."
            : "Ingresa tus credenciales institucionales para continuar."}
        </p>
      </div>

      {exito ? (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col items-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.08] px-5 py-8 text-center"
        >
          <span className="flex size-12 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-500/15 text-emerald-300">
            <CheckCircle2 className="size-6" aria-hidden />
          </span>
          <p className="font-[Manrope] text-lg font-bold">Identidad verificada</p>
          <p className="text-sm text-muted-foreground">Ingresando a tu panel institucional…</p>
          <Loader2 className="size-4 animate-spin text-emerald-300" aria-hidden />
        </div>
      ) : paso === "codigo" ? (
        <div className="flex flex-col gap-5">
          <button
            type="button"
            onClick={() => {
              setPaso("correo");
              setDigitos(Array(6).fill(""));
            }}
            className="inline-flex w-fit items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" aria-hidden />
            Cambiar correo
          </button>

          <div className="flex items-start gap-3 rounded-xl border border-primary/20 bg-primary/[0.06] px-4 py-3">
            <Mail className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            <div className="min-w-0 text-sm">
              <p className="font-medium">Código enviado</p>
              <p className="truncate text-xs text-muted-foreground">{correoEnviado}</p>
            </div>
          </div>

          <form action={accionVerif} className="flex flex-col gap-4">
            {siguiente ? <input type="hidden" name="siguiente" value={siguiente} /> : null}
            <input type="hidden" name="correo" value={correoEnviado} />
            <input type="hidden" name="codigo" value={digitos.join("")} />

            <fieldset disabled={pendienteVerif} className="flex flex-col gap-3">
              <legend className="mb-1 text-sm font-medium">Código de verificación</legend>
              <div className="flex justify-between gap-2">
                {digitos.map((digito, i) => (
                  <input
                    key={i}
                    ref={(el) => {
                      inputs.current[i] = el;
                    }}
                    value={digito}
                    type="text"
                    inputMode="numeric"
                    autoComplete={i === 0 ? "one-time-code" : "off"}
                    aria-label={`Dígito ${i + 1} de 6`}
                    maxLength={6}
                    disabled={pendienteVerif}
                    onChange={(e) => escribir(e.target.value, i)}
                    onFocus={(e) => e.currentTarget.select()}
                    onPaste={(e) => {
                      e.preventDefault();
                      escribir(e.clipboardData.getData("text"), i);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Backspace" && !digito && i > 0) {
                        e.preventDefault();
                        inputs.current[i - 1]?.focus();
                        setDigitos((prev) => {
                          const copia = [...prev];
                          copia[i - 1] = "";
                          return copia;
                        });
                      }
                      if (e.key === "ArrowLeft" && i > 0) inputs.current[i - 1]?.focus();
                      if (e.key === "ArrowRight" && i < 5) inputs.current[i + 1]?.focus();
                    }}
                    className={cn(
                      "h-14 w-full min-w-0 rounded-xl border border-input bg-background/60 text-center font-[IBM_Plex_Mono] text-xl font-semibold",
                      "transition-colors focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/25 focus-visible:outline-none",
                      digito && "border-primary/40 bg-primary/[0.06]",
                    )}
                  />
                ))}
              </div>
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <ShieldCheck className="size-3.5 shrink-0 text-primary" aria-hidden />
                Vence en <Segundos desde={enviadoEn} total={SEGUNDOS_CODIGO} />
              </p>
            </fieldset>

            {estadoVerif.error ? (
              <p
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
                {estadoVerif.error}
              </p>
            ) : null}

            <Button type="submit" size="lg" disabled={pendienteVerif || !codigoCompleto}>
              {pendienteVerif ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                  Verificando código…
                </>
              ) : (
                <>
                  <Unlock className="size-4" aria-hidden />
                  Verificar e ingresar
                </>
              )}
            </Button>
          </form>

          <form action={accionEnvio} className="flex flex-col gap-3 border-t border-border/70 pt-4">
            <input type="hidden" name="correo" value={correoEnviado} />
            <Button
              type="submit"
              variant="outline"
              disabled={pendiente}
              className="w-full justify-center"
            >
              {pendienteEnvio ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                  Reenviando…
                </>
              ) : (
                <>
                  <RefreshCw className="size-4" aria-hidden />
                  Reenviar código
                </>
              )}
            </Button>
            <p className="text-center text-[11px] text-muted-foreground">
              Puedes reenviar después de {SEGUNDOS_REENVIO} s. Cada código nuevo invalida el
              anterior.
            </p>
          </form>
        </div>
      ) : (
        <>
          {/* Selector de método de acceso (contraseña solo para cuentas previas). */}
          <div
            role="group"
            aria-label="Método de acceso"
            className="grid grid-cols-2 gap-1 rounded-lg border border-border/80 bg-muted/50 p-1"
          >
            {(
              [
                { id: "otp", label: "Código por correo", icon: KeyRound },
                { id: "password", label: "Contraseña", icon: Lock },
              ] as const
            ).map((opcion) => {
              const activo = modo === opcion.id;
              return (
                <button
                  key={opcion.id}
                  type="button"
                  onClick={() => setModo(opcion.id)}
                  disabled={pendiente}
                  aria-pressed={activo}
                  className={cn(
                    "inline-flex h-9 items-center justify-center gap-1.5 rounded-md text-[12px] font-medium transition-colors disabled:opacity-60",
                    activo
                      ? "bg-card text-foreground shadow-[0_1px_0_0_rgb(255_255_255/6%)_inset] ring-1 ring-inset ring-border"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <opcion.icon className="size-3.5" aria-hidden />
                  {opcion.label}
                </button>
              );
            })}
          </div>

          {modo === "otp" ? (
            <form action={accionEnvio} className="flex flex-col gap-5">
              {siguiente ? <input type="hidden" name="siguiente" value={siguiente} /> : null}

              {estadoEnvio.error ? (
                <p
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
                  {estadoEnvio.error}
                </p>
              ) : null}

              <div className="flex flex-col gap-2">
                <Label htmlFor="correo">Correo institucional</Label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden
                  />
                  <Input
                    id="correo"
                    name="correo"
                    type="email"
                    autoComplete="email"
                    placeholder="nombre@upsjb.edu.pe"
                    required
                    disabled={pendiente}
                    defaultValue={correoEnviado}
                    className="pl-10"
                  />
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Solo correos @upsjb.edu.pe con una cuenta habilitada.
                </p>
              </div>

              <Button type="submit" size="lg" disabled={pendiente} className="w-full">
                {pendienteEnvio ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                    Enviando código…
                  </>
                ) : (
                  <>
                    <KeyRound className="size-4" aria-hidden />
                    Enviar código de acceso
                  </>
                )}
              </Button>
            </form>
          ) : (
            <form action={accionPass} className="flex flex-col gap-5">
              {siguiente ? <input type="hidden" name="siguiente" value={siguiente} /> : null}

              {estadoPass.error ? (
                <p
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
                  {estadoPass.error}
                </p>
              ) : null}

              <div className="flex flex-col gap-2">
                <Label htmlFor="correo-pass">Correo electrónico</Label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden
                  />
                  <Input
                    id="correo-pass"
                    name="correo"
                    type="email"
                    autoComplete="email"
                    placeholder="tu@correo.com"
                    required
                    disabled={pendientePass}
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="contrasena">Contraseña</Label>
                  <a
                    href="/recuperar"
                    className="text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
                  >
                    ¿La olvidaste?
                  </a>
                </div>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden
                  />
                  <Input
                    id="contrasena"
                    name="contrasena"
                    type={mostrarContrasena ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Tu contraseña"
                    required
                    disabled={pendientePass}
                    className="pl-10 pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setMostrarContrasena((v) => !v)}
                    disabled={pendientePass}
                    aria-label={mostrarContrasena ? "Ocultar contraseña" : "Mostrar contraseña"}
                    aria-pressed={mostrarContrasena}
                    className="absolute right-1.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:outline-none"
                  >
                    {mostrarContrasena ? (
                      <EyeOff className="size-4" aria-hidden />
                    ) : (
                      <Eye className="size-4" aria-hidden />
                    )}
                  </button>
                </div>
              </div>

              <Button type="submit" size="lg" disabled={pendientePass} className="w-full">
                {pendientePass ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                    Verificando…
                  </>
                ) : (
                  <>
                    <Unlock className="size-4" aria-hidden />
                    Iniciar sesión
                  </>
                )}
              </Button>
            </form>
          )}
        </>
      )}

      {!exito ? (
        <div className="border-t border-border/70 pt-4 text-center">
          <a
            href="/registro"
            className="text-sm font-medium text-primary underline-offset-4 transition-colors hover:underline"
          >
            ¿Eres estudiante o docente nuevo? Solicitar acceso
          </a>
        </div>
      ) : null}
    </div>
  );
}
