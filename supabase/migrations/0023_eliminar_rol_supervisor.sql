-- ============================================================================
-- SIR-UPSJB · supabase/migrations/0023_eliminar_rol_supervisor.sql
--
-- DECISIÓN INSTITUCIONAL: eliminar el rol SUPERVISOR.
--
-- Justificación (verificada en el repo y con ViAr):
--   · Nunca tuvo permisos propios definidos: solo los 4 básicos de usuario
--     (`crear_incidencia`, `ver_incidencias_propias`, `comentar_incidencia`,
--     `adjuntar_evidencia`) marcados [VI] en la semilla 0005.
--   · Ningún usuario real lo tiene (el seed demo lo excluye explícitamente).
--   · No tiene pantalla/UI propia en la aplicación.
--   · Su única "función" (lectura de reportes con `ver_reportes`) ya la
--     cumple el COORDINADOR — el TI de cada sede.
--   · En un sistema enfocado exclusivamente al área de TI no existe la
--     figura que lo justifique (docs/01 §11.2, ítem 8, lo cuestionaba).
--
-- NOTA HISTÓRICA: si la institución llegara a necesitar una figura de
-- supervisión central SIN operar tickets (vicerrectorado, auditoría
-- interna), se creará un rol nuevo y bien definido (p. ej. `AUDITOR` con
-- `ver_reportes` + `ver_auditoria`), nunca se resucitará SUPERVISOR.
--
-- La migración es idempotente y NO edita 0005/0007/0010 (ya aplicadas):
--   1. Elimina el rol (el ON DELETE CASCADE de roles_permisos y
--      usuarios_roles limpia sus dependencias).
--   2. Redefine custom_access_token_hook y sincronizar_roles_auth sin el
--      `when 'SUPERVISOR' then 3` (jerarquía reajustada).
--   3. Recrea la policy p_incidencias_select sin la condición del supervisor.
--   4. Verificación final: no queda ningún registro del rol en public.roles.
--
-- PENDIENTE DEL USUARIO: aplicar esta migración en Supabase (Dashboard SQL
-- o `supabase db push`). Si existiera algún usuario con SUPERVISOR asignado
-- en producción (no lo hay en los seeds), re-autenticarlo (refreshSession)
-- para refrescar el JWT con el claim `roles` reajustado.
-- Fecha: 2026-10-15.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Eliminar el rol SUPERVISOR (idempotente)
--    El cascade en FK de roles_permisos y usuarios_roles borra sus filas.
-- ----------------------------------------------------------------------------
delete from public.roles where nombre = 'SUPERVISOR';

-- ----------------------------------------------------------------------------
-- 2. Redefinir las funciones de autenticación (cuerpo de 0010, sin SUPERVISOR)
--    Jerarquía resultante: ADMINISTRADOR=1, COORDINADOR=2, TECNICO=3,
--    DOCENTE=4, ADMINISTRATIVO=5, ESTUDIANTE=6, else 7.
-- ----------------------------------------------------------------------------

