// PostgreSQL real (WASM) con el esquema real del repositorio. Auth/Storage se
// reproducen solo en su contrato SQL; no simula GoTrue, email ni el gateway.
import { PGlite } from "@electric-sql/pglite";
import { citext } from "@electric-sql/pglite/contrib/citext";
import { readFile, readdir } from "node:fs/promises";

export async function postgresProyecto() {
  const db=new PGlite({extensions:{citext}});
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create role supabase_auth_admin;
    create schema auth; create schema storage; create schema extensions;
    create table auth.users(id uuid primary key,email text unique,encrypted_password text,
      raw_user_meta_data jsonb default '{}',raw_app_meta_data jsonb default '{}');
    create table auth.sessions(id uuid primary key,user_id uuid references auth.users(id));
    create function auth.uid() returns uuid language sql stable as
      $$ select (nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub')::uuid $$;
    create function auth.jwt() returns jsonb language sql stable as
      $$ select nullif(current_setting('request.jwt.claims',true),'')::jsonb $$;
    grant usage on schema public,auth,extensions to anon,authenticated,service_role,supabase_auth_admin;
    grant execute on all functions in schema auth to public;
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text);
    alter table storage.objects enable row level security;
    create function storage.sign(name text,bucket text,ext integer) returns text language sql as $$ select 'signed-test-url'::text $$;
    create publication supabase_realtime;
    set search_path to public,extensions;
    -- 0006 contiene funciones SQL con referencia adelantada a tecnico_area_admin.
    -- Equivale al orden de carga de pg_dump; las pruebas ejecutan las funciones.
    set check_function_bodies = false;
  `);
  for (const nombre of (await readdir('supabase/migrations')).filter(n=>n.endsWith('.sql') && n<'0026').sort()) {
    try { await db.exec(await readFile(`supabase/migrations/${nombre}`,'utf8')); }
    catch (e) { throw new Error(`Migración ${nombre}: ${e.message}`); }
  }
  await db.exec('set check_function_bodies = true');
  return db;
}
