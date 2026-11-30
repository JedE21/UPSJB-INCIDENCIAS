"use client";

import { useActionState, useState } from "react";
import { AlertCircle, Loader2, Mail, ShieldCheck } from "lucide-react";
import { Fragment } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { LogoUpsjb } from "@/components/layout/logo-upsjb";
import { siteConfig } from "@/lib/site";
import { registrarUsuario } from "@/lib/auth/actions";
import type { EstadoAccion } from "@/lib/auth/types";
import { correoInstitucional } from "@/lib/auth/institucional";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";

type TipoRegistro = "ALUMNO" | "DOCENTE";

interface Props {
  tipo: TipoRegistro;
}

const estadoInicial: EstadoAccion = { error: null };

export function FormularioRegistroTipo({ tipo }: Props) {
  const [estado, accion, pendiente] = useActionState(registrarUsuario, estadoInicial);
  const [tipoSeleccionado, setTipoSeleccionado] = useState<TipoRegistro>(tipo);

  const esAlumno = tipoSeleccionado === "ALUMNO";

  return (
    <Card className="relative w-full max-w-2xl overflow-hidden border-border/70 bg-card/85 shadow-2xl shadow-black/50 backdrop-blur-md">
      {/* Acento institucional superior (rojo UPSJB) */}
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary/40 via-primary to-primary/40"
      />

      <CardHeader className="items-center gap-3 text-center">
        <LogoUpsjb className="h-12" />
        <div className="flex flex-col items-center gap-2">
          <div className="flex w-full items-center gap-3" aria-hidden>
            <span className="h-px flex-1 bg-border" />
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
              {siteConfig.name} · {siteConfig.title}
            </span>
            <span className="h-px flex-1 bg-border" />
          </div>

          {/* Selector de tipo de registro */}
          <div className="flex items-center gap-2">
            <select
              value={tipoSeleccionado}
              onChange={(e) => setTipoSeleccionado(e.target.value as "ALUMNO" | "DOCENTE")}
              disabled={pendiente}
              className="w-auto min-w-[180px] border-input bg-background flex h-9 appearance-none items-center rounded-md border pl-3 pr-10 text-base shadow-xs transition-[color,border-color,box-shadow] outline-none md:text-sm hover:border-ring/50 hover:bg-accent/30 focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="ALUMNO">Alumno</option>
              <option value="DOCENTE">Docente</option>
            </select>
          </div>

          <CardTitle className="text-xl">Solicitar acceso</CardTitle>
          <CardDescription className="text-balance">
            Completa el formulario con tu correo institucional @upsjb.edu.pe y tus datos.
            Un administrador revisará tu solicitud y te notificará cuando sea aprobada.
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent>
        <form action={accion} className="flex flex-col gap-4">
          <input type="hidden" name="tipo" value={tipoSeleccionado} />

          {estado.error ? (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
              {estado.error}
            </p>
          ) : null}

          {/* Correo institucional */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="correo">Correo institucional</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" aria-hidden />
              <Input
                id="correo"
                name="correo"
                type="email"
                autoComplete="email"
                placeholder="nombre@upsjb.edu.pe"
                required
                disabled={pendiente}
                className="pl-10"
                onChange={(e) => {
                  e.currentTarget.setCustomValidity(
                    e.currentTarget.value.trim().toLowerCase().endsWith("@upsjb.edu.pe") ? "" : "Usa tu correo @upsjb.edu.pe."
                  );
                }}
              />
            </div>
          </div>

          {/* Campos específicos por tipo */}
          {esAlumno ? (
            <Fragment>
              {/* Nombres y apellidos */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="nombres">Nombres</Label>
                  <Input
                    id="nombres"
                    name="nombres"
                    required
                    disabled={pendiente}
                    maxLength={100}
                    placeholder="Juan Carlos"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="apellido_paterno">Apellido paterno</Label>
                  <Input
                    id="apellido_paterno"
                    name="apellido_paterno"
                    required
                    disabled={pendiente}
                    maxLength={100}
                    placeholder="Pérez"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="apellido_materno">Apellido materno</Label>
                  <Input
                    id="apellido_materno"
                    name="apellido_materno"
                    required
                    disabled={pendiente}
                    maxLength={100}
                    placeholder="García"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="codigo_universitario">Código universitario</Label>
                  <Input
                    id="codigo_universitario"
                    name="codigo_universitario"
                    required
                    disabled={pendiente}
                    maxLength={20}
                    placeholder="2024001234"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="documento">Documento de identidad (DNI)</Label>
                  <Input
                    id="documento"
                    name="documento"
                    required
                    disabled={pendiente}
                    maxLength={20}
                    placeholder="12345678"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="carrera">Carrera profesional</Label>
                  <Input
                    id="carrera"
                    name="carrera"
                    required
                    disabled={pendiente}
                    maxLength={100}
                    placeholder="Ingeniería de Sistemas"
                  />
                </div>
              </div>

              {/* Sede y teléfono */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="sede">Sede</Label>
                  <select
                    name="sede"
                    required
                    disabled={pendiente}
                    className="border-input bg-background flex h-9 w-full appearance-none items-center rounded-md border pl-3 pr-10 text-base shadow-xs transition-[color,border-color,box-shadow] outline-none md:text-sm hover:border-ring/50 hover:bg-accent/30 focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value="">Selecciona tu sede</option>
                    <option value="ICA">Ica</option>
                    <option value="CHINCHA">Chincha</option>
                    <option value="CHORRILLOS">Chorrillos</option>
                    <option value="SAN_BORJA">San Borja</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="telefono">Teléfono de contacto</Label>
                  <Input
                    id="telefono"
                    name="telefono"
                    type="tel"
                    required
                    disabled={pendiente}
                    maxLength={20}
                    placeholder="987654321"
                  />
                </div>
              </div>
            </Fragment>
          ) : (
            <Fragment>
              {/* Nombres y apellidos */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="nombres">Nombres</Label>
                  <Input
                    id="nombres"
                    name="nombres"
                    required
                    disabled={pendiente}
                    maxLength={100}
                    placeholder="María Elena"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="apellido_paterno">Apellido paterno</Label>
                  <Input
                    id="apellido_paterno"
                    name="apellido_paterno"
                    required
                    disabled={pendiente}
                    maxLength={100}
                    placeholder="Rodríguez"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="apellido_materno">Apellido materno</Label>
                  <Input
                    id="apellido_materno"
                    name="apellido_materno"
                    required
                    disabled={pendiente}
                    maxLength={100}
                    placeholder="López"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="codigo_docente">Código de docente (opcional)</Label>
                  <Input
                    id="codigo_docente"
                    name="codigo_docente"
                    disabled={pendiente}
                    maxLength={20}
                    placeholder="DOC-2024-001"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="documento">Documento de identidad (DNI)</Label>
                  <Input
                    id="documento"
                    name="documento"
                    required
                    disabled={pendiente}
                    maxLength={20}
                    placeholder="87654321"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="facultad">Facultad o escuela académica</Label>
                  <Input
                    id="facultad"
                    name="facultad"
                    required
                    disabled={pendiente}
                    maxLength={100}
                    placeholder="Facultad de Ingeniería"
                  />
                </div>
              </div>

              {/* Área académica, sede y teléfono */}
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="area_academica">Área académica</Label>
                  <Input
                    id="area_academica"
                    name="area_academica"
                    required
                    disabled={pendiente}
                    maxLength={100}
                    placeholder="Ingeniería de Software"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sede">Sede</Label>
                  <select
                    name="sede"
                    required
                    disabled={pendiente}
                    className="border-input bg-background flex h-9 w-full appearance-none items-center rounded-md border pl-3 pr-10 text-base shadow-xs transition-[color,border-color,box-shadow] outline-none md:text-sm hover:border-ring/50 hover:bg-accent/30 focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value="">Selecciona tu sede</option>
                    <option value="ICA">Ica</option>
                    <option value="CHINCHA">Chincha</option>
                    <option value="CHORRILLOS">Chorrillos</option>
                    <option value="SAN_BORJA">San Borja</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="telefono">Teléfono de contacto</Label>
                  <Input
                    id="telefono"
                    name="telefono"
                    type="tel"
                    required
                    disabled={pendiente}
                    maxLength={20}
                    placeholder="987654321"
                  />
                </div>
              </div>
            </Fragment>
          )}

          <p className="text-sm text-muted-foreground">
            Después de enviar, recibirás un código OTP en tu correo institucional.
            Un administrador revisará tu solicitud y te notificará cuando sea aprobada.
          </p>

          <Button type="submit" disabled={pendiente} className="gap-2">
            {pendiente ? (
              <Fragment>
                <Loader2 className="size-4 animate-spin" aria-hidden />
                Enviando solicitud…
              </Fragment>
            ) : (
              <Fragment>
                <ShieldCheck className="size-4" aria-hidden />
                Enviar solicitud de acceso
              </Fragment>
            )}
          </Button>

          <a href="/login" className="text-center text-sm underline-offset-4 hover:underline">
            Volver al inicio de sesión
          </a>
        </form>
      </CardContent>

      <CardFooter className="justify-center border-t pt-4">
        <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
          {siteConfig.institution} — {siteConfig.branch}
        </p>
      </CardFooter>
    </Card>
  );
}