# Autenticación institucional — SIR UPSJB

> **Nota de vigencia (30/11/2026).** Este documento describe el sistema MFA
> propio (0026/0027) y su adaptador de correo. Ese sistema está **inactivo**:
> 0027 no se aplicó. El acceso por código de seis dígitos que usa hoy el login
> se apoya **únicamente en Supabase Auth** (`signInWithOtp` +
> `verifyOtp({ type: "email" })`) y **no integra Resend ni otro proveedor**. Ver
> `docs/OTP-ACCESO.md`, incluida la restricción del correo integrado de Supabase.

Estado comprobado el **4 de noviembre de 2026**, zona America/Lima.

La implementación está preparada y desplegada en un URL de revisión de Vercel.
Supabase tiene la estructura nueva y el servicio de seguridad activo. **La
activación obligatoria de OTP y el cambio del dominio principal están pendientes
de la credencial real del proveedor de correo y de un remitente verificado.**
No se simula el envío ni se concede acceso por omitir el segundo factor.

## Proyecto y despliegues

- Supabase autorizado: `uwagkptyvwdhpesphcxk` — Incidencias UPSJB.
- API: `https://uwagkptyvwdhpesphcxk.supabase.co`.
- Backend: `/functions/v1/seguridad-institucional`, ACTIVE, versión 3.
- Revisión Vercel: https://sir-upsjb-8ksucvka7-jede21s-projects.vercel.app
  (`dpl_3XFWQqpKVJAGceUnmTjjUW8TRDks`, READY, protección de Vercel).
- Dominio principal: https://sir-upsjb.vercel.app — conserva el despliegue
  anterior para mantener el acceso vigente mientras se termina el correo.

Se contrastaron el URL de `.env.local`, el enlace de Supabase y las variables
Production de Vercel: todos apuntan al mismo proyecto de incidencias. La conexión
MCP también está limitada a esa referencia y fue autenticada por OAuth. Se usó la
interfaz pública local de Codex para cargar esa conexión y llamar sus herramientas;
no fue necesario pedir otro inicio de sesión de la CLI.

## Diagnóstico de arquitectura

El proyecto existente utiliza Next.js 16 App Router, React 19, TypeScript,
Tailwind, Supabase Auth, PostgreSQL con RLS y Vercel. Las contraseñas permanecen
exclusivamente en Auth. `perfiles` se relaciona 1:1 con `auth.users`; la asignación
de roles y permisos está en `roles`, `usuarios_roles`, `permisos` y
`roles_permisos`. Ya existe `ESTUDIANTE` y el trigger `register_new_user` lo asigna.

La revisión real encontró **7 cuentas, 6 con Gmail**, 107 funciones en los esquemas
público/privado inspeccionados y 377 columnas. Había cambios manuales de producción
que no aparecían en el historial después de 0012, incluida una función push. Por
ello **no se reaplicaron las migraciones antiguas ni se sustituyeron esas funciones
por versiones del repositorio**. El rol SUPERVISOR existente tampoco se eliminó.

El login anterior concedía acceso tras la contraseña. Se prepararon nuevas guardas
de servidor, políticas RLS restrictivas y protección de RPC SECURITY DEFINER.
No se encontró un padrón institucional autorizado, por lo que las altas y
vinculaciones requieren revisión administrativa documentada.

## Comportamiento implementado

- Registro público con nombres y apellidos, correo exacto `@upsjb.edu.pe`,
  contraseña y confirmación. El servidor fija ESTUDIANTE; ignora roles del cliente.
- Las cuentas Gmail conservan su correo de login, contraseña, roles e historial.
  Tras el primer factor presentan un correo institucional, que queda fijado y
  sujeto a verificación del buzón y aprobación de correspondencia de identidad.
- El correo institucional es único y no puede corresponder al login de otra cuenta.
  Verificar el buzón no aprueba por sí solo la identidad ni la condición estudiantil.
