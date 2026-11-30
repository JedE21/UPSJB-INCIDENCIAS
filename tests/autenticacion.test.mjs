import { test,after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { normalizarInstitucional,generarOtp,hmac,verificarFirma } from "../supabase/functions/_shared/otp.mjs";
import { postgresProyecto } from "./soporte-postgres.mjs";
import { firmarBackend,clavePublicaBackend } from '../lib/auth/firma-servidor.mjs';
import { verificarFirmaPublica } from '../supabase/functions/_shared/firma.mjs';

test('dominio exacto compartido por UI y backend',()=>{
  assert.equal(normalizarInstitucional(' Jose.Echegaray@UPSJB.EDU.PE '),'jose.echegaray@upsjb.edu.pe');
  for(const correo of ['a@gmail.com','a@hotmail.com','a@outlook.com','a@yahoo.com','a@evilupsjb.edu.pe','a@upsjb.edu.pe.evil.com',
    'a@sub.upsjb.edu.pe','a@@upsjb.edu.pe','a@upsjb.edu.pe\nBcc:x@evil.com','.a@upsjb.edu.pe','a..b@upsjb.edu.pe','a.@upsjb.edu.pe']) {
    assert.equal(normalizarInstitucional(correo),null,correo);
  }
});
test('OTP seguro y HMAC ligado al desafío/sesión',async()=>{
  for(let i=0;i<1000;i++) assert.match(generarOtp(),/^\d{6}$/);
  const secreto='test-only-secret-that-has-more-than-32-characters';
  const firma=await hmac(secreto,'desafio:cuenta:sesion:123456');
  assert.equal(firma.length,64);
  assert.equal(await verificarFirma(secreto,'desafio:cuenta:sesion:123456',firma),true);
  assert.equal(await verificarFirma(secreto,'desafio:cuenta:otra:123456',firma),false);
});
test('firma Ed25519 de Node se verifica en WebCrypto y rechaza cuerpo o clave distintos',async()=>{
  const secreto='clave-de-prueba-aleatoria-de-mas-de-32-caracteres';
  const firma=firmarBackend(secreto,'cuerpo-original');
  const publica=clavePublicaBackend(secreto);
  assert.equal(await verificarFirmaPublica(publica,'cuerpo-original',firma),true);
  assert.equal(await verificarFirmaPublica(publica,'cuerpo-cambiado',firma),false);
  assert.equal(await verificarFirmaPublica(clavePublicaBackend(secreto+'otra'),'cuerpo-original',firma),false);
  assert.equal(await verificarFirmaPublica(publica,'cuerpo-original','0'.repeat(64)),false);
});

const db=await postgresProyecto();
after(()=>db.close());
const antiguo=randomUUID(), admin=randomUUID(), sesionAntigua=randomUUID(), sesionAdmin=randomUUID();
await db.query(`insert into auth.users(id,email,encrypted_password,raw_user_meta_data) values
  ($1,'existente@gmail.com','hash-historico','{"nombres":"Existente","apellido_paterno":"Prueba"}'),
  ($2,'administrador@gmail.com','hash-admin','{"nombres":"Admin","apellido_paterno":"Prueba"}')`,[antiguo,admin]);
await db.query(`insert into public.usuarios_roles(perfil_id,rol_id) select $1,id from public.roles where nombre='ADMINISTRADOR'`,[admin]);
await db.query(`insert into auth.sessions values($1,$2),($3,$4)`,[sesionAntigua,antiguo,sesionAdmin,admin]);
const accesoAntes=(await db.query("select pg_get_functiondef('public.usuario_actual()'::regprocedure) as definicion")).rows[0].definicion;
await db.exec(await readFile('supabase/migrations/0026_identidad_otp.sql','utf8'));
await db.exec(await readFile('supabase/migrations/0028_control_activacion_registro.sql','utf8'));
const registroPreparado=(await db.query('select public.sir_registro_habilitado() as habilitado')).rows[0].habilitado;
const accesoPreparado=(await db.query("select pg_get_functiondef('public.usuario_actual()'::regprocedure) as definicion")).rows[0].definicion;
const guardasPreparadas=(await db.query("select count(*)::int n from pg_policies where policyname='sir_exigir_mfa'")).rows[0].n;
await db.exec(await readFile('supabase/migrations/0027_activar_identidad_otp.sql','utf8'));

async function op(accion,uid=antiguo,sid=sesionAntigua,datos={}) {
  return (await db.query('select public.sir_seguridad_operar($1,$2,$3,$4) as r',[accion,uid,sid,JSON.stringify(datos)])).rows[0].r;
}
async function estado(uid=antiguo,sid=sesionAntigua) {
  return (await db.query('select private.sir_estado($1,$2) as r',[uid,sid])).rows[0].r;
}
async function comoUsuario(uid,sid,consulta) {
  await db.query(`select set_config('request.jwt.claims',$1,false)`,[JSON.stringify({sub:uid,session_id:sid,roles:['ADMINISTRADOR']})]);
  await db.exec('set role authenticated');
  try { return await db.query(consulta); }
  finally { await db.exec("reset role; reset request.jwt.claims"); }
}
async function cooldown(uid=antiguo) {
  await db.query(`update private.desafios_otp set creado_en=creado_en-interval '61 seconds' where perfil_id=$1`,[uid]);
}
async function desafio(uid=antiguo,sid=sesionAntigua,hash='a'.repeat(64)) {
  const id=randomUUID(); const r=await op('preparar',uid,sid,{id,hash});
  assert.equal(r.ok,true,JSON.stringify(r)); await op('enviado',uid,sid,{id}); return {id,hash};
}

test('migración conserva cuentas Gmail, contraseñas y permisos existentes',async()=>{
  assert.equal(accesoPreparado,accesoAntes,'La etapa preparatoria conserva el acceso anterior');
  assert.equal(guardasPreparadas,0,'Las guardas solo se activan en 0027');
  assert.equal(registroPreparado,false,'No se pueden crear cuentas nuevas antes de activar RLS/MFA');
  assert.equal((await db.query('select public.sir_registro_habilitado() as habilitado')).rows[0].habilitado,true);
  const u=(await db.query('select email,encrypted_password from auth.users where id=$1',[antiguo])).rows[0];
  assert.deepEqual(u,{email:'existente@gmail.com',encrypted_password:'hash-historico'});
  assert.equal((await db.query(`select count(*)::int as n from public.usuarios_roles where perfil_id=$1`,[admin])).rows[0].n,2);
  assert.equal((await estado()).paso,'vincular');
});
test('primer factor bloquea tablas privadas y RPC existentes aunque JWT diga ADMINISTRADOR',async()=>{
  assert.equal((await comoUsuario(antiguo,sesionAntigua,'select * from public.perfiles')).rows.length,0);
  assert.equal((await comoUsuario(antiguo,sesionAntigua,"select public.tiene_rol('ADMINISTRADOR') as ok")).rows[0].ok,false);
  const rolTecnico=(await db.query("select id from public.roles where nombre='TECNICO'")).rows[0].id;
  await assert.rejects(()=>comoUsuario(antiguo,sesionAntigua,`insert into public.usuarios_roles(perfil_id,rol_id)
    values('${antiguo}','${rolTecnico}')`),/row-level security/);
  await assert.rejects(()=>comoUsuario(antiguo,sesionAntigua,'select public.notificaciones_no_leidas()'),/verificación institucional/);
  await assert.rejects(()=>comoUsuario(antiguo,sesionAntigua,"select public.sir_seguridad_operar('aprobar',null,null,'{}')"),/permission denied/);
});
test('alta directa sin autorización y falsificación de rol se rechazan',async()=>{
  await assert.rejects(()=>db.query(`insert into auth.users(id,email,raw_user_meta_data) values($1,'intruso@gmail.com','{"rol":"TECNICO"}')`,[randomUUID()]),/registro institucional/);
  await assert.rejects(()=>db.query(`insert into auth.users(id,email,raw_app_meta_data) values($1,'intruso@gmail.com','{"sir_alta":"autorizada"}')`,[randomUUID()]),/check constraint/);
  const id=randomUUID();
  await db.query(`insert into auth.users(id,email,raw_app_meta_data,raw_user_meta_data) values($1,'nuevo@upsjb.edu.pe','{"sir_alta":"autorizada","sir_origen":"registro"}',
    '{"nombres":"Nuevo","apellido_paterno":"Prueba","apellido_materno":"Materno","rol":"TECNICO"}')`,[id]);
  const roles=(await db.query(`select r.nombre from public.usuarios_roles ur join public.roles r on r.id=ur.rol_id where ur.perfil_id=$1`,[id])).rows;
  assert.deepEqual(roles,[{nombre:'ESTUDIANTE'}]);
  assert.equal((await estado(id,randomUUID())).paso,'verificar');
  assert.equal((await db.query('select apellido_materno from public.perfiles where id=$1',[id])).rows[0].apellido_materno,'Materno');
});
test('vinculación valida dominio y fija destinatario sin conceder acceso',async()=>{
  assert.ok((await op('proponer',antiguo,sesionAntigua,{correo:'fake@gmail.com'})).error);
  assert.equal((await op('proponer',antiguo,sesionAntigua,{correo:'existente@upsjb.edu.pe'})).ok,true);
  assert.ok((await op('proponer',antiguo,sesionAntigua,{correo:'otro@upsjb.edu.pe'})).error);
  assert.ok((await op('proponer',admin,sesionAdmin,{correo:'existente@upsjb.edu.pe'})).error);
  assert.equal((await estado()).paso,'verificar');
});
test('envíos a institucional, cooldown, cinco intentos y bloqueo',async()=>{
  const d=await desafio();
  const info=await op('desafio'); assert.equal(info.correo,'existente@upsjb.edu.pe');
  assert.ok((await op('preparar',antiguo,sesionAntigua,{id:randomUUID(),hash:'b'.repeat(64)})).error);
  for(let n=0;n<5;n++) assert.ok((await op('comprobar',antiguo,sesionAntigua,{id:d.id,hash:'b'.repeat(64)})).error);
  assert.ok((await op('comprobar',antiguo,sesionAntigua,d)).error);
  assert.equal((await db.query('select intentos from private.desafios_otp where id=$1',[d.id])).rows[0].intentos,5);
});
test('caducidad y reenvío invalidan el código anterior',async()=>{
  await cooldown(); const d=await desafio();
  await db.query(`update private.desafios_otp set expira_en=now()-interval '1 second' where id=$1`,[d.id]);
  assert.ok((await op('comprobar',antiguo,sesionAntigua,d)).error);
  await cooldown(); const reemplazado=await desafio();
  await cooldown(); const actual=await desafio(antiguo,sesionAntigua,'c'.repeat(64));
  assert.ok((await op('comprobar',antiguo,sesionAntigua,reemplazado)).error);
  assert.equal((await op('comprobar',antiguo,sesionAntigua,actual)).ok,true);
  assert.equal((await estado()).paso,'pendiente');
  assert.ok((await op('comprobar',antiguo,sesionAntigua,actual)).error);
});
test('buzón verificado no permite autoaprobación ni OTP de acceso',async()=>{
  assert.ok((await op('aprobar',antiguo,sesionAntigua,{perfil_id:antiguo,referencia:'correo verificado'})).error);
  assert.ok((await op('preparar',antiguo,sesionAntigua,{id:randomUUID(),hash:'a'.repeat(64)})).error);
  assert.equal((await comoUsuario(antiguo,sesionAntigua,'select * from public.perfiles')).rows.length,0);
});
test('administrador verificado aprueba identidad con referencia; acceso exige OTP nuevo',async()=>{
  // Bootstrap real: buzón verificado, revisión independiente y OTRO OTP de acceso.
  assert.equal((await op('proponer',admin,sesionAdmin,{correo:'admin@upsjb.edu.pe'})).ok,true);
  const buzon=await desafio(admin,sesionAdmin);
  assert.equal((await op('comprobar',admin,sesionAdmin,buzon)).ok,true);
  assert.equal((await estado(admin,sesionAdmin)).paso,'pendiente');
  const bootstrap=(await readFile('supabase/bootstrap/0026_primer_administrador.sql','utf8'))
    .replace("v_usuario uuid := '00000000-0000-0000-0000-000000000000'",`v_usuario uuid := '${admin}'`)
    .replace("v_referencia text := 'REEMPLAZAR CON REFERENCIA DE COMPROBACION INDEPENDIENTE'","v_referencia text := 'Expediente independiente del operador de prueba'");
  await db.exec(bootstrap);
  assert.equal((await estado(admin,sesionAdmin)).paso,'verificar');
  await cooldown(admin); const ingreso=await desafio(admin,sesionAdmin);
  assert.equal((await op('comprobar',admin,sesionAdmin,ingreso)).ok,true);
  assert.ok((await op('aprobar',admin,sesionAdmin,{perfil_id:antiguo,referencia:'corto'})).error);
  assert.equal((await op('aprobar',admin,sesionAdmin,{perfil_id:antiguo,referencia:'Padrón institucional autorizado expediente 123'})).ok,true);
  assert.equal((await estado()).paso,'verificar');
  await cooldown(); const d=await desafio();
  const resultados=await Promise.all([op('comprobar',antiguo,sesionAntigua,d),op('comprobar',antiguo,sesionAntigua,d)]);
  assert.equal(resultados.filter(r=>r.ok).length,1);
  assert.equal((await estado()).paso,'completo');
  assert.equal((await comoUsuario(antiguo,sesionAntigua,'select * from public.perfiles')).rows.length,1);
  await assert.rejects(()=>comoUsuario(antiguo,sesionAntigua,"select public.tecnico_aceptar_incidencia('00000000-0000-4000-8000-000000000001')"),/operaciones técnicas/);
  await assert.rejects(()=>comoUsuario(antiguo,sesionAntigua,"select * from public.consultar_auditoria()"),/permiso de auditoría/);
  const rolTecnico=(await db.query("select id from public.roles where nombre='TECNICO'")).rows[0].id;
  await assert.rejects(()=>comoUsuario(antiguo,sesionAntigua,`insert into public.usuarios_roles(perfil_id,rol_id)
    values('${antiguo}','${rolTecnico}')`),/row-level security/);
  assert.equal((await comoUsuario(antiguo,sesionAntigua,"select public.tiene_rol('ADMINISTRADOR') as ok")).rows[0].ok,false);
  const otraSesion=randomUUID(); await db.query('insert into auth.sessions values($1,$2)',[otraSesion,antiguo]);
  assert.equal((await estado(antiguo,otraSesion)).paso,'verificar');
});
test('suspensión, revocación y salida retiran acceso inmediatamente',async()=>{
  await db.query("update public.perfiles set estado='suspendido' where id=$1",[antiguo]);
  assert.equal((await estado()).paso,'suspendido');
  await db.query("update public.perfiles set estado='activo' where id=$1",[antiguo]);
  assert.equal((await op('salir')).ok,true); assert.equal((await estado()).paso,'verificar');
  assert.equal((await op('revocar',admin,sesionAdmin,{perfil_id:antiguo,referencia:'Cambio de identidad solicitado y comprobado'})).ok,true);
  assert.equal((await estado()).paso,'vincular');
  assert.equal((await db.query('select email,encrypted_password from auth.users where id=$1',[antiguo])).rows[0].email,'existente@gmail.com');
});
test('límites atómicos por origen y cuenta',async()=>{
  const resultados=await Promise.all(Array.from({length:10},()=>db.query("select public.sir_limitar('origen-prueba',5,3600) as ok")));
  assert.equal(resultados.filter(r=>r.rows[0].ok).length,5);
});
test('RLS cubre todas las tablas públicas protegidas y Storage',async()=>{
  const faltantes=(await db.query(`select n.nspname,c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where c.relkind='r' and c.relrowsecurity and (n.nspname='public' or (n.nspname='storage' and c.relname='objects'))
    and not exists(select 1 from pg_policy p where p.polrelid=c.oid and p.polname='sir_exigir_mfa' and not p.polpermissive)`)).rows;
  assert.deepEqual(faltantes,[]);
  await assert.rejects(()=>comoUsuario(antiguo,sesionAntigua,"select * from public.mis_notificaciones(false,50)"),/verificación institucional/);
  await assert.rejects(()=>comoUsuario(antiguo,sesionAntigua,"select * from public.slas_asignadas_al_tecnico()"),/verificación institucional/);
  assert.equal((await comoUsuario(antiguo,sesionAntigua,'select * from storage.objects')).rows.length,0);
});
test('consultas SQL protegidas funcionan tras MFA; roles vigentes no dependen del JWT',async()=>{
  assert.equal((await comoUsuario(admin,sesionAdmin,'select public.notificaciones_no_leidas() as n')).rows[0].n,0);
  assert.equal((await comoUsuario(admin,sesionAdmin,'select * from public.mis_notificaciones(false,50)')).rows.length,0);
  assert.equal((await comoUsuario(admin,sesionAdmin,'select * from public.reporte_filtros()')).rows.length,1);
  assert.equal((await comoUsuario(admin,sesionAdmin,"select public.tiene_rol('ADMINISTRADOR') as ok")).rows[0].ok,true);
  await db.query(`delete from public.usuarios_roles where perfil_id=$1 and rol_id=(select id from public.roles where nombre='ADMINISTRADOR')`,[admin]);
  assert.equal((await comoUsuario(admin,sesionAdmin,"select public.tiene_rol('ADMINISTRADOR') as ok")).rows[0].ok,false);
  assert.ok((await op('listar',admin,sesionAdmin)).error);
});
test('rollback restaura funciones exactas y conserva cuentas y auditoría',async()=>{
  const antes=(await db.query('select count(*)::int n from private.auditoria_identidad')).rows[0].n;
  await db.exec(await readFile('supabase/rollback/0026_identidad_otp.sql','utf8'));
  assert.equal((await db.query("select count(*)::int n from pg_policies where policyname='sir_exigir_mfa'")).rows[0].n,0);
  const diferencias=(await db.query(`select count(*)::int n from private.sir_funciones_antes_0026 a
    join pg_proc p on p.oid=a.oid_anterior where pg_get_functiondef(p.oid)<>a.definicion`)).rows[0].n;
  assert.equal(diferencias,0);
  assert.equal((await db.query('select count(*)::int n from private.auditoria_identidad')).rows[0].n,antes);
  assert.equal((await db.query('select encrypted_password from auth.users where id=$1',[antiguo])).rows[0].encrypted_password,'hash-historico');
});
