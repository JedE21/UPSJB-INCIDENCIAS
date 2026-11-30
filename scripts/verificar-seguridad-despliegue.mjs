// Diagnóstico sin mutaciones ni credenciales administrativas. No imprime claves.
import nextEnv from '@next/env';
nextEnv.loadEnvConfig(process.cwd());
const base=process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!base || !anon) throw new Error('Falta configuración pública de Supabase');
for (const ruta of ['/rest/v1/rpc/sir_estado_mfa','/functions/v1/seguridad-institucional']) {
  const respuesta=await fetch(`${base}${ruta}`,{method:'POST',
    headers:{'Content-Type':'application/json',apikey:anon,Authorization:`Bearer ${anon}`},body:'{}',signal:AbortSignal.timeout(15000)});
  const datos=await respuesta.json().catch(()=>({}));
  console.log(JSON.stringify({ruta,status:respuesta.status,codigo:datos.code ?? null,
    mensaje:datos.message ?? datos.error ?? null}));
}
