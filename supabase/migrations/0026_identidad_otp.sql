-- Adición no destructiva. Ejecutar como postgres, después de 0025.
-- No altera correos de login, contraseñas, roles ni el estado histórico de perfiles.
begin;

create table private.identidades_institucionales (
  perfil_id uuid primary key references public.perfiles(id) on delete cascade,
  correo text not null unique check (correo = lower(correo) and
    correo ~ '^[a-z0-9.!#$%&''*+/=?^_`{|}~-]+@upsjb[.]edu[.]pe$' and
    length(correo) <= 254 and correo !~ '(^[.]|[.][.]|[.]@)'),
  origen text not null check (origen in ('registro','vinculacion','administrador')),
  verificado_en timestamptz,
  aprobado_en timestamptz,
  aprobado_por uuid references public.perfiles(id),
  referencia text,
  estado text not null default 'pendiente' check (estado in ('pendiente','aprobado','rechazado')),
  creado_en timestamptz not null default now()
);
create table private.sesiones_otp (
  sesion_id uuid primary key,
  perfil_id uuid not null references public.perfiles(id) on delete cascade,
  correo text not null,
  verificado_en timestamptz not null default now(),
  expira_en timestamptz not null default now() + interval '12 hours'
);
create table private.desafios_otp (
  id uuid primary key,
  perfil_id uuid not null references public.perfiles(id) on delete cascade,
  sesion_id uuid not null,
  correo text not null,
  proposito text not null check (proposito in ('buzon','acceso')),
  codigo_hash text not null check (codigo_hash ~ '^[0-9a-f]{64}$'),
  intentos integer not null default 0 check (intentos between 0 and 5),
  creado_en timestamptz not null default now(),
  expira_en timestamptz not null default now() + interval '5 minutes',
  enviado boolean not null default false,
  consumido_en timestamptz
);
create index on private.desafios_otp(perfil_id, creado_en desc);
create unique index on private.desafios_otp(perfil_id, sesion_id, proposito)
  where consumido_en is null;
create table private.limites_seguridad (
  clave text primary key, inicio timestamptz not null, cantidad integer not null
);
create table private.auditoria_identidad (
  id bigint generated always as identity primary key,
  actor_id uuid, perfil_id uuid, evento text not null,
  referencia text, creado_en timestamptz not null default now()
);
-- Ninguna tabla de seguridad es accesible directamente desde PostgREST.
revoke all on private.identidades_institucionales, private.sesiones_otp,
  private.desafios_otp, private.limites_seguridad, private.auditoria_identidad
  from public, anon, authenticated, service_role;

create function private.sir_mfa_valido(p_uid uuid, p_sesion uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from private.sesiones_otp s
    join private.identidades_institucionales i on i.perfil_id = s.perfil_id and i.correo = s.correo
    join public.perfiles p on p.id = s.perfil_id
    join auth.sessions a on a.id = s.sesion_id and a.user_id = s.perfil_id
    where s.perfil_id = p_uid and s.sesion_id = p_sesion and s.expira_en > now()
      and i.verificado_en is not null and i.estado = 'aprobado' and p.estado = 'activo'
  );
$$;
create function public.sir_mfa_completo()
returns boolean language sql stable security definer set search_path = '' as $$
  select private.sir_mfa_valido(auth.uid(), nullif(auth.jwt()->>'session_id','')::uuid);
$$;
revoke all on function private.sir_mfa_valido(uuid,uuid) from public, anon, authenticated;
revoke all on function public.sir_mfa_completo() from public, anon;
grant execute on function public.sir_mfa_completo() to authenticated;

