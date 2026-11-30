import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {readFile} from 'node:fs/promises';
const repair=await readFile('supabase/repairs/compatibilidad_historial_migraciones.sql','utf8');
async function fixture(){
  const db=new PGlite();
  await db.exec(`create role anon;create role authenticated;create role service_role;
    create schema private;create schema supabase_migrations;
    create table supabase_migrations.schema_migrations(version text primary key,statements jsonb,name text,
      created_by text,idempotency_key text,rollback text[]);`);
  return db;
}
test('convierte el historial sin perder SQL, versiones ni metadatos y admite nuevas migraciones',async()=>{
  const db=await fixture();
  try{
    for(let i=0;i<13;i++)await db.query(`insert into supabase_migrations.schema_migrations
      values($1,$2,$3,'operador',null,null)`,[String(i),JSON.stringify(`select '${i}';\n-- "SQL preservado"`),`migracion_${i}`]);
    const anterior=(await db.query('select version,statements,name from supabase_migrations.schema_migrations order by version')).rows;
    await db.exec(repair);
    const actual=(await db.query('select version,statements[1] as statements,name from supabase_migrations.schema_migrations order by version')).rows;
    assert.deepEqual(actual,anterior);
    await db.query(`insert into supabase_migrations.schema_migrations(version,statements,name) values('14',array['select 14'],'nueva')`);
    await db.exec(repair);
    assert.equal((await db.query('select count(*)::int n from supabase_migrations.schema_migrations')).rows[0].n,14);
    assert.equal((await db.query('select count(*)::int n from private.sir_historial_migraciones_antes_20261104')).rows[0].n,13);
  }finally{await db.close();}
});
test('un formato no inspeccionado aborta la reparación sin modificar el historial',async()=>{
  const db=await fixture();
  try{
    await db.exec(`insert into supabase_migrations.schema_migrations(version,statements) values('1','["select 1"]')`);
    await assert.rejects(()=>db.exec(repair),/Formato de historial no inspeccionado/);
    assert.equal((await db.query(`select udt_name from information_schema.columns where table_schema='supabase_migrations' and column_name='statements'`)).rows[0].udt_name,'jsonb');
  }finally{await db.close();}
});
