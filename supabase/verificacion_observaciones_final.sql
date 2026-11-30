-- ============================================================================
-- VERIFICACIÓN FINAL DE OBSERVACIONES - SIR-UPSJB
-- Ejecutar en Supabase SQL Editor: https://supabase.com/dashboard -> SQL Editor
-- ============================================================================

-- ----------------------------------------------------------------------------
-- F2: Verificar estado de INC-2026-000010 (Incidente bloqueado)
-- ----------------------------------------------------------------------------
SELECT 
  i.codigo as incidente,
  e.nombre as estado_actual,
  ia.activa as asignacion_activa,
  COALESCE(p.codigo_usuario, 'Sin asignar') as tecnico_asignado,
  p.nombres || ' ' || p.apellido_paterno as nombre_tecnico
FROM incidencias i 
LEFT JOIN estados_incidencia e ON i.estado_id = e.id 
LEFT JOIN incidencia_asignaciones ia ON i.id = ia.incidencia_id AND ia.activa = true 
LEFT JOIN tecnicos t ON ia.tecnico_id = t.id 
LEFT JOIN perfiles p ON t.id = p.id
WHERE i.codigo = 'INC-2026-000010';

-- ----------------------------------------------------------------------------
-- Si no hay asignación activa, crearla manualmente:
-- ----------------------------------------------------------------------------
/*
INSERT INTO incidencia_asignaciones (incidencia_id, tecnico_id, activo, asignado_por)
SELECT 
  i.id as incidencia_id,
  t.id as tecnico_id,
  true as activa,
  (SELECT id FROM perfiles WHERE codigo_usuario = 'ADMIN') as asignado_por
FROM incidencias i
JOIN tecnicos t ON t.codigo_usuario = 'TEC-002'
WHERE i.codigo = 'INC-2026-000010'
AND NOT EXISTS (
  SELECT 1 FROM incidencia_asignaciones ia 
  WHERE ia.incidencia_id = i.id AND ia.activa = true
);
*/

-- ----------------------------------------------------------------------------
-- F6: Verificar si existe la RPC sir_estado_mfa para MFA
-- ----------------------------------------------------------------------------
SELECT 
  'sir_estado_mfa' as rpc_name,
  EXISTS(SELECT 1 FROM pg_proc WHERE proname = 'sir_estado_mfa') as exists,
  'Debería estar desplegada para MFA funcionar' as recomendacion;

-- Si no existe, aplicar migración:
-- Check if migration file exists: supabase/migrations/0027_activar_identidad_otp.sql

-- ----------------------------------------------------------------------------
-- F11: Verificar acuerdos de nivel de servicio (SLA)
-- ----------------------------------------------------------------------------
SELECT 
  prioridad,
  horas_respuesta,
  horas_resolucion,
  CASE WHEN activo THEN 'Activo' ELSE 'Inactivo' END as estado
FROM acuerdos_nivel_servicio
ORDER BY 
  CASE prioridad 
    WHEN 'Crítica' THEN 1
    WHEN 'Alta' THEN 2
    WHEN 'Media' THEN 3
    WHEN 'Baja' THEN 4
  END;

-- Si no hay acuerdos, crearlos:
-- INSERT INTO acuerdos_nivel_servicio (prioridad, horas_respuesta, horas_resolucion, activo)
-- VALUES 
--   ('Crítica', 8, 48, true),
--   ('Alta', 48, 240, true),
--   ('Media', 240, 720, true),
--   ('Baja', 720, 1440, true);

-- ----------------------------------------------------------------------------
-- F7: Verificar que SUPERVISOR fue eliminado
-- ----------------------------------------------------------------------------
SELECT 
  COUNT(*) as cantidad_supervisores,
  CASE 
    WHEN COUNT(*) = 0 THEN 'CORRECTO: SUPERVISOR eliminado'
    ELSE 'ERROR: SUPERVISOR aún existe'
  END as estado
FROM roles 
WHERE nombre = 'SUPERVISOR';

-- Si existe, eliminar manualmente:
-- DELETE FROM roles WHERE nombre = 'SUPERVISOR';

-- ----------------------------------------------------------------------------
-- RESUMEN FINAL
-- ----------------------------------------------------------------------------
SELECT 
  (SELECT COUNT(*) FROM roles WHERE nombre = 'SUPERVISOR') as supervisores_existentes,
  (SELECT COUNT(*) FROM acuerdos_nivel_servicio WHERE activo = true) as acuerdos_sla,
  (SELECT EXISTS(SELECT 1 FROM pg_proc WHERE proname = 'sir_estado_mfa')) as rpc_mfa_disponible,
  'Verificar resultados y aplicar correcciones manualmente si es necesario' as siguiente_paso;