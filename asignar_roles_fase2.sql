-- ============================================================================
-- SIR-UPSJB · asignar_roles_fase2.sql
-- Asigna los roles definitivos (FASE 2) a los 4 usuarios iniciales:
--   huamayallijimenezjosuebenjamin@gmail.com → COORDINADOR
--     · cobertura private.tecnico_area_admin: TODAS las áreas activas de la
--       sede (rol 'COORDINADOR') — sin esto soy_coordinador_de_area() falla.
--     · fila public.tecnicos (área de operación = Sistemas, acorde al operador)
--       con código TEC-0XX siguiente disponible, activo.
--   francisairy@gmail.com → TECNICO
--     · fila public.tecnicos (área = Soporte Técnico, acorde al operador).
--     · cobertura private.tecnico_area_admin con rol 'TECNICO' en esa área.
--   jharol0amao@gmail.com → DOCENTE
--   veranocristian73@gmail.com → ESTUDIANTE (ya lo tiene; solo verificar).
--
--   ich: se ELIMINA el ESTUDIANTE automático del trigger (distorsiona
--   reportes por rol). El alumno lo conserva.
--
-- IDEMPOTENTE: upserts con on conflict do nothing y computo del siguiente
-- código TEC-0XX disponible. NO toca joseeche21gd@gmail.com (admin previo).
-- Sede: UPSJB — Filial Ica (única sede activa al 2026-10-15).
--
-- CÓMO EJECUTAR: node scripts/ejecutar_sql_remoto.mjs asignar_roles_fase2.sql
-- (o pegarlo en Dashboard → SQL Editor). Después de esto CADA USUARIO debe
-- cerrar sesión y volver a entrar para recibir un JWT con claiming `roles`
-- nuevos.
-- ============================================================================

do $$
declare
  v_sede    uuid;
  v_coord   uuid;  -- auth.users.id del COORDINADOR
  v_tec     uuid;  -- auth.users.id del TECNICO
  v_doc     uuid;  -- auth.users.id del DOCENTE
  v_est     uuid;  -- auth.users.id del ESTUDIANTE
  v_rol     uuid;
  v_area    uuid;
  v_codigo  text;
  v_roles   text[];