- El administrador crea técnicos y gestiona roles, suspensión y revisiones. Las
  acciones y la Edge Function vuelven a comprobar MFA, rol y permiso efectivo.
- Tras la aprobación se exige un **nuevo** OTP de acceso. Todas las categorías,
  incluidos administradores, están comprendidas en la activación 0027.
- Hasta completar OTP se bloquean paneles, datos privados, operaciones y accesos
  directos a PostgREST/Storage. Los RPC SQL/PLpgSQL también reciben guardas.
- Se conservan recuperación de contraseña, QR y funcionalidades existentes.
  El callback de acceso tampoco concede un panel sin verificación.

Pantallas nuevas: `/registro` y `/verificar` (vinculación, buzón, estado pendiente
y OTP). El login conserva recuperación y añade «¿Eres estudiante nuevo? Crear
cuenta». Se reutilizan tarjetas, campos, botones y estilos del proyecto.

## Seguridad del OTP y del transporte

El código tiene seis dígitos y se genera con Web Crypto, usando rechazo de sesgo
modular. Caduca en cinco minutos, es de un uso, admite cinco errores y permite
reenviar después de 60 segundos. Un reenvío invalida el anterior. Se guarda solo
HMAC-SHA256 ligado a desafío, usuario y sesión; nunca el código en texto plano.
La clave HMAC se deriva del secreto nativo de Supabase Edge, fuera de PostgreSQL.
Rotar ese secreto invalida los desafíos pendientes.

Los bloqueos transaccionales por cuenta y `FOR UPDATE` serializan las operaciones.
Límites: seis envíos/hora/cuenta, 20/hora/origen, 30 intentos/hora/cuenta,
120 operaciones/hora/cuenta/origen y cinco registros/hora/origen. Se conserva
solo HMAC del origen obtenido del header que Vercel sobrescribe. En ausencia del
header se usa un origen compartido restringido.

Next.js firma el cuerpo exacto con **Ed25519** y un timestamp válido por 60 segundos.
La clave privada se deriva de `SIR_BACKEND_SECRET`, que reside solo en Vercel.
La Edge Function recibe únicamente la clave pública versionada. Después valida
el JWT del usuario con Auth y el `session_id` real contra `auth.sessions`.
La autorización OTP dura hasta 12 horas por sesión y requiere perfil activo e
identidad aprobada/verificada. Logout, suspensión, rechazo y revocación la retiran.

El código usa un control MFA propio; no afirma elevar el `aal2` nativo de Supabase.
El destinatario sale exclusivamente de la identidad fijada en PostgreSQL.
La credencial de correo se obtiene del entorno de Vercel y viaja por HTTPS en el
cuerpo privado firmado hacia Edge, que ejecuta el envío. No llega al navegador,
no se persiste en BD y no se registra en logs. No registrar cuerpos de estas
peticiones en sistemas de observabilidad.

## Migraciones y estado de producción

| Archivo | Finalidad | Estado |
| --- | --- | --- |
| `supabase/repairs/compatibilidad_historial_migraciones.sql` | Corrige el formato del historial conservando SQL y metadatos | Aplicado |
| `supabase/migrations/0026_identidad_otp.sql` | Tablas privadas, desafíos, auditoría y RPC | Aplicado |
| `supabase/migrations/0028_control_activacion_registro.sql` | Mantiene cerrado el registro hasta que existan las guardas 0027 | Aplicado |
| `supabase/migrations/0027_activar_identidad_otp.sql` | Activa triggers de alta, RLS restrictiva y guardas de funciones | **Pendiente del correo** |

0028 depende de 0026 y puede prepararse antes de 0027. La puerta de registro se
abre solamente al comprobar los triggers y políticas reales de 0027; no depende
de un parámetro del navegador. Mientras tanto, la nueva API rechaza registros.

