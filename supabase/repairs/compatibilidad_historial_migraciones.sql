-- Compatibilidad del historial antiguo con las migraciones del MCP de Supabase.
-- Conserva versiones, nombres, SQL y metadatos; copia privada antes de convertir.
do $$
declare
  v_tipo text;
begin
  select udt_name into v_tipo from information_schema.columns
    where table_schema='supabase_migrations' and table_name='schema_migrations' and column_name='statements';
  if v_tipo='jsonb' then
    lock table supabase_migrations.schema_migrations in access exclusive mode;
    if exists(select 1 from supabase_migrations.schema_migrations
      where statements is not null and jsonb_typeof(statements)<>'string') then
      raise exception 'Formato de historial no inspeccionado: se canceló sin convertir datos';
    end if;
    create table if not exists private.sir_historial_migraciones_antes_20261104
      as table supabase_migrations.schema_migrations;
    revoke all on private.sir_historial_migraciones_antes_20261104 from public,anon,authenticated,service_role;
    alter table supabase_migrations.schema_migrations alter column statements type text[]
      using case when statements is null then null else array[statements #>> '{}'] end;
    if exists(
      select 1 from private.sir_historial_migraciones_antes_20261104 b
      full join supabase_migrations.schema_migrations a using(version)
      where (to_jsonb(a)-'statements') is distinct from (to_jsonb(b)-'statements')
        or a.statements is distinct from case when b.statements is null then null else array[b.statements #>> '{}'] end
    ) then
      raise exception 'El historial convertido no coincide con su copia; se revierte la reparación';
    end if;
  elsif v_tipo is distinct from '_text' then
    raise exception 'Tipo de historial inesperado: %',v_tipo;
  end if;
end;
$$;
