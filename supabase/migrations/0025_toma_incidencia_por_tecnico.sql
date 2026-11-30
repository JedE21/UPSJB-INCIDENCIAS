-- ============================================================================
-- SIR-UPSJB · 0025_toma_incidencia_por_tecnico.sql
--
-- TOMA DIRECTA DE INCIDENCIAS POR EL TÉCNICO (modelo «inDrive»):
-- la incidencia reportada llega a la COLA del panel técnico SIN esperar al
-- coordinador; el técnico la toma («aceptar el pedido») y “acude al lugar”
-- con el flujo vigente (Asignada → En proceso al iniciar la atención).
--
-- El coordinador CONSERVA su asignación manual (RPC asignar_incidencia 0016,
-- sin cambios): la toma directa es una vía adicional, no un reemplazo.
--
-- LÓGICA EN LA BASE (misma política del proyecto: la UI solo muestra/moculta):
--   1. incidencias_disponibles_tecnico(): COLA de incidencias sin dueño
--      (estado Pendiente o Derivada y sin asignación activa). SECURITY
--      INVOKER → respeta TODAS las policies RLS de cada tabla tocada.
--   2. tecnico_toma_incidencia(): asigna la incidencia AL PROPIO técnico:
--      · técnico ACTIVO (tecnicos con perfil = auth.uid()).
--      · estado Pendiente o Derivada (fin del flujo excluido).
--      · Derivada → solo técnicos del ÁREA DESTINO vigente (misma regla que
--        asignar_incidencia 0016); Pendiente (aún sin área) → la puede tomar
--        cualquier técnico activo (el primero que la toma se la lleva).
--      · SIN COLA de carrera: la fila de incidencias se bloquea FOR UPDATE
--        dentro de la transacción; si dos técnicos toman a la vez, el segundo
--        falla con «ya fue tomada» (además uq_asignacion_activa 0002 lo
--        impone a nivel de BD).
--      · Estado → Asignada + fecha_asignacion; aceptado_en = now() (el técnico
--        aceptó de inmediato); historial (trigger 0013) + auditoría ASIGNAR
--        con origen «toma_tecnico».
--
-- Sin service_role: REST por authenticated + RLS. Idempotente/re-ejecutable.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. COLA de incidencias DISPONIBLES (sin dueño) para el técnico que consulta.
--    SECURITY INVOKER: las policies de incidencias/derivaciones deciden lo
--    visible (técnico activo las ve todas; 0007 p_incidencias_select).
--    Orden del tablero: primero las más urgentes, luego las más antiguas.
-- ----------------------------------------------------------------------------
create or replace function public.incidencias_disponibles_tecnico()
returns table (
  id               uuid,
  codigo           text,
  descripcion      text,
  tipo             text,
  subtipo          text,
  prioridad        text,
  prioridad_nivel  integer,
  estado           text,
  ambiente_nombre  text,
  ambiente_codigo  text,
  tipo_ambiente    text,
  piso             text,
  pabellon         text,
  sede             text,
  fecha_reporte    timestamptz,
  area_destino     text,
  servicio_destino text
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    i.id,
    i.codigo,
    i.descripcion,
    ti.nombre,
    si.nombre,
    pr.nombre,
    pr.nivel,
    e.nombre,
    am.nombre,
    am.codigo,
    tas.nombre,
    case when pis.id is not null then coalesce(pis.nombre, 'Piso ' || pis.numero::text) end,
    pab.nombre,
    sed.nombre,
    i.fecha_reporte,
    ar.nombre,
    sv.nombre
  from public.incidencias i
  join public.estados_incidencia e  on e.id  = i.estado_id
  join public.tipos_incidencia ti   on ti.id = i.tipo_incidencia_id
  left join public.subtipos_incidencia si on si.id = i.subtipo_incidencia_id
  join public.prioridades pr        on pr.id = i.prioridad_id
  join public.ambientes am          on am.id = i.ambiente_id
  left join public.tipos_ambiente tas on tas.id = am.tipo_ambiente_id
  left join public.pisos pis        on pis.id = am.piso_id
  left join public.pabellones pab   on pab.id = pis.pabellon_id
  left join public.sedes sed        on sed.id = pab.sede_id
  left join lateral (
    select d.area_destino_id, d.servicio_destino_id
    from public.incidencia_derivaciones d
    where d.incidencia_id = i.id
      and d.activa
    limit 1
  ) vigente on true
  left join public.areas ar         on ar.id = vigente.area_destino_id
  left join public.servicios sv     on sv.id = vigente.servicio_destino_id
  where e.nombre in ('Pendiente', 'Derivada')
    and not exists (
      select 1
      from public.incidencia_asignaciones a
      where a.incidencia_id = i.id
        and a.activa
    )
  order by pr.nivel desc, i.fecha_reporte asc
  limit 50;
$$;

revoke all on function public.incidencias_disponibles_tecnico() from public, anon;
grant execute on function public.incidencias_disponibles_tecnico() to authenticated;

comment on function public.incidencias_disponibles_tecnico() is
  'Cola de incidencias sin dueño (Pendiente/Derivada sin asignación activa) para el panel técnico; SECURITY INVOKER (respeta RLS).';

-- ----------------------------------------------------------------------------
-- 2. TOMA de la incidencia por el PROPIO técnico (auto-asignación atómica).
-- ----------------------------------------------------------------------------
create or replace function public.tecnico_toma_incidencia(p_incidencia_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tecnico_id    uuid;
  v_area_tecnico  uuid;
  v_estado        text;
  v_area_destino  uuid;
  v_codigo        text;
begin
  if p_incidencia_id is null then
    raise exception 'Incidencia no válida';
  end if;

  -- Técnico ACTIVO autenticado (rol TECNICO de la app vive en tecnicos).
  select t.id, t.area_id
    into v_tecnico_id, v_area_tecnico
  from public.tecnicos t
  where t.perfil_id = auth.uid()
    and t.activo
  limit 1;

  if v_tecnico_id is null then
    raise exception 'Tu cuenta no está registrada como técnico activo';
  end if;

  -- BLOQUEO EXCLUSIVO de la incidencia: contra dos tomas simultáneas.
  select i.codigo, e.nombre
    into v_codigo, v_estado
  from public.incidencias i
  join public.estados_incidencia e on e.id = i.estado_id
  where i.id = p_incidencia_id
  for update of i;

  if v_estado is null then
    raise exception 'Incidencia no encontrada';
  end if;
  if v_estado not in ('Pendiente', 'Derivada') then
    raise exception 'La incidencia ya no está disponible (estado %)', v_estado;
  end if;

  -- Área destino vigente: si ya fue derivada, solo técnicos de esa área.
  select d.area_destino_id into v_area_destino
  from public.incidencia_derivaciones d
  where d.incidencia_id = p_incidencia_id
    and d.activa
  limit 1;

  if v_area_destino is not null and v_area_destino <> v_area_tecnico then
    raise exception 'La incidencia pertenece a otra área; solo la pueden tomar técnicos de esa área';
  end if;

  -- Doble verificación post-bloqueo: sin asignación activa.
  if exists (
    select 1 from public.incidencia_asignaciones a
    where a.incidencia_id = p_incidencia_id and a.activa
  ) then
    raise exception 'La incidencia ya fue tomada por otro técnico (o asignada por coordinación)';
  end if;

  -- Asignación PROPIA, activa y aceptada al instante (trigger 0013 → historial).
  insert into public.incidencia_asignaciones
    (incidencia_id, tecnico_id, activa, asignado_por, aceptado_en)
  values
    (p_incidencia_id, v_tecnico_id, true, auth.uid(), now());

  update public.incidencias
     set estado_id       = public.estado_id_por_nombre('Asignada'),
         fecha_asignacion = now()
   where id = p_incidencia_id;

  perform public.registrar_evento_incidencia(p_incidencia_id,
    'TOMA: el técnico tomó la incidencia de la cola (auto-asignación en el panel)');

  perform public.auditar(
    'ASIGNAR', 'incidencia_asignaciones', p_incidencia_id, v_codigo,
    null,
    jsonb_build_object('tecnico_id', v_tecnico_id, 'origen', 'toma_tecnico')
  );

  return true;
end;
$$;

revoke all on function public.tecnico_toma_incidencia(uuid) from public, anon;
grant execute on function public.tecnico_toma_incidencia(uuid) to authenticated;

comment on function public.tecnico_toma_incidencia(uuid) is
  'Toma directa por el técnico (inDrive): asigna la incidencia Pendiente/Derivada sin coordinador; bloqueo FOR UPDATE + uq_asignacion_activa; estado → Asignada con aceptado_en, historial y auditoría ASIGNAR origen toma_tecnico.';

-- ----------------------------------------------------------------------------
-- 3. Verificación
-- ----------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'incidencias_disponibles_tecnico'
      and pg_get_function_identity_arguments(p.oid) = ''
  ) then
    raise exception '0025: no se creó incidencias_disponibles_tecnico()';
  end if;

  if not exists (
    select 1 from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'tecnico_toma_incidencia'
      and pg_get_function_identity_arguments(p.oid) = 'p_incidencia_id uuid'
  ) then
    raise exception '0025: no se creó tecnico_toma_incidencia(uuid)';
  end if;

  raise notice 'OK: 0025 cola + toma creadas';
end;
$$;