El historial antiguo tenía `statements` como JSONB escalar. El MCP requiere
`text[]`; el primer intento se revirtió completamente por esa incompatibilidad.
La reparación guardó los **13 registros originales** en
`private.sir_historial_migraciones_antes_20261104`, convirtió el SQL a elementos
de texto y comprobó igualdad de todas las filas y sus metadatos. No eliminó
versiones ni registros. Las nuevas operaciones quedan registradas por el MCP.

Se comprobó que la huella de correos/contraseñas de las 7 cuentas coincide con la
previa y que las 107 funciones anteriores conservan sus definiciones. No se han
modificado usuarios, contraseñas, correos ni asignaciones históricas. Las nuevas
tablas están en esquema privado y sus privilegios directos están revocados.

0027 guarda las definiciones exactas que modifica en
`private.sir_funciones_antes_0026`; en el esquema real son 47 funciones. La
reversión está en `supabase/rollback/0026_identidad_otp.sql`, que también admite
la etapa preparatoria y conserva auditoría/identidades. No ejecutar de nuevo
0026/0028 si ya existen: utilizar sus registros de migración o una migración de avance.

## Variables y configuración pendiente

| Variable | Ubicación | Estado/uso |
| --- | --- | --- |
| `SIR_BACKEND_SECRET` | Vercel Production, Secret | Configurado; secreto aleatorio de 32 bytes o más |
| `RESEND_API_KEY` | Vercel Production, Secret | **Falta credencial real** si Resend es el proveedor aprobado |
| `OTP_REMITENTE` | Vercel Production | **Falta remitente de dominio verificado** |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Supabase Edge, nativas | Comprobadas; no copiarlas a Vercel o al frontend |
| Variables `NEXT_PUBLIC_SUPABASE_*` | Vercel, existentes | Conservadas y comprobadas contra incidencias |

El usuario confirmó un proveedor aprobado, pero todavía no indicó cuál ni su
configuración. Se preparó el adaptador de Resend; si es otro, adaptar el transporte
antes de activar. No se asume SMTP de la universidad. El SMTP de recuperación de
Supabase es independiente y conserva su configuración actual.

Se puede completar `RESEND_API_KEY` y `OTP_REMITENTE` en el archivo local ignorado
`.env.supabase-secrets.local` (nombre conservado por continuidad). Esos campos se
instalarán en **Vercel**, no requieren copiarse a Supabase. Los valores antiguos
`SIR_BACKEND_SECRET`/`OTP_HMAC_SECRET` de ese archivo no se usan como secretos Edge.
No pegar credenciales en el chat ni registrarlas en archivos versionados.

`python scripts/configurar-correo-vercel.py --configurar-vercel` valida los
campos, comprueba que Vercel sea el proyecto SIR, actualiza el entorno local y
envía los valores por stdin como Secrets. No muestra credenciales. La opción
`--actualizar-existentes` sirve únicamente para una actualización intencional.

`node scripts/preparar-clave-publica-backend.mjs` genera la clave pública a partir
del secreto local correspondiente al de Vercel. Si se rota el secreto, actualizar
la clave pública y redesplegar Edge/Next coordinadamente. No se requieren secretos
custom adicionales en Supabase Edge.

## Activación final pendiente

1. Configurar proveedor aprobado, credencial y remitente verificado. Publicar sus
   variables en Vercel y redesplegar la revisión con el mismo proyecto.
2. Probar entrega real con una cuenta institucional de ensayo autorizada. No se ha
   enviado correo real ni creado una persona de prueba en producción.
3. En una ventana coordinada aplicar 0027 y desplegar la versión actualizada de
   `crear-usuario`. No reaplicar 0013–0025 sobre las funciones manuales de producción.
4. El administrador existente inicia sesión con sus credenciales, presenta su
   correo institucional y verifica el buzón. Un operador autorizado comprueba la
   correspondencia de identidad de forma independiente y completa UUID/referencia
   en `supabase/bootstrap/0026_primer_administrador.sql`.
