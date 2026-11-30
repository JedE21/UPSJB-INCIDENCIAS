-- Activación coordinada: requiere 0026, backend y correo configurados.
-- Instala las guardas obligatorias; no modifica usuarios ni roles históricos.
begin;

-- El cliente no puede suministrar app_metadata: solo el API administrativo.
create function private.sir_alta_autorizada()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.raw_app_meta_data->>'sir_alta' is distinct from 'autorizada' then
    raise exception 'Las cuentas deben crearse mediante el registro institucional o el administrador'; end if;
  return new;
end;
$$;
create trigger sir_alta_autorizada before insert on auth.users for each row execute function private.sir_alta_autorizada();
create function private.sir_identidad_alta()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.perfiles set apellido_materno=nullif(new.raw_user_meta_data->>'apellido_materno','') where id=new.id;
  insert into private.identidades_institucionales(perfil_id,correo,origen)
  values(new.id,lower(new.email),case when new.raw_app_meta_data->>'sir_origen'='administrador' then 'administrador' else 'registro' end);
  return new;
end;
$$;
-- El trigger on_auth_user_created existente crea perfiles y el rol ESTUDIANTE antes de este.
create trigger zz_sir_identidad_alta after insert on auth.users for each row execute function private.sir_identidad_alta();

-- RLS restrictiva se combina con AND con TODAS las políticas existentes.
-- Snapshot de funciones modificadas para rollback exacto, incluyendo cambios locales previos.
create table private.sir_funciones_antes_0026(oid_anterior oid primary key, definicion text not null);
do $$
declare t record; f record; cuerpo text; definicion text; guarda text;
begin
  for t in select n.nspname,c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where c.relkind='r' and c.relrowsecurity and (n.nspname='public' or (n.nspname='storage' and c.relname='objects'))
  loop
    execute format('create policy sir_exigir_mfa on %I.%I as restrictive for all to authenticated using (public.sir_mfa_completo()) with check (public.sir_mfa_completo())',t.nspname,t.relname);
  end loop;
  -- SECURITY DEFINER evita RLS: inyectar guarda en los RPC PL/pgSQL existentes,
  -- conservando firmas, grants y cuerpo. Excluye las consultas públicas anónimas.
  for f in select p.*,pg_get_functiondef(p.oid) as definicion from pg_proc p
    join pg_namespace n on n.oid=p.pronamespace join pg_language l on l.oid=p.prolang
    where n.nspname='public' and l.lanname in ('plpgsql','sql') and p.prorettype<>'trigger'::regtype
      and p.proname not like 'sir_%' and has_function_privilege('authenticated',p.oid,'execute')
      and not has_function_privilege('anon',p.oid,'execute')
      and p.proname not in ('perfil_activo','verificar_ownership_ticket')
  loop
    insert into private.sir_funciones_antes_0026 values(f.oid,f.definicion);
    guarda := E'  if auth.uid() is not null and not public.sir_mfa_completo() then raise exception ''Completa la verificación institucional'' using errcode = ''42501''; end if;\n';
    if (f.proname like 'tecnico_%' and f.provolatile='v') or f.proname='slas_asignadas_al_tecnico' then
      guarda := guarda || E'  if auth.uid() is not null and not (public.tiene_rol(''TECNICO'') or public.tiene_rol(''ADMINISTRADOR'')) then raise exception ''Tu rol no permite operaciones técnicas'' using errcode = ''42501''; end if;\n';
    elsif f.proname='consultar_auditoria' then
      guarda := guarda || E'  if auth.uid() is not null and not (public.soy_administrador() and public.tiene_permiso(''ver_auditoria'')) then raise exception ''No tienes permiso de auditoría'' using errcode = ''42501''; end if;\n';
    end if;
    if f.prolang=(select oid from pg_language where lanname='sql') then
      -- RETURN QUERY conserva exactamente las columnas de los RPC TABLE.
      -- use_column conserva la resolución SQL original de columnas de salida.
      cuerpo := E'\n#variable_conflict use_column\nbegin\n' || guarda
        || case when f.proretset then 'return query ' else 'return (' end
        || regexp_replace(f.prosrc,';[ \t\r\n]*$','')
        || case when f.proretset then E';\nend;\n' else E');\nend;\n' end;
      definicion := replace(replace(f.definicion,'LANGUAGE sql','LANGUAGE plpgsql'),'IMMUTABLE','STABLE');
    else
      cuerpo := regexp_replace(f.prosrc,'(^|\n)([ \t]*[Bb][Ee][Gg][Ii][Nn][ \t]*\r?\n)',
        E'\\1\\2' || guarda);
      if cuerpo=f.prosrc then raise exception 'No se pudo proteger el RPC %',f.proname; end if;
      definicion := replace(f.definicion,'IMMUTABLE','STABLE');
    end if;
    execute replace(definicion,f.prosrc,cuerpo);
  end loop;
  for f in select p.oid,pg_get_functiondef(p.oid) as definicion from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and (p.proname in ('usuario_actual','mi_area_id','es_tecnico_activo','tengo_asignacion_activa')
      or (p.proname='tiene_rol' and p.pronargs=1 and p.proargtypes[0]='text'::regtype))
  loop
    insert into private.sir_funciones_antes_0026 values(f.oid,f.definicion) on conflict do nothing;
  end loop;
