-- ============================================================================
-- SIR-UPSJB · 0030_credenciales_prueba.sql
-- Credenciales de prueba por rol — Sistema SIR INCIDENCIAS (UPSJB)
-- Ejecutar en: Supabase Dashboard → SQL Editor
-- ============================================================================

DO $$
DECLARE v_admin_id UUID := NULL;
BEGIN
  -- ADMINISTRADOR
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'admin@sirupsjb.pe') THEN
    INSERT INTO auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, app_metadata, user_metadata, created_at, updated_at)
    VALUES ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'admin@sirupsjb.pe', crypt('AdminTest123!', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{}', '{"nombres":"Administrador","apellido_paterno":"Prueba"}', NOW(), NOW());
  END IF;
  UPDATE auth.users SET encrypted_password = crypt('AdminTest123!', gen_salt('bf')) WHERE email = 'admin@sirupsjb.pe';
  SELECT id INTO v_admin_id FROM auth.users WHERE email = 'admin@sirupsjb.pe';

  -- COORDINADOR
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'coordinador@sirupsjb.pe') THEN
    INSERT INTO auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, app_metadata, user_metadata, created_at, updated_at)
    VALUES ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'coordinador@sirupsjb.pe', crypt('CoorTest123!', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{}', '{"nombres":"María","apellido_paterno":"García"}', NOW(), NOW());
  END IF;
  UPDATE auth.users SET encrypted_password = crypt('CoorTest123!', gen_salt('bf')) WHERE email = 'coordinador@sirupsjb.pe';

  -- TECNICO
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'tecnico@sirupsjb.pe') THEN
    INSERT INTO auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, app_metadata, user_metadata, created_at, updated_at)
    VALUES ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'tecnico@sirupsjb.pe', crypt('TecTest123!', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{}', '{"nombres":"Carlos","apellido_paterno":"Mendoza"}', NOW(), NOW());
  END IF;
  UPDATE auth.users SET encrypted_password = crypt('TecTest123!', gen_salt('bf')) WHERE email = 'tecnico@sirupsjb.pe';

  -- DOCENTE
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'docente@sirupsjb.pe') THEN
    INSERT INTO auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, app_metadata, user_metadata, created_at, updated_at)
    VALUES ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'docente@sirupsjb.pe', crypt('DocTest123!', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{}', '{"nombres":"Ana","apellido_paterno":"Quispe"}', NOW(), NOW());
  END IF;
  UPDATE auth.users SET encrypted_password = crypt('DocTest123!', gen_salt('bf')) WHERE email = 'docente@sirupsjb.pe';

  -- ESTUDIANTE
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'estudiante@sirupsjb.pe') THEN
    INSERT INTO auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, app_metadata, user_metadata, created_at, updated_at)
    VALUES ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'estudiante@sirupsjb.pe', crypt('EstTest123!', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{}', '{"nombres":"Jorge","apellido_paterno":"Vargas"}', NOW(), NOW());
  END IF;
  UPDATE auth.users SET encrypted_password = crypt('EstTest123!', gen_salt('bf')) WHERE email = 'estudiante@sirupsjb.pe';

  -- ADMINISTRATIVO
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'administra@sirupsjb.pe') THEN
    INSERT INTO auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, app_metadata, user_metadata, created_at, updated_at)
    VALUES ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'administra@sirupsjb.pe', crypt('AdmTest123!', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{}', '{"nombres":"Lucía","apellido_paterno":"Flores"}', NOW(), NOW());
  END IF;
  UPDATE auth.users SET encrypted_password = crypt('AdmTest123!', gen_salt('bf')) WHERE email = 'administra@sirupsjb.pe';
END $$;

INSERT INTO public.usuarios_roles (perfil_id, rol_id, asignado_por, asignado_en)
SELECT u.id, r.id, (SELECT id FROM auth.users WHERE email = 'admin@sirupsjb.pe'), NOW()
FROM auth.users u
JOIN public.roles r ON (
  (u.email = 'admin@sirupsjb.pe'             AND r.nombre = 'ADMINISTRADOR') OR
  (u.email = 'coordinador@sirupsjb.pe'        AND r.nombre = 'COORDINADOR') OR
  (u.email = 'tecnico@sirupsjb.pe'            AND r.nombre = 'TECNICO')     OR
  (u.email = 'docente@sirupsjb.pe'            AND r.nombre = 'DOCENTE')     OR
  (u.email = 'estudiante@sirupsjb.pe'         AND r.nombre = 'ESTUDIANTE')  OR
  (u.email = 'administra@sirupsjb.pe'         AND r.nombre = 'ADMINISTRATIVO')
) ON CONFLICT (perfil_id, rol_id) DO NOTHING;

INSERT INTO public.perfiles (id, nombres, apellido_paterno, correo, estado, creado_en)
VALUES
  ((SELECT id FROM auth.users WHERE email='admin@sirupsjb.pe'),            'Administrador', 'Prueba',      'admin@sirupsjb.pe', 'activo', NOW()),
  ((SELECT id FROM auth.users WHERE email='coordinador@sirupsjb.pe'),      'María',         'García',      'coordinador@sirupsjb.pe', 'activo', NOW()),
  ((SELECT id FROM auth.users WHERE email='tecnico@sirupsjb.pe'),          'Carlos',        'Mendoza',     'tecnico@sirupsjb.pe', 'activo', NOW()),
  ((SELECT id FROM auth.users WHERE email='docente@sirupsjb.pe'),          'Ana',           'Quispe',      'docente@sirupsjb.pe', 'activo', NOW()),
  ((SELECT id FROM auth.users WHERE email='estudiante@sirupsjb.pe'),       'Jorge',         'Vargas',      'estudiante@sirupsjb.pe', 'activo', NOW()),
  ((SELECT id FROM auth.users WHERE email='administra@sirupsjb.pe'),       'Lucía',         'Flores',      'administra@sirupsjb.pe', 'activo', NOW())
ON CONFLICT (id) DO UPDATE SET nombres = EXCLUDED.nombres, apellido_paterno = EXCLUDED.apellido_paterno, estado = 'activo', actualizado_en = NOW();

DO $$
DECLARE rec RECORD;
BEGIN
  FOR rec IN SELECT id FROM auth.users WHERE email LIKE '%@sirupsjb.pe' LOOP
    PERFORM public.sincronizar_roles_auth(rec.id);
  END LOOP;
END $$;

SELECT u.email AS correo, p.nombres || ' ' || p.apellido_paterno AS nombre, STRING_AGG(r.nombre, ', ') AS roles
FROM auth.users u
JOIN public.perfiles p ON p.id = u.id
LEFT JOIN public.usuarios_roles ur ON ur.perfil_id = u.id
LEFT JOIN public.roles r ON r.id = ur.rol_id AND r.activo
WHERE u.email LIKE '%@sirupsjb.pe'
GROUP BY u.email, p.nombres, p.apellido_paterno
ORDER BY u.email;
