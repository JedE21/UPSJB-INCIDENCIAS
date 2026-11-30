import { crearManejadorSeguridad } from "../seguridad-institucional/handler.ts";
import { manejarCrearUsuario } from "../crear-usuario/handler.ts";
import { firmarBackend,clavePublicaBackend } from "../../../lib/auth/firma-servidor.mjs";

// Pruebas sobre el handler real, simulando solamente servicios externos.
const secreto="test-backend-secret-more-than-32-characters";
const manejarSeguridad=crearManejadorSeguridad(clavePublicaBackend(secreto));
Deno.env.set("RESEND_API_KEY","re_test");
Deno.env.set("OTP_REMITENTE","SIR <security@example.test>");
Deno.env.set("SUPABASE_URL","https://supabase.example.test");
Deno.env.set("SUPABASE_SERVICE_ROLE_KEY","test-service-key-at-least-32-characters");
Deno.env.set("SUPABASE_ANON_KEY","test-public-key");
const uid="11111111-1111-4111-8111-111111111111", sid="22222222-2222-4222-8222-222222222222";
const jwt=`eyJhbGciOiJIUzI1NiJ9.${btoa(JSON.stringify({sub:uid,session_id:sid}))}.testsignature`;
function assert(valor:unknown,mensaje="Aserción fallida"):asserts valor { if (!valor) throw new Error(mensaje); }
async function peticion(accion:string,datos:Record<string,unknown>={},transporte?:Record<string,string>) {
  const body=JSON.stringify({accion,datos,origen:"origen-controlado",instante:Date.now(),transporte});
  return new Request("https://edge.example.test",{method:"POST",headers:{Authorization:`Bearer ${jwt}`,"x-sir-firma":firmarBackend(secreto,body)},body});
}
const originalFetch=globalThis.fetch;
function mock(servicio:(url:string,body:Record<string,unknown>)=>unknown) {
  globalThis.fetch=(async (input:RequestInfo|URL,init?:RequestInit)=>{
    const url=typeof input==='string'?input:input instanceof URL?input.href:input.url;
    const body=typeof init?.body==='string'?JSON.parse(init.body):{};
    const resultado=servicio(url,body);
    return new Response(JSON.stringify(resultado),{status:200,headers:{"Content-Type":"application/json"}});
  }) as typeof fetch;
}

