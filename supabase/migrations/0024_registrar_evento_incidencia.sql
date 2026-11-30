-- ============================================================================
-- SIR-UPSJB · supabase/migrations/0024_registrar_evento_incidencia.sql
--
-- HOTFIX DE INTEGRIDAD: helper faltante en el flujo del TÉCNICO.
--
-- 0014_acciones_tecnico.sql (CAMBIAR_ESTADO con motivo, DIAGNOSTICO,
-- REGISTRAR_ACCION y SOLUCION) y 0020_auditoria_seguridad.sql invocan
-- public.registrar_evento_incidencia(uuid, text), pero NINGUNA migración
-- la define. En producción las RPC fallaban con:
--   function public.registrar_evento_incidencia(uuid, text) does not exist
-- y la transacción revertía también el insert en incidencia_tecnicos;
-- por eso el diagnóstico/acción nunca llegaban a guardarse.
--
-- Esta migración:
--   1. Define el helper (SECURITY DEFINER, search_path='').
--   2. Registra el evento SOLO en incidencia_historial (append-only), con el
--      actor tomado de auth.uid() y validado contra public.perfiles activos
--      (nunca se acepta un actor enviado por el cliente).
--   3. No queda expuesto por la Data API: EXECUTE revocado a public/anon/
--      authenticated; solo lo invocan las RPC SECURITY DEFINER (owner
--      postgres, que conserva el privilegio por ser dueño).
--
-- Idempotente y re-ejecutable. Fecha: 2026-10-19.
-- ============================================================================

create or replace function public.registrar_evento_incidencia(
  p_incidencia_id uuid,
  p_detalle text
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_perfil uuid;
begin
  if p_incidencia_id is null then
    raise exception 'La incidencia es obligatoria';
  end if;
  if p_detalle is null or btrim(p_detalle) = '' then
    raise exception 'El detalle del evento está vacío';
  end if;

  select p.id into v_perfil
  from public.perfiles p
  where p.id = auth.uid() and p.estado = 'activo'
  limit 1;

  insert into public.incidencia_historial
    (incidencia_id, actor_id, tipo_cambio, campo, detalle)
  values
    (p_incidencia_id, v_perfil, 'otro', 'evento', left(btrim(p_detalle), 800));
end;
$function$;

revoke all on function public.registrar_evento_incidencia(uuid, text)
  from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- Verificación final
-- ----------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'registrar_evento_incidencia'
      and pg_get_function_identity_arguments(p.oid) =
          'p_incidencia_id uuid, p_detalle text'
  ) then
    raise exception '0024: no se creó public.registrar_evento_incidencia(uuid, text)';
  end if;

  raise notice 'OK: helper registrar_evento_incidencia creado (0024)';
end;
$$;