begin
  ------------------------------------------------------------------
  -- 0. Sede única activa (falla si hay 2+ para no adivinar).
  ------------------------------------------------------------------
  select s.id into v_sede
    from public.sedes s
   where s.activa
   order by s.nombre;

  if v_sede is null then
    raise exception 'No hay sedes activas en public.sedes';
  end if;

  if (select count(*) from public.sedes where activa) > 1 then
    raise exception 'Hay varias sedes activas: definir a mano la sede del COORDINADOR/TECNICO';
  end if;

  ------------------------------------------------------------------
  -- 1. Localizar los 4 usuarios (deben existir en auth.users).
  ------------------------------------------------------------------
  select id into v_coord from auth.users
   where lower(email) = 'huamayallijimenezjosuebenjamin@gmail.com';
  if v_coord is null then
    raise exception 'No existe huamayallijimenezjosuebenjamin@gmail.com en auth.users';
  end if;

  select id into v_tec from auth.users
   where lower(email) = 'francisairy@gmail.com';
  if v_tec is null then
    raise exception 'No existe francisairy@gmail.com en auth.users';
  end if;

  select id into v_doc from auth.users
   where lower(email) = 'jharol0amao@gmail.com';
  if v_doc is null then
    raise exception 'No existe jharol0amao@gmail.com en auth.users';
  end if;

  select id into v_est from auth.users
   where lower(email) = 'veranocristian73@gmail.com';
  if v_est is null then
    raise exception 'No existe veranocristian73@gmail.com en auth.users';
  end if;

  ------------------------------------------------------------------
  -- 2. Perfiles: garantizar fila 1:1, estado activo y datos básicos
  --    (el trigger 0003 los creó al invitar; si quedaron vacíos, se completan).
  ------------------------------------------------------------------
  update public.perfiles
     set nombres          = case when perfiles.nombres = '' then n.nombres else perfiles.nombres end,
         apellido_paterno = case when perfiles.apellido_paterno = '' then n.apellido else perfiles.apellido_paterno end,
         estado           = 'activo',
         actualizado_en   = now()
    from (values
           (v_coord, 'Josué Benjamín', 'Huamayalli'),
           (v_tec,   'Francis',        'Airy'),
           (v_doc,   'Jharol',         'Amao'),
           (v_est,   'Cristian',       'Verano')
         ) as n(id, nombres, apellido)
   where perfiles.id = n.id;

  insert into public.perfiles (id, nombres, apellido_paterno, correo)
  select n.id, n.nombres, n.apellido, (select lower(email) from auth.users where id = n.id)
    from (values
           (v_coord, 'Josué Benjamín', 'Huamayalli'),
           (v_tec,   'Francis',        'Airy'),
           (v_doc,   'Jharol',         'Amao'),
           (v_est,   'Cristian',       'Verano')
         ) as n(id, nombres, apellido)
   where not exists (select 1 from public.perfiles p where p.id = n.id);

  ------------------------------------------------------------------
  -- 3. Roles en usuarios_roles (+ limpiar ESTUDIANTE automático en los 3 staff).
  ------------------------------------------------------------------
  -- COORDINADOR
  select r.id into v_rol from public.roles r where r.nombre = 'COORDINADOR';
  if v_rol is null then raise exception 'No existe el rol COORDINADOR (¿migración 0005?)'; end if;
  insert into public.usuarios_roles (perfil_id, rol_id) values (v_coord, v_rol)
  on conflict (perfil_id, rol_id) do nothing;

  -- TECNICO
  select r.id into v_rol from public.roles r where r.nombre = 'TECNICO';
  if v_rol is null then raise exception 'No existe el rol TECNICO (¿migración 0005?)'; end if;
  insert into public.usuarios_roles (perfil_id, rol_id) values (v_tec, v_rol)
  on conflict (perfil_id, rol_id) do nothing;

  -- DOCENTE
  select r.id into v_rol from public.roles r where r.nombre = 'DOCENTE';
  if v_rol is null then raise exception 'No existe el rol DOCENTE (¿migración 0005?)'; end if;
  insert into public.usuarios_roles (perfil_id, rol_id) values (v_doc, v_rol)
  on conflict (perfil_id, rol_id) do nothing;

  -- Limpieza del ESTUDIANTE automático (SOLO staff; el alumno lo conserva).
  select r.id into v_rol from public.roles r where r.nombre = 'ESTUDIANTE';
  delete from public.usuarios_roles
   where perfil_id in (v_coord, v_tec, v_doc)
     and rol_id = v_rol;

  ------------------------------------------------------------------
  -- 4. Filas en public.tecnicos (uq_tecnicos_perfil; código TEC-0XX siguiente).
  ------------------------------------------------------------------
  select 'TEC-' || lpad(((select coalesce(max(cast(substring(t.codigo_tecnico from 5) as integer)), 0)
             from public.tecnicos t
            where t.codigo_tecnico ~ '^TEC-\d{3}$') + 1)::text, 3, '0')
    into v_codigo;

  -- COORDINADOR · área de operación: Sistemas
  select a.id into v_area from public.areas a
   where a.nombre = 'Sistemas' and a.activo;
  if v_area is null then raise exception 'Área "Sistemas" no existe o inactiva'; end if;

  insert into public.tecnicos (perfil_id, area_id, sede_id, codigo_tecnico, activo)
  values (v_coord, v_area, v_sede, v_codigo, true)
  on conflict (perfil_id) do nothing;

  -- TECNICO Francis · área de operación: Soporte Técnico (siguiente código)
  select 'TEC-' || lpad(((select coalesce(max(cast(substring(t.codigo_tecnico from 5) as integer)), 0)
             from public.tecnicos t
            where t.codigo_tecnico ~ '^TEC-\d{3}$') + 1)::text, 3, '0')
    into v_codigo;

  select a.id into v_area from public.areas a
   where a.nombre = 'Soporte Técnico' and a.activo;
  if v_area is null then raise exception 'Área "Soporte Técnico" no existe o inactiva'; end if;

  insert into public.tecnicos (perfil_id, area_id, sede_id, codigo_tecnico, activo)
  values (v_tec, v_area, v_sede, v_codigo, true)
  on conflict (perfil_id) do nothing;

  ------------------------------------------------------------------
  -- 5. Cobertura private.tecnico_area_admin (PK perfil_id, area_id, rol).
  ------------------------------------------------------------------
  -- COORDINADOR: TODAS las áreas activas de la sede.
  insert into private.tecnico_area_admin (perfil_id, area_id, sede_id, rol)
  select v_coord, a.id, a_sede, 'COORDINADOR'
    from (select a.id, v_sede as a_sede from public.areas a where a.activo) a
  on conflict (perfil_id, area_id, rol) do nothing;

  -- TECNICO Francis: su área (Soporte Técnico).
  insert into private.tecnico_area_admin (perfil_id, area_id, sede_id, rol)
  select v_tec, a.id, v_sede, 'TECNICO'
    from public.areas a
   where a.nombre = 'Soporte Técnico' and a.activo
  on conflict (perfil_id, area_id, rol) do nothing;

  ------------------------------------------------------------------
  -- 6. Sincronizar JWT de los 4 (raw_app_meta_data.roles).
  ------------------------------------------------------------------
  v_roles := public.sincronizar_roles_auth(v_coord);
  raise notice 'huamayallijimenezjosuebenjamin@gmail.com → roles: %', v_roles;

  v_roles := public.sincronizar_roles_auth(v_tec);
  raise notice 'francisairy@gmail.com → roles: %', v_roles;

  v_roles := public.sincronizar_roles_auth(v_doc);
  raise notice 'jharol0amao@gmail.com → roles: %', v_roles;

  v_roles := public.sincronizar_roles_auth(v_est);
  raise notice 'veranocristian73@gmail.com → roles: %', v_roles;
end;
$$;

-- ============================================================================
-- 7. Verificación: roles_bd vs roles_jwt (deben coincidir para los 4).
-- ============================================================================
select p.correo,
       p.estado,
       coalesce(array_agg(r.nombre order by r.nombre) filter (where r.nombre is not null), '{}') as roles_bd,
       a.raw_app_meta_data -> 'roles' as roles_jwt,
       (to_jsonb(coalesce(array_agg(r.nombre order by r.nombre) filter (where r.nombre is not null), '{}'))
          = (a.raw_app_meta_data -> 'roles')) as jwt_coincide
  from auth.users a
  join public.perfiles p on p.id = a.id
  left join public.usuarios_roles ur on ur.perfil_id = p.id
  left join public.roles r on r.id = ur.rol_id
 where lower(a.email) in ('huamayallijimenezjosuebenjamin@gmail.com','francisairy@gmail.com',
                          'jharol0amao@gmail.com','veranocristian73@gmail.com')
 group by p.id, p.correo, p.estado, a.raw_app_meta_data
 order by p.correo;
