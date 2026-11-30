// Comprueba firma, conexión y RPC sin iniciar sesión de personas ni enviar correo.
import nextEnv from '@next/env';
import {firmarBackend} from '../lib/auth/firma-servidor.mjs';
import assert from 'node:assert/strict';
nextEnv.loadEnvConfig(process.cwd());
const base=process.env.NEXT_PUBLIC_SUPABASE_URL;
const secreto=process.env.SIR_BACKEND_SECRET ?? '';
const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
assert.equal(new URL(base).hostname,'uwagkptyvwdhpesphcxk.supabase.co','Proyecto distinto al de incidencias');
const body=JSON.stringify({accion:'estado_servicio',datos:{},origen:'diagnostico-local-backend',instante:Date.now()});
const r=await fetch(`${base}/functions/v1/seguridad-institucional`,{
  method:'POST',headers:{'Content-Type':'application/json',apikey:anon,Authorization:`Bearer ${anon}`,'x-sir-firma':firmarBackend(secreto,body)},
  body,signal:AbortSignal.timeout(15000),
});
const respuesta=await r.json();
assert.equal(r.status,200,`Backend no listo: ${respuesta.error ?? r.status}`);
assert.equal(respuesta.proyecto,'uwagkptyvwdhpesphcxk');
assert.equal(respuesta.ok,true);
console.log('Backend OTP del proyecto de incidencias: firma Ed25519, clave nativa y RPC verificados. No se enviaron correos.');
console.log(`Registro público: ${respuesta.registro_habilitado?'habilitado':'pendiente de activación de RLS/MFA'}.`);
