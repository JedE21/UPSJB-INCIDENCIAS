-- Solo un operador autorizado desde SQL Editor, después de comprobar identidad
-- por canal institucional independiente. No asigna roles ni omite el OTP.
-- Sustituir los dos valores. El administrador debe haber verificado su buzón
-- desde /verificar antes de ejecutar este script.
begin;
do $$
declare
  v_usuario uuid := '00000000-0000-0000-0000-000000000000';
  v_referencia text := 'REEMPLAZAR CON REFERENCIA DE COMPROBACION INDEPENDIENTE';
begin
  if v_usuario='00000000-0000-0000-0000-000000000000'::uuid or v_referencia like 'REEMPLAZAR%' then
    raise exception 'Completa el UUID y la referencia de comprobación independiente'; end if;
  if exists(select 1 from private.identidades_institucionales i
    join public.usuarios_roles ur on ur.perfil_id=i.perfil_id join public.roles r on r.id=ur.rol_id
    where i.estado='aprobado' and i.verificado_en is not null and r.nombre='ADMINISTRADOR' and r.activo) then
    raise exception 'Ya existe un administrador aprobado. Utiliza el panel administrativo'; end if;
  if not exists(select 1 from public.usuarios_roles ur join public.roles r on r.id=ur.rol_id
    join public.perfiles p on p.id=ur.perfil_id where p.id=v_usuario and p.estado='activo'
    and r.nombre='ADMINISTRADOR' and r.activo) then raise exception 'No es un administrador activo existente'; end if;
  update private.identidades_institucionales set estado='aprobado',aprobado_en=now(),
    aprobado_por=null,referencia=v_referencia where perfil_id=v_usuario and verificado_en is not null;
  if not found then raise exception 'Primero verifica el buzón institucional desde la aplicación'; end if;
  insert into private.auditoria_identidad(actor_id,perfil_id,evento,referencia)
    values(null,v_usuario,'bootstrap_administrador',v_referencia);
end;
$$;
commit;
