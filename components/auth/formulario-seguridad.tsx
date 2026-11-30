"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { enviarCodigo, verificarCodigo, solicitarVinculacion } from "@/lib/auth/acciones-seguridad";
import { correoInstitucional, type EstadoMfa } from "@/lib/auth/institucional";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function FormularioVinculacion() {
  const [estado,accion,pendiente]=useActionState(solicitarVinculacion,{error:null});
  return <form action={accion} className="flex flex-col gap-4">
    <Label htmlFor="institucional">Correo institucional</Label>
    <Input id="institucional" name="correo" type="email" required maxLength={254} placeholder="nombre@upsjb.edu.pe" disabled={pendiente}
      onChange={e=>e.currentTarget.setCustomValidity(correoInstitucional(e.currentTarget.value)?"":"Usa tu correo @upsjb.edu.pe.")}/>
    <p className="text-sm text-muted-foreground">El correo quedará fijado a esta solicitud y requerirá verificación del buzón y aprobación administrativa de tu identidad.</p>
    {estado.error && <p role="alert" className="text-sm text-destructive">{estado.error}</p>}
    <Button type="submit" disabled={pendiente} aria-busy={pendiente}>{pendiente?"Guardando…":"Solicitar vinculación"}</Button>
  </form>;
}

export function FormularioOtp({estado}:{estado:EstadoMfa}) {
  const [resultado,verificar,verificando]=useActionState(verificarCodigo,{error:null});
  const [envio,enviar,enviando]=useActionState(enviarCodigo,{error:null});
  const [digitos,setDigitos]=useState<string[]>(Array(6).fill(""));
  const [ahora,setAhora]=useState<number|null>(null);
  const inputs=useRef<Array<HTMLInputElement|null>>([]);
  useEffect(()=>{ setAhora(Date.now()); const t=setInterval(()=>setAhora(Date.now()),1000); return ()=>clearInterval(t); },[]);
  const espera=ahora && estado.reenviar_en?Math.max(0,Math.ceil((Date.parse(estado.reenviar_en)-ahora)/1000)):0;
  const restante=ahora && estado.expira?Math.max(0,Math.ceil((Date.parse(estado.expira)-ahora)/1000)):0;
  function colocar(texto:string,inicio:number) {
    const lista=texto.replace(/\D/g,"").slice(0,6-inicio).split("");
    setDigitos(anterior=>{ const copia=[...anterior]; lista.forEach((d,i)=>copia[inicio+i]=d); if (!lista.length) copia[inicio]=""; return copia; });
    if (lista.length) inputs.current[Math.min(5,inicio+lista.length)]?.focus();
  }
  return <div className="flex flex-col gap-4">
    <p className="text-sm text-muted-foreground">Destino: <strong>{estado.correo}</strong></p>
    {estado.proposito==="buzon" && <p className="text-sm">Primero verificaremos el buzón. La identidad deberá ser aprobada por un administrador; después completarás un código nuevo para acceder.</p>}
    <form action={verificar} className="flex flex-col gap-4">
      <input type="hidden" name="codigo" value={digitos.join("")}/>
      <fieldset disabled={verificando || enviando} className="flex justify-between gap-2">
        <legend className="mb-2 text-sm">Código de seis dígitos</legend>
        {digitos.map((d,i)=><Input key={i} ref={el=>{inputs.current[i]=el;}} value={d} type="text" inputMode="numeric"
          autoComplete={i===0?"one-time-code":"off"} aria-label={`Dígito ${i+1}`} className="h-12 min-w-0 px-0 text-center text-xl"
          onFocus={e=>e.currentTarget.select()}
          onChange={e=>colocar(e.target.value,i)} onPaste={e=>{e.preventDefault();colocar(e.clipboardData.getData("text"),i);}}
          onKeyDown={e=>{if(e.key==="Backspace" && !d && i>0) inputs.current[i-1]?.focus();}}/>) }
      </fieldset>
      {estado.expira && <p role="timer" className="text-sm text-muted-foreground">{ahora===null?"Consultando tiempo restante…":restante>0?`Vence en ${Math.floor(restante/60)}:${String(restante%60).padStart(2,"0")}`:"El código venció. Solicita uno nuevo."}</p>}
      {resultado.error && <p role="alert" className="text-sm text-destructive">{resultado.error}</p>}
      <Button type="submit" disabled={verificando || enviando || digitos.some(d=>!d)} aria-busy={verificando}>{verificando?"Verificando…":"Verificar código"}</Button>
    </form>
    <form action={enviar} className="flex flex-col gap-3">
      {envio.error && <p role="alert" className="text-sm text-destructive">{envio.error}</p>}
      {envio.exito && <p role="status" className="text-sm">{envio.exito}</p>}
      <Button type="submit" variant="outline" disabled={enviando || verificando || espera>0 || ahora===null} aria-busy={enviando}>
        {enviando?"Enviando…":espera>0?`Reenviar código en ${espera}s`:estado.expira?"Reenviar código":"Enviar código"}
      </Button>
    </form>
  </div>;
}
