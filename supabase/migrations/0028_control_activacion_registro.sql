-- Puede prepararse después de 0026; solo habilita altas cuando 0027 ya protege datos.
begin;
create function public.sir_registro_habilitado()
returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from pg_trigger where tgrelid='auth.users'::regclass
      and tgname='sir_alta_autorizada' and tgenabled<>'D')
    and exists(select 1 from pg_policy where polrelid='public.perfiles'::regclass
      and polname='sir_exigir_mfa' and not polpermissive)
    and exists(select 1 from public.roles where nombre='ESTUDIANTE' and activo);
$$;
revoke all on function public.sir_registro_habilitado() from public,anon,authenticated;
grant execute on function public.sir_registro_habilitado() to service_role;
commit;
