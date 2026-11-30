-- Reversión operativa: restaura acceso anterior y conserva evidencia histórica.
-- Ejecutar coordinadamente con el rollback del código Next.js y Edge Functions.
-- Las tablas privadas nuevas se conservan deliberadamente; no se elimina ningún usuario.
begin;
drop trigger if exists sir_alta_autorizada on auth.users;
drop trigger if exists zz_sir_identidad_alta on auth.users;
do $$
declare t record; f record;
begin
  for t in select schemaname,tablename from pg_policies where policyname='sir_exigir_mfa'
  loop execute format('drop policy sir_exigir_mfa on %I.%I',t.schemaname,t.tablename); end loop;
  if to_regclass('private.sir_funciones_antes_0026') is not null then
    for f in select definicion from private.sir_funciones_antes_0026
    loop execute f.definicion; end loop;
  end if;
end;
$$;
revoke all on function public.sir_seguridad_operar(text,uuid,uuid,jsonb) from service_role;
revoke all on function public.sir_limitar(text,integer,integer) from service_role;
delete from private.sesiones_otp;
update private.desafios_otp set consumido_en=now() where consumido_en is null;
commit;
