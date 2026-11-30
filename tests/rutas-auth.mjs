// Integración HTTP contra Next.js local. No registra usuarios ni envía correo.
import assert from 'node:assert/strict';
const origen=process.env.TEST_SITE_ORIGIN ?? 'http://127.0.0.1:3000';
for (const [ruta,esperado] of [['/login','¿Eres estudiante nuevo? Crear cuenta'],['/registro','Registro de estudiante']]) {
  const r=await fetch(`${origen}${ruta}`,{signal:AbortSignal.timeout(30000)});
  assert.equal(r.status,200,ruta); const html=await r.text(); assert.ok(html.includes(esperado),ruta);
  if(ruta==='/login') assert.ok(html.includes('Correo electrónico'));
  if(ruta==='/registro') {assert.ok(html.includes('name="confirmacion"')); assert.ok(!html.includes('name="rol"'));}
  console.log(`PASS ${ruta}`);
}
for (const ruta of ['/verificar','/admin/usuarios','/tecnico/dashboard','/mis-incidencias']) {
  const r=await fetch(`${origen}${ruta}`,{redirect:'manual',signal:AbortSignal.timeout(30000)});
  assert.ok([303,307,308].includes(r.status),`${ruta}: ${r.status}`);
  assert.ok(new URL(r.headers.get('location'),origen).pathname==='/login',ruta);
  console.log(`PASS ${ruta} sin sesión -> /login`);
}