Deno.test("el gateway rechaza peticiones sin firma de backend",async()=>{
  const r=await manejarSeguridad(new Request("https://edge.example.test",{method:"POST",body:'{}'}));
  assert(r.status===403);
});
Deno.test("modificar el cuerpo firmado invalida la petición antes de acceder a la BD",async()=>{
  const original=await peticion('listar');
  const modificado=(await original.text()).replace('listar','aprobar');
  const r=await manejarSeguridad(new Request(original.url,{method:'POST',headers:original.headers,body:modificado}));
  assert(r.status===403);
});
Deno.test("diagnóstico firmado consulta el backend sin iniciar sesión ni enviar correo",async()=>{
  mock((url)=>{if(url.includes('sir_limitar'))return true;if(url.includes('sir_registro_habilitado'))return false;throw new Error('Llamada inesperada');});
  try{
    const r=await manejarSeguridad(await peticion('estado_servicio'));
    assert(r.status===200);assert((await r.json()).ok===true);
  }finally{globalThis.fetch=originalFetch;}
});
Deno.test("registro rechaza Gmail y nunca toma el rol enviado por el cliente",async()=>{
  let creado:Record<string,unknown>|undefined;
  mock((url,body)=>{
    if(url.includes('sir_limitar')) return true;
    if(url.includes('sir_registro_habilitado')) return true;
    if(url.includes('/auth/v1/admin/users')) { creado=body; return {id:uid,email:body.email}; }
    throw new Error(`Llamada inesperada: ${url}`);
  });
  try {
    const base={contrasena:'una-clave-larga-para-test',nombres:'Jose',apellido_paterno:'Prueba',apellido_materno:'',rol:'TECNICO'};
    assert((await manejarSeguridad(await peticion('registrar',{...base,correo:'a@gmail.com'}))).status===400);
    assert((await manejarSeguridad(await peticion('registrar',{...base,correo:'jose@upsjb.edu.pe'}))).status===200);
    assert(creado);
    assert((creado.app_metadata as Record<string,unknown>).sir_origen==='registro');
    assert(!JSON.stringify(creado).includes('TECNICO'));
  } finally { globalThis.fetch=originalFetch; }
});
Deno.test("registro se mantiene cerrado hasta activar la protección de datos",async()=>{
  mock((url)=>{if(url.includes('sir_limitar'))return true;if(url.includes('sir_registro_habilitado'))return false;throw new Error('No debe crear usuarios');});
  try{
    const r=await manejarSeguridad(await peticion('registrar',{correo:'nuevo@upsjb.edu.pe',contrasena:'una-clave-larga-de-prueba',nombres:'Nuevo',apellido_paterno:'Prueba',apellido_materno:''}));
    assert(r.status===503);
  }finally{globalThis.fetch=originalFetch;}
});
Deno.test("OTP usa destino fijo de la BD; no filtra código o hash al navegador",async()=>{
  let email:Record<string,unknown>|undefined;
  let desafio:Record<string,unknown>|undefined;
  mock((url,body)=>{
    if(url.endsWith('/auth/v1/user')) return {id:uid,email:'existente@gmail.com'};
    if(url.includes('sir_limitar')) return true;
    if(url.includes('sir_seguridad_operar')) {
      if(body.p_accion==='preparar') { desafio=body.p_datos as Record<string,unknown>; return {ok:true,correo:'fijo@upsjb.edu.pe',proposito:'acceso'}; }
      return {ok:true};
    }
    if(url==='https://api.resend.com/emails') { email=body; return {id:'mail-test'}; }
    throw new Error(`Llamada inesperada: ${url}`);
  });
  try {
    const r=await manejarSeguridad(await peticion('enviar',{correo:'atacante@gmail.com'}));
    assert(r.status===200); assert(email); assert(desafio);
    assert(JSON.stringify(email.to)==='["fijo@upsjb.edu.pe"]');
    assert(typeof desafio.hash==='string' && /^[a-f0-9]{64}$/.test(desafio.hash));
    const codigo=String(email.text).match(/\n(\d{6})\n/)?.[1]; assert(codigo);
    const respuesta=await r.text(); assert(!respuesta.includes(codigo)); assert(!respuesta.includes(desafio.hash));
  } finally { globalThis.fetch=originalFetch; }
});
Deno.test("no envía OTP a correos externos aunque la BD devuelva un destinatario inválido",async()=>{
  let envio=false;
  mock((url,body)=>{
    if(url.endsWith('/auth/v1/user')) return {id:uid,email:'existente@gmail.com'};
    if(url.includes('sir_limitar')) return true;
    if(url.includes('sir_seguridad_operar')) return body.p_accion==='preparar'?{ok:true,correo:'externo@gmail.com'}:{ok:true};
    if(url==='https://api.resend.com/emails') {envio=true;return {id:'test'};}
    throw new Error('Llamada inesperada');
  });
  try { assert((await manejarSeguridad(await peticion('enviar'))).status===400); assert(!envio); }
  finally {globalThis.fetch=originalFetch;}
});
Deno.test("usa el transporte privado de Vercel sin requerir credenciales de correo en Edge",async()=>{
  Deno.env.delete('RESEND_API_KEY');Deno.env.delete('OTP_REMITENTE');
  let enviado=false;
  mock((url,body)=>{
    if(url.endsWith('/auth/v1/user'))return {id:uid,email:'cuenta@gmail.com'};
    if(url.includes('sir_limitar'))return true;
    if(url.includes('sir_seguridad_operar'))return body.p_accion==='preparar'?{ok:true,correo:'fijo@upsjb.edu.pe'}:{ok:true};
    if(url==='https://api.resend.com/emails'){assert(body.from==='SIR <vercel@example.test>');enviado=true;return {id:'mail'};}
    throw new Error('Llamada inesperada');
  });
  try{
    const r=await manejarSeguridad(await peticion('enviar',{}, {apiKey:'re_vercel_test',remitente:'SIR <vercel@example.test>'}));
    assert(r.status===200);assert(enviado);assert(!(await r.text()).includes('re_vercel_test'));
  }finally{globalThis.fetch=originalFetch;Deno.env.set('RESEND_API_KEY','re_test');Deno.env.set('OTP_REMITENTE','SIR <security@example.test>');}
});
Deno.test("crear técnicos rechaza primer factor y estudiantes; permite administrador con MFA y permiso",async()=>{
  let mfa=false,permiso=false,creaciones=0;
  mock((url,body)=>{
    if(url.endsWith('/auth/v1/user')) return {id:uid,email:'admin@gmail.com'};
    if(url.includes('/rpc/sir_mfa_completo')) return mfa;
    if(url.includes('/rpc/tiene_permiso')) return permiso;
    if(url.includes('/rest/v1/usuarios_roles')) return [{rol_id:'admin-role'}];
    if(url.includes('/rest/v1/roles')) return url.includes('nombre=')?{id:'tech-role',activo:true}:[{id:'admin-role',nombre:'ADMINISTRADOR',activo:true}];
    if(url.includes('/auth/v1/admin/users')) {
      if(body.email) {creaciones++;assert((body.app_metadata as Record<string,unknown>).sir_alta==='autorizada');return {id:'new-tech-id',email:body.email};}
      return {users:[],aud:'authenticated'};
    }
    if(url.includes('/rest/v1/perfiles')) return {};
    if(url.includes('/rpc/sincronizar_roles_auth')) return ['TECNICO'];
    throw new Error('Llamada inesperada');
  });
  const solicitud=()=>new Request('https://edge.example.test',{method:'POST',headers:{Authorization:`Bearer ${jwt}`,'Content-Type':'application/json'},
    body:JSON.stringify({correo:'tecnico@upsjb.edu.pe',contrasena:'una-clave-larga-test',nombres:'Tecnico',apellidoPaterno:'Prueba',rol:'TECNICO'})});
  try {
    assert((await manejarCrearUsuario(solicitud())).status===403);assert(creaciones===0);
    mfa=true; assert((await manejarCrearUsuario(solicitud())).status===403);assert(creaciones===0);
    permiso=true; const r=await manejarCrearUsuario(solicitud());
    assert(r.status===201,await r.clone().text());assert(Number(creaciones)===1);
  } finally {globalThis.fetch=originalFetch;}
});