create function private.sir_estado(p_uid uuid, p_sesion uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare i private.identidades_institucionales; d private.desafios_otp; paso text;
begin
  select * into i from private.identidades_institucionales where perfil_id = p_uid;
  if not exists(select 1 from public.perfiles where id=p_uid and estado='activo') then paso := 'suspendido';
  elsif i.perfil_id is null then paso := 'vincular';
  elsif i.estado = 'rechazado' then paso := 'rechazado';
  elsif i.verificado_en is null then paso := 'verificar';
  elsif i.estado <> 'aprobado' then paso := 'pendiente';
  elsif private.sir_mfa_valido(p_uid,p_sesion) then paso := 'completo';
  else paso := 'verificar'; end if;
  select * into d from private.desafios_otp where perfil_id=p_uid and sesion_id=p_sesion
    and consumido_en is null order by creado_en desc limit 1;
  return jsonb_build_object('paso',paso,
    'correo',case when i.correo is not null then left(i.correo,2)||'***@upsjb.edu.pe' end,
    'proposito',case when i.verificado_en is null then 'buzon' else 'acceso' end,
    'expira',case when d.enviado then d.expira_en end,
    'reenviar_en',(select max(creado_en)+interval '60 seconds' from private.desafios_otp where perfil_id=p_uid));
end;
$$;
create function public.sir_estado_mfa()
returns jsonb language sql stable security definer set search_path = '' as $$
  select private.sir_estado(auth.uid(),nullif(auth.jwt()->>'session_id','')::uuid);
$$;
revoke all on function private.sir_estado(uuid,uuid) from public, anon, authenticated;
revoke all on function public.sir_estado_mfa() from public, anon;
grant execute on function public.sir_estado_mfa() to authenticated;

create function public.sir_revocar_sesion_actual()
returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from private.sesiones_otp where perfil_id=auth.uid() and sesion_id=nullif(auth.jwt()->>'session_id','')::uuid;
  update private.desafios_otp set consumido_en=now() where perfil_id=auth.uid()
    and sesion_id=nullif(auth.jwt()->>'session_id','')::uuid and consumido_en is null;
end;
$$;
revoke all on function public.sir_revocar_sesion_actual() from public, anon;
grant execute on function public.sir_revocar_sesion_actual() to authenticated;

-- Contadores compartidos entre instancias Vercel/Edge; incremento atómico.
create function public.sir_limitar(p_clave text, p_limite integer, p_segundos integer)
returns boolean language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  insert into private.limites_seguridad as l values(p_clave,now(),1)
  on conflict(clave) do update set
    cantidad=case when l.inicio + make_interval(secs=>p_segundos) <= now() then 1 else l.cantidad+1 end,
    inicio=case when l.inicio + make_interval(secs=>p_segundos) <= now() then now() else l.inicio end
  returning cantidad into n;
  return n <= p_limite;
end;
$$;
revoke all on function public.sir_limitar(text,integer,integer) from public, anon, authenticated;
grant execute on function public.sir_limitar(text,integer,integer) to service_role;

-- Solo invocable por el backend; UID/sesión provienen de un JWT validado por Auth.
create function public.sir_seguridad_operar(p_accion text, p_uid uuid, p_sesion uuid, p_datos jsonb default '{}')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare i private.identidades_institucionales; d private.desafios_otp;
  v_destino uuid; v_correo text; v_proposito text; v_estado jsonb; v_ref text;
begin
  if not exists(select 1 from auth.sessions where id=p_sesion and user_id=p_uid) then
    return jsonb_build_object('error','Sesión inválida. Vuelve a iniciar sesión.'); end if;
  -- Un orden único de bloqueo impide reenvíos/verificaciones simultáneas por cuenta.
  perform pg_advisory_xact_lock(hashtextextended(p_uid::text,0));
  select * into i from private.identidades_institucionales where perfil_id=p_uid for update;
  if p_accion = 'salir' then
    delete from private.sesiones_otp where sesion_id=p_sesion;
    update private.desafios_otp set consumido_en=now() where sesion_id=p_sesion and consumido_en is null;
    return '{"ok":true}';
  end if;
  if p_accion in ('listar','aprobar','rechazar','revocar') then
    if not private.sir_mfa_valido(p_uid,p_sesion) or not exists(
      select 1 from public.usuarios_roles ur join public.roles r on r.id=ur.rol_id
      where ur.perfil_id=p_uid and r.nombre='ADMINISTRADOR' and r.activo
    ) or not exists(
      select 1 from public.usuarios_roles ur join public.roles_permisos rp on rp.rol_id=ur.rol_id
      join public.permisos p on p.id=rp.permiso_id where ur.perfil_id=p_uid and p.codigo='gestionar_usuarios'
    ) then return '{"error":"Solo un administrador con verificación completa puede gestionar identidades."}'; end if;
    if p_accion='listar' then
      return jsonb_build_object('identidades',(select coalesce(jsonb_agg(x),'[]') from (
        select a.perfil_id,a.correo,a.origen,a.estado,a.verificado_en,a.referencia,
          p.nombres,p.apellido_paterno,p.correo as correo_login
        from private.identidades_institucionales a join public.perfiles p on p.id=a.perfil_id
        order by a.creado_en desc limit 500) x));
    end if;
    v_destino := (p_datos->>'perfil_id')::uuid;
    if v_destino=p_uid then return '{"error":"La identidad propia requiere revisión independiente."}'; end if;
    v_ref := trim(p_datos->>'referencia');
    if coalesce(length(v_ref),0) < 10 or length(v_ref)>1000 then
      return '{"error":"Registra una referencia de comprobación de identidad (10 a 1000 caracteres)."}'; end if;
    perform pg_advisory_xact_lock(hashtextextended(v_destino::text,0));
    if p_accion='aprobar' then
      update private.identidades_institucionales set estado='aprobado',aprobado_en=now(),
        aprobado_por=p_uid,referencia=v_ref where perfil_id=v_destino and verificado_en is not null;
      if not found then return '{"error":"Primero debe verificarse el buzón institucional."}'; end if;
    elsif p_accion='rechazar' then
      update private.identidades_institucionales set estado='rechazado',aprobado_en=null,
        aprobado_por=p_uid,referencia=v_ref where perfil_id=v_destino;
    else
      -- Reasignación solo tras revisión: deja al usuario presentar y verificar otro buzón.
      delete from private.identidades_institucionales where perfil_id=v_destino;
    end if;
    delete from private.sesiones_otp where perfil_id=v_destino;
    update private.desafios_otp set consumido_en=now() where perfil_id=v_destino and consumido_en is null;
    insert into private.auditoria_identidad(actor_id,perfil_id,evento,referencia)
      values(p_uid,v_destino,p_accion,v_ref);
    return '{"ok":true}';
  end if;
  if not exists(select 1 from public.perfiles where id=p_uid and estado='activo') then
    return '{"error":"La cuenta está suspendida."}'; end if;
  if p_accion='proponer' then
    if i.perfil_id is not null then return '{"error":"El correo ya está fijado. Solicita su revisión al administrador."}'; end if;
    v_correo := lower(trim(p_datos->>'correo'));
    if v_correo is null or v_correo !~ '^[a-z0-9.!#$%&''*+/=?^_`{|}~-]+@upsjb[.]edu[.]pe$'
      or length(v_correo)>254 or v_correo ~ '(^[.]|[.][.]|[.]@)' then return '{"error":"Usa tu correo @upsjb.edu.pe."}'; end if;
    if exists(select 1 from auth.users where lower(email)=v_correo and id<>p_uid) then
      return '{"error":"Ese correo corresponde a otra cuenta. Contacta al administrador."}'; end if;
    begin
      insert into private.identidades_institucionales(perfil_id,correo,origen) values(p_uid,v_correo,'vinculacion');
    exception when unique_violation then return '{"error":"No se pudo solicitar la vinculación. Contacta al administrador."}'; end;
    insert into private.auditoria_identidad(actor_id,perfil_id,evento) values(p_uid,p_uid,'solicitar_vinculacion');
    return '{"ok":true}';
  end if;
  v_estado := private.sir_estado(p_uid,p_sesion);
  if p_accion='preparar' then
    if v_estado->>'paso' <> 'verificar' then return '{"error":"No corresponde enviar un código en este estado."}'; end if;
    if exists(select 1 from private.desafios_otp where perfil_id=p_uid and creado_en > now()-interval '60 seconds') then
      return '{"error":"Espera 60 segundos antes de reenviar."}'; end if;
    if (select count(*) from private.desafios_otp where perfil_id=p_uid and creado_en>now()-interval '1 hour') >= 6 then
      return '{"error":"Se alcanzó el límite de envíos por cuenta. Intenta más tarde."}'; end if;
    v_proposito := v_estado->>'proposito';
    update private.desafios_otp set consumido_en=now() where perfil_id=p_uid and sesion_id=p_sesion and consumido_en is null;
    insert into private.desafios_otp(id,perfil_id,sesion_id,correo,proposito,codigo_hash)
      values((p_datos->>'id')::uuid,p_uid,p_sesion,i.correo,v_proposito,p_datos->>'hash');
    -- El correo completo solo sale hacia la Edge Function con service_role.
    return jsonb_build_object('ok',true,'correo',i.correo,'proposito',v_proposito);
  elsif p_accion in ('enviado','cancelar') then
    update private.desafios_otp set enviado=(p_accion='enviado'),
      consumido_en=case when p_accion='cancelar' then now() else consumido_en end
    where id=(p_datos->>'id')::uuid and perfil_id=p_uid and sesion_id=p_sesion;
    return '{"ok":true}';
  elsif p_accion='desafio' then
    select * into d from private.desafios_otp where perfil_id=p_uid and sesion_id=p_sesion
      and consumido_en is null and enviado and expira_en>now() and intentos<5 order by creado_en desc limit 1;
    if d.id is null then return '{"error":"El código venció o fue bloqueado. Solicita otro."}'; end if;
    return jsonb_build_object('id',d.id,'correo',d.correo,'proposito',d.proposito);
  elsif p_accion='comprobar' then
    select * into d from private.desafios_otp where id=(p_datos->>'id')::uuid and perfil_id=p_uid
      and sesion_id=p_sesion and consumido_en is null for update;
    if d.id is null or not d.enviado or d.expira_en<=now() or d.intentos>=5 or d.correo is distinct from i.correo then
      return '{"error":"El código venció o fue bloqueado. Solicita otro."}'; end if;
    if d.codigo_hash is distinct from p_datos->>'hash' then
      update private.desafios_otp set intentos=intentos+1,
        consumido_en=case when intentos>=4 then now() end where id=d.id;
      insert into private.auditoria_identidad(actor_id,perfil_id,evento) values(p_uid,p_uid,'otp_incorrecto');
      return '{"error":"Código incorrecto. Máximo cinco intentos por código."}';
    end if;
    update private.desafios_otp set consumido_en=now() where id=d.id;
    if d.proposito='buzon' then
      update private.identidades_institucionales set verificado_en=now() where perfil_id=p_uid;
      insert into private.auditoria_identidad(actor_id,perfil_id,evento) values(p_uid,p_uid,'buzon_verificado');
    else
      if i.estado<>'aprobado' or i.verificado_en is null then return '{"error":"La identidad requiere aprobación."}'; end if;
      insert into private.sesiones_otp(sesion_id,perfil_id,correo) values(p_sesion,p_uid,i.correo)
        on conflict(sesion_id) do update set correo=excluded.correo,verificado_en=now(),expira_en=now()+interval '12 hours';
      insert into private.auditoria_identidad(actor_id,perfil_id,evento) values(p_uid,p_uid,'mfa_completado');
    end if;
    return '{"ok":true}';
  end if;
  return '{"error":"Operación no válida."}';
end;
$$;
revoke all on function public.sir_seguridad_operar(text,uuid,uuid,jsonb) from public, anon, authenticated;
grant execute on function public.sir_seguridad_operar(text,uuid,uuid,jsonb) to service_role;

-- La exigencia de OTP se activa solo después de configurar correo (0027).
commit;
