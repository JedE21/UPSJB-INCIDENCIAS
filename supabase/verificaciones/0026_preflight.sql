-- Solo lectura. Ejecutar con operador autorizado antes de la migración.
-- No lista correos personales ni hashes de contraseñas.
select count(*) as cuentas_totales,
  count(*) filter (where lower(email) like '%@gmail.com') as cuentas_gmail,
  count(*) filter (where lower(email) like '%@upsjb.edu.pe') as cuentas_institucionales
from auth.users;
select r.nombre,r.activo,count(ur.perfil_id) as cuentas from public.roles r
left join public.usuarios_roles ur on ur.rol_id=r.id group by r.id,r.nombre,r.activo order by r.nombre;
select to_regclass('auth.sessions') as tabla_sesiones,
  to_regprocedure('public.register_new_user()') as trigger_perfiles,
  to_regprocedure('public.sir_estado_mfa()') as nueva_seguridad;
select event_object_schema,event_object_table,trigger_name,action_timing from information_schema.triggers
where event_object_schema='auth' and event_object_table='users';
select c.relname as tabla_sin_rls from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relkind='r' and not c.relrowsecurity;
select p.proname,l.lanname,pg_get_function_identity_arguments(p.oid) as argumentos
from pg_proc p join pg_namespace n on n.oid=p.pronamespace join pg_language l on l.oid=p.prolang
where n.nspname='public' and p.prosecdef and p.prorettype<>'trigger'::regtype
  and has_function_privilege('authenticated',p.oid,'execute') order by p.proname;
