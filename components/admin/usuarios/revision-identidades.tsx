"use client";
import { useActionState } from "react";
import { revisarIdentidad } from "@/lib/auth/acciones-seguridad";
import type { IdentidadRevision } from "@/lib/auth/seguridad-backend";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function Revision({identidad:i}:{identidad:IdentidadRevision}) {
  const [estado,accion,pendiente]=useActionState(revisarIdentidad,{error:null});
  return <form action={accion} className="space-y-3 rounded-lg border p-4">
    <input type="hidden" name="perfil_id" value={i.perfil_id}/>
    <p className="font-medium">{i.nombres} {i.apellido_paterno}</p>
    <p className="break-all text-sm">Ingreso: {i.correo_login}<br/>Institucional: {i.correo}</p>
    <p className="text-sm text-muted-foreground">{i.origen} · {i.estado} · Buzón {i.verificado_en?"verificado":"sin verificar"}</p>
    {i.referencia && <p className="text-sm">Revisión anterior: {i.referencia}</p>}
    <Label htmlFor={`ref-${i.perfil_id}`}>Referencia de comprobación de identidad</Label>
    <Input id={`ref-${i.perfil_id}`} name="referencia" minLength={10} maxLength={1000} required disabled={pendiente}
      placeholder="Expediente, padrón o validación presencial comprobada"/>
    <p className="text-xs text-muted-foreground">Comprueba la identidad y, para estudiantes, su condición institucional mediante una fuente autorizada. No apruebes solo por poseer el correo.</p>
    <div className="flex flex-wrap gap-2">
      <Button name="decision" value="aprobar" type="submit" disabled={pendiente || !i.verificado_en}>Aprobar identidad</Button>
      <Button name="decision" value="rechazar" type="submit" variant="outline" disabled={pendiente}>Rechazar</Button>
      <Button name="decision" value="revocar" type="submit" variant="outline" disabled={pendiente}>Revocar vinculación</Button>
    </div>
    {estado.error && <p role="alert" className="text-sm text-destructive">{estado.error}</p>}
    {estado.exito && <p role="status" className="text-sm">{estado.exito}</p>}
  </form>;
}
export function RevisionIdentidades({identidades}:{identidades:IdentidadRevision[]}) {
  return <div className="grid gap-4 lg:grid-cols-2">{identidades.map(i=><Revision key={i.perfil_id} identidad={i}/>)}
    {!identidades.length && <p className="text-sm text-muted-foreground">No hay solicitudes institucionales.</p>}</div>;
}
