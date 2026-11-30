"use client";

import { useState, useEffect } from "react";
import { XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface SolicitudAcceso {
  perfil_id: string;
  correo: string;
  origen: string;
  estado: "pendiente" | "aprobado" | "rechazado";
  verificado_en: string | null;
  referencia: string | null;
  nombres: string;
  apellido_paterno: string;
  correo_login: string;
  creado_en: string;
}

interface Props {
  solicitudes: any[];
  estadoFiltroInicial?: string;
  tipoFiltroInicial?: string;
}

export function SolicitudesAccesoClient({ solicitudes, estadoFiltroInicial, tipoFiltroInicial }: Props) {
  const [solicitudModal, setSolicitudModal] = useState<any>(null);
  const [accionModal, setAccionModal] = useState<"aprobar" | "rechazar" | "revocar" | null>(null);
  const [referencia, setReferencia] = useState("");
  const [procesando, setProcesando] = useState(false);
  const [errorModal, setErrorModal] = useState<string | null>(null);

  // CustomEvent listeners
  useEffect(() => {
    const handler = (e: CustomEvent) => {
      const { accion, solicitud } = e.detail;
      if (accion && solicitud) {
        setSolicitudModal(solicitud);
        setAccionModal(accion);
        setReferencia("");
        setErrorModal(null);
      }
    };
    window.addEventListener("abrir-modal", handler as EventListener);
    return () => window.removeEventListener("abrir-modal", handler as EventListener);
  }, []);

  async function ejecutarAccion() {
    if (!solicitudModal || !accionModal || !referencia.trim()) return;
    setProcesando(true);
    setErrorModal(null);

    const r = await fetch("/api/admin/solicitudes/accion", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        accion: accionModal,
        perfil_id: solicitudModal.perfil_id,
        referencia: referencia.trim(),
      }),
    });

    const data = await r.json();
    setProcesando(false);
    if (!r.ok) {
      setErrorModal(data.error || "Error desconocido");
      return;
    }
    setSolicitudModal(null);
    setAccionModal(null);
    setReferencia("");
    window.location.reload();
  }

  const getModalTitle = () => {
    if (!solicitudModal || !accionModal) return "";
    if (accionModal === "aprobar") return "Aprobar solicitud — " + solicitudModal.nombres + " " + solicitudModal.apellido_paterno;
    if (accionModal === "rechazar") return "Rechazar solicitud — " + solicitudModal.nombres + " " + solicitudModal.apellido_paterno;
    return "Revocar acceso — " + solicitudModal.nombres + " " + solicitudModal.apellido_paterno;
  }

  const getModalDescription = () => {
    if (!solicitudModal) return "";
    return solicitudModal.nombres + " " + solicitudModal.apellido_paterno + " — " + solicitudModal.correo + " — " + (solicitudModal.origen === "registro" ? "Alumno" : "Docente");
  }

  function ModalContent() {
    if (!solicitudModal) return null;

    const tipoTexto = solicitudModal.origen === "registro" ? "Alumno" : "Docente";
    const estadoTexto = solicitudModal.estado === "pendiente" ? "Pendiente" : solicitudModal.estado;

    return (
      <div className="flex flex-col gap-4">
        <div className="grid gap-2 sm:grid-cols-2 text-sm">
          <div>
            <p className="font-medium">{solicitudModal.nombres} {solicitudModal.apellido_paterno}</p>
            <p className="text-muted-foreground">{solicitudModal.correo}</p>
          </div>
          <div>
            <p className="font-medium">{solicitudModal.origen === "registro" ? "Alumno" : "Docente"}</p>
            <p className="text-muted-foreground">{solicitudModal.estado === "pendiente" ? "Pendiente" : solicitudModal.estado}</p>
          </div>
        </div>
        <Alert variant="destructive">
          <AlertTitle>Esta acción es irreversible</AlertTitle>
          <AlertDescription>
            {accionModal === "aprobar"
              ? "Se asignará el rol correspondiente y el usuario podrá acceder al sistema."
              : accionModal === "rechazar"
                ? "La solicitud será rechazada y el usuario no podrá acceder. Deberá solicitar nueva revisión."
                : "Se revocará el acceso del usuario y sus sesiones OTP serán revocadas."}
          </AlertDescription>
        </Alert>
        <Label htmlFor="referencia">Referencia de revisión (obligatoria, 10-1000 caracteres)</Label>
        <Textarea
          id="referencia"
          value={referencia}
          onChange={(e) => setReferencia(e.target.value)}
          placeholder="Describe la comprobación de identidad realizada, documentos revisados, observaciones..."
          rows={4}
          required
        />
        {errorModal && (
          <Alert variant="destructive">
            <AlertDescription>{errorModal}</AlertDescription>
          </Alert>
        )}
        <div className="flex justify-end gap-2 border-t pt-4">
          <Button variant="outline" onClick={() => { setSolicitudModal(null); setAccionModal(null); setReferencia(""); setErrorModal(null); }}>
            Cancelar
          </Button>
          <Button
            onClick={ejecutarAccion}
            disabled={procesando || !referencia.trim()}
            variant={accionModal === "rechazar" || accionModal === "revocar" ? "destructive" : "default"}
          >
            {procesando ? "Procesando…" : accionModal === "aprobar" ? "Aprobar" : accionModal === "rechazar" ? "Rechazar" : "Revocar"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-2 text-sm">
        <span className="font-mono text-muted-foreground">Admin</span>
        <span className="text-muted-foreground">/</span>
        <span className="font-medium">Solicitudes de acceso</span>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg bg-amber-500/10">
              <svg className="size-4 text-amber-600" aria-hidden="true"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" fill="none"/><path d="M12 6v6l4 2" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </span>
            <div>
              <p className="text-2xl font-bold">{solicitudes.filter(s => s.estado === "pendiente").length}</p>
              <p className="text-xs text-muted-foreground">Pendientes</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg bg-green-500/10">
              <svg className="size-4 text-green-600" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </span>
            <div>
              <p className="text-2xl font-bold">{solicitudes.filter(s => s.estado === "aprobado").length}</p>
              <p className="text-xs text-muted-foreground">Aprobadas</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg bg-red-500/10">
              <svg className="size-4 text-red-600" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" stroke="currentColor" strokeWidth="2"/><line x1="6" y1="6" x2="18" y2="18" stroke="currentColor" strokeWidth="2"/></svg>
            </span>
            <div>
              <p className="text-2xl font-bold">{solicitudes.filter(s => s.estado === "rechazado").length}</p>
              <p className="text-xs text-muted-foreground">Rechazadas</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg bg-blue-500/10">
              <svg className="size-4 text-blue-600" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4" stroke="currentColor" strokeWidth="2" fill="none"/></svg>
            </span>
            <div>
              <p className="text-2xl font-bold">{solicitudes.length}</p>
              <p className="text-xs text-muted-foreground">Total</p>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-4 p-4 border-b">
          <div>
            <h3 className="text-base font-semibold">Listado de solicitudes</h3>
            <p className="text-sm text-muted-foreground">Filtra por estado y tipo para encontrar solicitudes específicas.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <input
                type="search"
                placeholder="Buscar por nombre, correo o código..."
                className="pl-10 w-64 rounded-md border border-input bg-background h-9 px-3 text-sm"
              />
            </div>
            <select onChange={(e) => window.location.search = "?estado=" + e.target.value + "&tipo=" + (document.querySelector('[name="tipo"]') as HTMLSelectElement)?.value || "todas"} className="border-input bg-background flex h-9 w-40 appearance-none items-center rounded-md border pl-3 pr-10 text-base shadow-xs transition-[color,border-color,box-shadow] outline-none md:text-sm hover:border-ring/50 hover:bg-accent/30 focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50">
              <option value="todas">Todas</option>
              <option value="pendiente">Pendientes</option>
              <option value="aprobado">Aprobadas</option>
              <option value="rechazado">Rechazadas</option>
            </select>
            <select onChange={(e) => window.location.search = "?estado=" + (document.querySelector('[name="estado"]') as HTMLSelectElement)?.value + "&tipo=" + e.target.value} className="border-input bg-background flex h-9 w-40 appearance-none items-center rounded-md border pl-3 pr-10 text-base shadow-xs transition-[color,border-color,box-shadow] outline-none md:text-sm hover:border-ring/50 hover:bg-accent/30 focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50">
              <option value="todas">Todos</option>
              <option value="ALUMNO">Alumnos</option>
              <option value="DOCENTE">Docentes</option>
            </select>
            <button onClick={() => window.location.reload()} className="inline-flex items-center gap-2 rounded-md border border-input bg-background px-3 py-2 text-sm hover:bg-accent hover:text-accent-foreground">
              <svg className="size-4 mr-2" aria-hidden="true"><path d="M23 4v6h-6"/><path d="M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36M18.84 22.66 14.3 18.16A9 9 0 0 0 9.5 5.5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>
              Actualizar
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full caption-bottom text-sm">
            <thead>
              <tr className="border-b">
                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Usuario</th>
                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Correo</th>
                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Tipo</th>
                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Código / Área</th>
                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Fecha solicitud</th>
                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Estado</th>
                <th className="h-12 px-4 text-right align-middle font-medium text-muted-foreground">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {solicitudes
                .filter((s) => {
                  const estadoFiltro = new URLSearchParams(window.location.search).get("estado") || "todas";
                  const tipoFiltro = new URLSearchParams(window.location.search).get("tipo") || "todas";
                  if (estadoFiltro !== "todas" && s.estado !== estadoFiltro) return false;
                  if (tipoFiltro !== "todas") {
                    const esAlumno = s.origen === "registro";
                    if (tipoFiltro === "ALUMNO" && !esAlumno) return false;
                    if (tipoFiltro === "DOCENTE" && esAlumno) return false;
                  }
                  return true;
                })
                .map((s) => (
                  <tr key={s.perfil_id} className="border-b transition-colors hover:bg-muted/50">
                    <td className="p-4">
                      <div className="font-medium">{s.nombres} {s.apellido_paterno}</div>
                      <div className="text-xs text-muted-foreground">{s.correo_login}</div>
                    </td>
                    <td className="p-4">
                      <div className="text-sm">{s.correo}</div>
                    </td>
                    <td>
                      <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2">
                        {s.origen === "registro" ? "Alumno" : "Docente"}
                      </span>
                    </td>
                    <td className="p-4 text-sm">{s.origen === "registro" ? "—" : "Ver detalle"}</td>
                    <td className="p-4 text-sm text-muted-foreground">{s.creado_en}</td>
                    <td>
                      <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2">
                        {s.estado === "pendiente" ? "Pendiente" : s.estado === "aprobado" ? "Aprobado" : "Rechazado"}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex justify-end gap-1">
                        {s.estado === "pendiente" && (
                          <>
                            <button onClick={() => { const e = new CustomEvent("abrir-modal", { detail: { accion: "aprobar", solicitud: s } }); window.dispatchEvent(e); }} className="inline-flex items-center justify-center rounded-md text-green-600 hover:bg-green-500 hover:text-white" title="Aprobar">
                              <svg className="size-4" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>
                            </button>
                            <button onClick={() => { const e = new CustomEvent("abrir-modal", { detail: { accion: "rechazar", solicitud: {} } }); window.dispatchEvent(e); }} className="inline-flex items-center justify-center rounded-md text-red-600 hover:bg-red-500 hover:text-white" title="Rechazar">
                              <svg className="size-4" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" stroke="currentColor" strokeWidth="2"/><line x1="6" y1="6" x2="18" y2="18" stroke="currentColor" strokeWidth="2"/></svg>
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      {solicitudModal && 
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-w-md w-full bg-card rounded-xl border p-6 shadow-lg">
            <div className="flex items-start justify-between gap-4 mb-4">
              <h2 className="text-lg font-semibold">
                {accionModal === "aprobar" ? "Aprobar solicitud — " + solicitudModal.nombres + " " + solicitudModal.apellido_paterno : accionModal === "rechazar" ? "Rechazar solicitud — " + solicitudModal.nombres + " " + solicitudModal.apellido_paterno : "Revocar acceso — " + solicitudModal.nombres + " " + solicitudModal.apellido_paterno}
              </h2>
              <button
                type="button"
                onClick={() => { setSolicitudModal(null); setAccionModal(null); setReferencia(""); setErrorModal(null); }}
                className="rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <svg className="size-4" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" stroke="currentColor" strokeWidth="2"/><line x1="6" y1="6" x2="18" y2="18" stroke="currentColor" strokeWidth="2"/></svg>
              </button>
            </div>
            <p className="text-sm text-muted-foreground mb-4">{solicitudModal.nombres} {solicitudModal.apellido_paterno} — {solicitudModal.correo} — {solicitudModal.origen === "registro" ? "Alumno" : "Docente"}</p>
            <div className="space-y-4">
              <div className="grid gap-2 sm:grid-cols-2 text-sm">
                <div>
                  <p className="font-medium">{solicitudModal.nombres} {solicitudModal.apellido_paterno}</p>
                  <p className="text-muted-foreground">{solicitudModal.correo}</p>
                </div>
                <div>
                  <p className="font-medium">{solicitudModal.origen === "registro" ? "Alumno" : "Docente"}</p>
                  <p className="text-muted-foreground">{solicitudModal.estado === "pendiente" ? "Pendiente" : solicitudModal.estado}</p>
                </div>
              </div>
              <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4">
                <h4 className="font-medium text-destructive">Esta acción es irreversible</h4>
                <p className="mt-1 text-sm">
                  {accionModal === "aprobar"
                    ? "Se asignará el rol correspondiente y el usuario podrá acceder al sistema."
                    : "La solicitud será rechazada y el usuario no podrá acceder. Deberá solicitar nueva revisión."}
                </p>
              </div>
              <label htmlFor="referencia" className="block text-sm font-medium mb-2">Referencia de revisión (obligatoria, 10-1000 caracteres)</label>
              <textarea
                id="referencia"
                value={referencia}
                onChange={(e) => setReferencia(e.target.value)}
                placeholder="Describe la comprobación de identidad realizada, documentos revisados, observaciones..."
                rows={4}
                required
                className="flex h-32 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              />
              <div className="flex justify-end gap-2 border-t pt-4">
                <button onClick={() => { setSolicitudModal(null); setAccionModal(null); setReferencia(""); setErrorModal(null); }} className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm hover:bg-accent hover:text-accent-foreground">
                  Cancelar
                </button>
                <button onClick={() => { fetch("/api/admin/solicitudes/accion", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ accion: accionModal, perfil_id: solicitudModal.perfil_id, referencia: referencia.trim() }) }).then(r => r.json()).then(data => { if (data.error) { alert(data.error); return; } window.location.reload(); }); }} disabled={!referencia.trim()} className="inline-flex items-center justify-center rounded-md bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground hover:bg-destructive/90">
                  {accionModal === "aprobar" ? "Aprobar" : "Rechazar"}
                </button>
              </div>
            </div>
          </div>
        </div>
      }
    </div>
  );
}