end;
$$;
-- Las funciones auxiliares SQL usan esta identidad y quedan cerradas antes de MFA.
create or replace function public.usuario_actual() returns uuid language sql stable security definer set search_path='' as $$
  select case when public.sir_mfa_completo() then auth.uid() end;
$$;
-- Roles vigentes desde BD: una revocación no espera a que caduque un JWT.
create or replace function public.tiene_rol(p_rol text) returns boolean language sql stable security definer set search_path='' as $$
  select public.sir_mfa_completo() and exists(select 1 from public.usuarios_roles ur
    join public.roles r on r.id=ur.rol_id join public.perfiles p on p.id=ur.perfil_id
    where ur.perfil_id=auth.uid() and r.nombre=p_rol and r.activo and p.estado='activo');
$$;
revoke all on all functions in schema private from public, anon, authenticated;
create or replace function public.roles_actuales() returns text[] language sql stable security definer set search_path='' as $$
  select coalesce(array_agg(r.nombre order by case r.nombre
    when 'ADMINISTRADOR' then 1 when 'COORDINADOR' then 2 when 'TECNICO' then 3
    when 'DOCENTE' then 4 when 'ADMINISTRATIVO' then 5 when 'ESTUDIANTE' then 6 else 7 end),'{}'::text[]) from public.usuarios_roles ur
    join public.roles r on r.id=ur.rol_id
    where ur.perfil_id=public.usuario_actual() and r.activo;
$$;
create or replace function public.tiene_permiso(p_permiso text) returns boolean language sql stable security definer set search_path='' as $$
  select public.sir_mfa_completo() and exists(
    select 1 from public.usuarios_roles ur join public.roles r on r.id=ur.rol_id and r.activo
      join public.roles_permisos rp on rp.rol_id=ur.rol_id join public.permisos p on p.id=rp.permiso_id
    where ur.perfil_id=auth.uid() and p.codigo=p_permiso);
$$;
-- La ficha técnica histórica no debe conservar capacidades cuando se retira su rol.
create or replace function public.mi_area_id() returns uuid language sql stable security definer set search_path='' as $$
  select t.area_id from public.tecnicos t where t.perfil_id=public.usuario_actual() and t.activo
    and (public.tiene_rol('TECNICO') or public.tiene_rol('ADMINISTRADOR')) limit 1;
$$;
create or replace function public.es_tecnico_activo() returns boolean language sql stable security definer set search_path='' as $$
  select (public.tiene_rol('TECNICO') or public.tiene_rol('ADMINISTRADOR')) and exists(
    select 1 from public.tecnicos t where t.perfil_id=public.usuario_actual() and t.activo);
$$;
create or replace function public.tengo_asignacion_activa(p_incidencia_id uuid) returns boolean language sql stable security definer set search_path='' as $$
  select (public.tiene_rol('TECNICO') or public.tiene_rol('ADMINISTRADOR')) and exists(
    select 1 from public.incidencia_asignaciones a join public.tecnicos t on t.id=a.tecnico_id
    where a.incidencia_id=p_incidencia_id and a.activa and t.perfil_id=public.usuario_actual() and t.activo);
$$;
commit;
