-- Función para listar solicitudes de acceso (solo ADMIN con gestión de usuarios)
-- Ejecutar después de 0028
begin;

create function public.sir_admin_listar_solicitudes()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_json jsonb;
begin
  -- Solo administrador con verificación MFA completa y permiso gestionar_usuarios
  if not exists (
    select 1 from auth.sessions where id = nullif(auth.jwt()->>'session_id','')::uuid and user_id = auth.uid()
  ) then
    return jsonb_build_object('error','Sesión inválida. Vuelve a iniciar sesión.');
  end if;

  if not public.sir_mfa_completo() then
    return jsonb_build_object('error','Completa la verificación institucional.');
  end if;

  if not exists (
    select 1 from public.usuarios_roles ur
    join public.roles r on r.id = ur.rol_id
    join public.roles_permisos rp on rp.rol_id = ur.rol_id
    join public.permisos p on p.id = rp.permiso_id
    where ur.perfil_id = auth.uid() and r.nombre = 'ADMINISTRADOR' and r.activo
      and p.codigo = 'gestionar_usuarios'
  ) then
    return jsonb_build_object('error','Solo un administrador con verificación completa puede listar solicitudes.');
  end if;

  -- Listar identidades institucionales con datos de perfil
  select coalesce(jsonb_agg(x order by x.creado_en desc), '[]'::jsonb) into v_json
  from (
    select
      a.perfil_id,
      a.correo,
      a.origen,
      a.estado,
      a.verificado_en,
      a.aprobado_en,
      a.referencia,
      a.creado_en,
      p.nombres,
      p.apellido_paterno,
      p.correo as correo_login
    from private.identidades_institucionales a
    join public.perfiles p on p.id = a.perfil_id
    order by a.creado_en desc
  ) x;

  return coalesce(v_json, '[]'::jsonb);
end;
$$;

revoke all on function public.sir_admin_listar_solicitudes() from public, anon;
grant execute on function public.sir_admin_listar_solicitudes() to authenticated;

commit;