-- 2a. Custom Access Token Hook: inyecta los roles vigentes en los claims del
--     JWT (firma y contrato exigidos por Supabase Auth). SECURITY DEFINER:
--     corre como owner al emitir el token (antes de existir sesión); solo lo
--     invoca supabase_auth_admin.
create or replace function public.custom_access_token_hook(event jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_roles text[];
begin
  select coalesce(array_agg(r.nombre order by
             case r.nombre
               when 'ADMINISTRADOR'  then 1
               when 'COORDINADOR'    then 2
               when 'TECNICO'        then 3
               when 'DOCENTE'        then 4
               when 'ADMINISTRATIVO' then 5
               when 'ESTUDIANTE'     then 6
               else 7
             end, r.nombre), '{}')
    into v_roles
    from public.usuarios_roles ur
    join public.roles r on r.id = ur.rol_id
   where ur.perfil_id = (event ->> 'user_id')::uuid
     and r.activo;

  event := jsonb_set(
    event,
    '{claims,roles}',
    to_jsonb(coalesce(v_roles, '{}'::text[]))
  );

  return event;
exception
  when others then
    -- Nunca romper la emisión de tokens: si la lectura de roles falla,
    -- el JWT sale sin el claim y RLS deniega (fallo seguro, no abierto).
    return event;
end;
$$;

revoke execute on function public.custom_access_token_hook(jsonb)
  from public, anon, authenticated;
grant execute on function public.custom_access_token_hook(jsonb)
  to supabase_auth_admin;

comment on function public.custom_access_token_hook(jsonb) is
  'FASE 3 (redefinida en 0023, sin rol SUPERVISOR): inyecta claims.roles (roles activos de usuarios_roles) en el JWT. Configurar como Custom Access Token Hook en el Dashboard de Supabase Auth.';

-- 2b. RPC de sincronización: recalcula roles desde la BD y los persiste en
--     auth.users.raw_app_meta_data.roles (solo el servidor puede escribirlo).
--     · El propio usuario puede sincronizar sus roles (no escala: la BD decide).
--     · El ADMINISTRADOR puede sincronizar a cualquiera.
--     · Sin JWT (postgres/service_role, p. ej. desde el panel): permitido.
create or replace function public.sincronizar_roles_auth(p_usuario uuid default null)
returns text[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_target uuid := coalesce(p_usuario, auth.uid());
  v_roles  text[];
  v_meta   jsonb;
begin
  if v_target is null then
    raise exception 'sincronizar_roles_auth: indica el usuario (sesión o parámetro)';
  end if;

  if coalesce(auth.uid()::text, '') not in ('', v_target::text)
     and not coalesce(public.tiene_rol('ADMINISTRADOR'), false) then
    raise exception 'sincronizar_roles_auth: sin permisos para actualizar ese usuario';
  end if;

  select coalesce(array_agg(r.nombre order by
             case r.nombre
               when 'ADMINISTRADOR'  then 1
               when 'COORDINADOR'    then 2
               when 'TECNICO'        then 3
               when 'DOCENTE'        then 4
               when 'ADMINISTRATIVO' then 5
               when 'ESTUDIANTE'     then 6
               else 7
             end, r.nombre), '{}')
    into v_roles
    from public.usuarios_roles ur
    join public.roles r on r.id = ur.rol_id
   where ur.perfil_id = v_target
     and r.activo;

  select coalesce(raw_app_meta_data, '{}'::jsonb) into v_meta
    from auth.users
   where id = v_target;

  if v_meta is null then
    raise exception 'sincronizar_roles_auth: usuario % no existe en auth.users', v_target;
  end if;

  update auth.users
     set raw_app_meta_data = jsonb_set(v_meta, '{roles}', to_jsonb(v_roles))
   where id = v_target;

  return v_roles;
end;
$$;

revoke execute on function public.sincronizar_roles_auth(uuid) from public, anon;
grant execute on function public.sincronizar_roles_auth(uuid) to authenticated;

comment on function public.sincronizar_roles_auth(uuid) is
  'FASE 3 (redefinida en 0023, sin rol SUPERVISOR): persiste los roles vigentes en auth.users.raw_app_meta_data.roles. Tras cambios de rol, invocar esta RPC y luego supabase.auth.refreshSession() en la sesión afectada.';

-- ----------------------------------------------------------------------------
-- 3. Recrear la policy p_incidencias_select sobre public.incidencias
--    (la única política que menciona SUPERVISOR; base exacta 0007 sin la
--    línea del supervisor con ver_reportes — lectura ya cubierta por
--    dueño, técnico activo, coordinador de área vigente y administrador).
-- ----------------------------------------------------------------------------
drop policy if exists p_incidencias_select on public.incidencias;

create policy p_incidencias_select on public.incidencias
  for select to authenticated
  using (
    usuario_reportante_id = public.usuario_actual()
    or public.es_tecnico_activo()
    or public.soy_administrador()
    or (
      public.soy_coordinador()
      and public.soy_coordinador_de_area(
        (select d.area_destino_id
           from public.incidencia_derivaciones d
          where d.incidencia_id = incidencias.id
            and d.activa
          limit 1)
      )
    )
  );

-- ----------------------------------------------------------------------------
-- 4. Verificación final
-- ----------------------------------------------------------------------------
do $$
declare
  v_restantes int;
begin
  select count(*) into v_restantes from public.roles where nombre = 'SUPERVISOR';

  if v_restantes <> 0 then
    raise exception '0023: aun existen % registro(s) del rol SUPERVISOR en public.roles', v_restantes;
  end if;

  if exists (
    select 1 from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public'
     and (p.proname in ('custom_access_token_hook', 'sincronizar_roles_auth'))
  ) = false then
    raise exception '0023: faltan funciones de autenticación tras la migración';
  end if;

  if not exists (
    select 1 from pg_policy pol
    join pg_class c on c.oid = pol.polrelid
    join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public'
     and c.relname = 'incidencias'
     and pol.polname = 'p_incidencias_select'
  ) then
    raise exception '0023: la policy p_incidencias_select no quedó recreada';
  end if;

  raise notice 'OK: rol SUPERVISOR eliminado (0023)';
end
$$;
