"use client";
import { useActionState } from "react";
import { registrarEstudiante } from "@/lib/auth/acciones-seguridad";
import { correoInstitucional } from "@/lib/auth/institucional";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function FormularioRegistro() {
  const [estado,accion,pendiente]=useActionState(registrarEstudiante,{error:null});
  return <form action={accion} className="flex flex-col gap-4">
    {estado.error && <p role="alert" className="text-sm text-destructive">{estado.error}</p>}
    {[["nombres","Nombres"],["apellido_paterno","Apellido paterno"],["apellido_materno","Apellido materno"]].map(([nombre,label]) =>
      <div key={nombre} className="space-y-2"><Label htmlFor={nombre}>{label}</Label>
        <Input id={nombre} name={nombre} required={nombre!=="apellido_materno"} maxLength={100} disabled={pendiente} /></div>)}
    <div className="space-y-2"><Label htmlFor="correo">Correo institucional</Label>
      <Input id="correo" name="correo" type="email" autoComplete="email" required maxLength={254}
        placeholder="nombre@upsjb.edu.pe" disabled={pendiente}
        onChange={e=>e.currentTarget.setCustomValidity(correoInstitucional(e.currentTarget.value)?"":"Usa tu correo @upsjb.edu.pe.")} /></div>
    <div className="space-y-2"><Label htmlFor="contrasena">Contraseña</Label>
      <Input id="contrasena" name="contrasena" type="password" autoComplete="new-password" minLength={12} maxLength={128} required disabled={pendiente}/>
      <p className="text-xs text-muted-foreground">Mínimo 12 caracteres.</p></div>
    <div className="space-y-2"><Label htmlFor="confirmacion">Confirmar contraseña</Label>
      <Input id="confirmacion" name="confirmacion" type="password" autoComplete="new-password" minLength={12} maxLength={128} required disabled={pendiente}/></div>
    <p className="text-sm text-muted-foreground">Después de verificar tu correo, un administrador comprobará tu condición de estudiante antes de activar el acceso.</p>
    <Button type="submit" disabled={pendiente} aria-busy={pendiente}>{pendiente?"Registrando…":"Crear cuenta de estudiante"}</Button>
    <a href="/login" className="text-center text-sm underline">Volver al inicio de sesión</a>
  </form>;
}