5. El script de bootstrap exige un administrador activo existente, buzón verificado
   y ausencia de otro administrador aprobado. No asigna roles ni omite OTP. Después
   el administrador completa un código nuevo de acceso y revisa las demás cuentas
   desde `/admin/usuarios`.
6. Completar las 18 pruebas solicitadas con envío real y al menos dos conexiones
   simultáneas a PostgreSQL. Promover en Vercel al dominio principal tras validar.

El control obligatorio no se habilita con el correo sin configurar: bloquearía
los accesos actuales. Ningún estudiante se activa solo por poseer el buzón. Toda
aprobación exige una referencia de la fuente autorizada o revisión administrativa.

## Pruebas y límites

- `npm test`: **53** comprobaciones aprobadas: 35 existentes, 16 de autenticación
  y dos de reparación del historial.
- `deno test --allow-env --allow-net supabase/functions/tests/seguridad_test.ts`:
  **9** pruebas aprobadas sobre los handlers reales con servicios externos simulados.
- TypeScript, comprobación Deno y `npm run build`: aprobados.
- Copia PostgreSQL/PGlite con las **107 funciones y 377 columnas reales**: 0026,
  0028, 0027 y reversión comprobadas; restauración exacta de funciones.
- Supabase real: servicio ACTIVE; firma Ed25519, secreto nativo, RPC y referencia
  de incidencias verificados por `node scripts/verificar-backend-otp.mjs`.
- Petición no firmada: HTTP 403. RPC de estado sin usuario: HTTP 401/42501.
- Vercel revisión: login/registro HTTP 200; admin/verificación sin sesión HTTP 307
  al login. Dominio actual HTTP 200 y sin cambio de alias.

PGlite serializa una conexión: sus peticiones simultáneas no sustituyen una prueba
real de contención entre dos conexiones PostgreSQL. La entrega de correo, los
flujos completos de GoTrue y la inspección visual siguen pendientes. El navegador
de automatización no estuvo disponible y el control nativo se detuvo al no poder
validar la URL; no se insistió en esa vía.

El asesor de seguridad devolvió cuatro avisos que requieren revisión independiente:
[search_path de funciones anteriores](https://supabase.com/docs/guides/database/database-linter?lint=0011_function_search_path_mutable),
[funciones SECURITY DEFINER ejecutables por anon](https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable),
[funciones ejecutables por authenticated](https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable) y
[protección de contraseñas filtradas](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection).
Parte de los permisos de funciones auxiliares es intencional; no revocarlos en
bloque porque rompería QR/RLS. Ninguna de las nuevas funciones usa search_path mutable.

## Archivos principales

`lib/auth/{actions,session,mfa,institucional,acciones-seguridad,seguridad-backend}.ts`,
`lib/auth/firma-servidor.mjs`, `proxy.ts`, `app/{login,registro,verificar}`,
`app/auth/callback/route.ts`, formularios de autenticación y revisión administrativa,
`app/admin/usuarios/page.tsx`, `lib/admin/crear-usuario-panel.ts`, las dos Edge
Functions y sus módulos `_shared`, migraciones/reparación/bootstrap/rollback,
`.env.example`, `supabase/config.toml`, CI, pruebas y los scripts de configuración
y verificación. Se conservaron los cambios locales previos del usuario.

No se actualizó el consolidado `aplicar_migraciones_supabase.sql`, que ya tenía
cambios locales. Las migraciones incrementales y este informe son la referencia.

Referencias técnicas: [MFA de Supabase](https://supabase.com/docs/guides/auth/auth-mfa),
[sesiones](https://supabase.com/docs/guides/auth/sessions),
[Resend](https://resend.com/docs/api-reference/emails/send-email),
[headers Vercel](https://vercel.com/docs/headers/request-headers#x-vercel-forwarded-for),
[Web Crypto Deno](https://docs.deno.com/api/web/crypto/).
