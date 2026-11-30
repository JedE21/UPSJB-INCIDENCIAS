# Informe final · auditoría, correcciones y despliegue de SIR-UPSJB

**Fecha:** 30 de noviembre de 2026
**Alcance:** cierre de Fase 2, corrección del menú lateral, auditoría técnica,
verificación responsive, revisión del OTP y publicación en Vercel.
**Producción:** <https://sir-upsjb.online/>

---

## A. Resumen ejecutivo

Se corrigieron los dos defectos funcionales detectados en la Fase 2:

1. **Menú lateral:** los títulos largos ya no se recortan con puntos suspensivos.
   Las etiquetas de módulo, los títulos de grupo y la identificación de sesión
   ocupan hasta dos líneas, con altura adaptable y alineación de iconos. El modo
   compacto conserva sus 76 px y sus tooltips, y el drawer móvil reutiliza el
   mismo comportamiento.
2. **Hidratación de React:** se eliminaron los desajustes de hidratación que
   aparecían en `/`, `/reportar`, `/seguimiento` e `/informacion` cuando el
   usuario tenía activada la preferencia `prefers-reduced-motion`. El origen eran
   ramas de render distintas entre servidor y cliente en `FadeIn` y en el lector
   QR. La solución mantiene el árbol estable y deja que la preferencia ajuste
   solo la duración.

Además se actualizaron dependencias con vulnerabilidades conocidas
(`next` 16.4.6, `sharp` 0.35.6, `source-map-js` corregido): `npm audit` pasa de
1 crítica + 2 altas a **0 vulnerabilidades**.

El OTP ya está implementado en dos pasos sobre Supabase Auth, pero **no puede
entregarse a la comunidad institucional con el servicio de correo integrado de
Supabase**. La plataforma solo entrega a miembros del equipo de la organización
y limita a 2 correos/hora por proyecto. Se documentó la limitación y no se
sustituyó por Resend ni por otro proveedor externo, conforme a la instrucción.
La migración `0027` sigue sin aplicarse.

**Estado final:** build de producción correcto, 53 comprobaciones automatizadas
aprobadas, matriz responsive de 63 combinaciones sin desbordamientos ni errores
de consola, y publicación verificada en el dominio de producción (ver §F).

---

## B. Correcciones realizadas

### B.1 Menú lateral

Archivo: `components/layout/panel-sidebar.tsx`.

- Etiquetas de módulo: de `truncate` (una línea con ellipsis) a
  `line-clamp-2` + `break-words` + `leading-snug`.
- Títulos de grupo: de `truncate` a dos líneas, con icono y chevron alineados al
  inicio (`items-start`) y altura variable.
- Identificación de sesión: el nombre admite dos líneas; el rol se mantiene en
  una línea.
- Cabecera del sidebar: “Panel administrativo” y equivalentes ya no se recortan.
- Pie institucional: la institución y la filial se muestran completas en dos
  líneas.
- Modo compacto sin cambios funcionales: ancho 76 px, iconos centrados y 15
  tooltips verificados.
- Drawer móvil: mismo componente, sin recortes; el panel se mantiene dentro del
  viewport.

### B.2 Responsive

Se ejecutó una matriz de **9 resoluciones × 7 vistas** (63 combinaciones) con
Chromium 1.65.1 en el build de producción, con `prefers-reduced-motion: reduce`
activo:

- 5 rutas públicas: `/`, `/login`, `/reportar`, `/seguimiento`, `/informacion`.
- Shell autenticado simulado en una ruta temporal (sin sesión real, eliminada
  antes del commit).
- Comprobaciones por combinación: `scrollWidth` vs `clientWidth`, elementos
  fuera del viewport, errores de consola y errores de página.
- Resultado: **0 desbordamientos horizontales, 0 errores de consola, 0 errores
  de página**.
- Modo compacto comprobado en 5 anchos ≥ 1024 px; drawer en los 4 anchos < 1024.

### B.3 Paneles internos (auditoría estática)

No se dispone de cuentas de prueba por rol. No se crearon cuentas ni se
modificaron usuarios. Se revisó el código y los contratos:

- **Guards de layout:** `exigirPanel("admin" | "tecnico" | "coordinador" |
  "usuario")` valida sesión, estado del perfil y panel; el ADMINISTRADOR
  conserva acceso transversal.
- **Proxy:** renueva la sesión con `getUser()`, exige sesión en `/admin`,
  `/coordinador`, `/tecnico`, `/mis-incidencias`, `/notificaciones`, `/perfil` y
  redirige a `/login?siguiente=…`. La decisión final la toman los layouts y RLS.
- **API:** `/api/admin/catalogos-incidencias` exige ADMINISTRADOR;
  `/api/diagnostico-perfil` exige sesión; la exportación CSV exige rol o permiso
  `ver_reportes`; el registro de lecturas QR resuelve el perfil en servidor.
- **Server Actions:** las operaciones de incidencias validan sesión, permiso y
  UUID; las RPC de atención revalidan rol y estado en PostgreSQL. Las acciones
  administrativas usan `exigirAdminConPermiso`.
- **Formularios:** validación de dominio, longitudes, UUID y formatos antes de
  llamar a la base de datos; errores traducidos a mensajes humanos.
- **QR:** formato validado en servidor, URL estable `/r/<codigo>`, registro de
  lectura con RPC y sin confiar en el cuerpo para la identidad.
- **Notificaciones y Realtime:** suscripción con RLS por usuario; la campana se
  monta solo con sesión.
- **Estados de carga/error:** componentes compartidos y mensajes controlados; no
  se observaron fugas de stack en las rutas públicas.

**Limitación:** no se recorrieron los paneles con sesiones reales de cada rol, ni
CRUD con datos reales, ni Realtime con dos navegadores. Ver §E.

### B.4 Autenticación y OTP

- Se conservan `signInWithOtp({ shouldCreateUser: false })`,
  `verifyOtp({ type: "email" })`, la restricción `@upsjb.edu.pe`, el código de
  6 dígitos, el enfriamiento de 45 s, el límite de 8 intentos/15 min, la
  resolución del rol desde BD y la protección de rutas.
- La plantilla `supabase/templates/otp-acceso.html` conserva `{{ .Token }}` y el
  branding institucional.
- **Hallazgo bloqueante:** el servicio de correo integrado de Supabase solo
  entrega a miembros del *Team* de la organización y permite 2 correos/hora. Un
  usuario `@upsjb.edu.pe` que exista en `auth.users` no está autorizado por ese
  hecho; la entrega falla con `email_address_not_authorized`.
- **No se integró Resend, SendGrid, SES ni otro proveedor.** Tampoco se
  configuraron credenciales SMTP inventadas.
- `0027_activar_identidad_otp.sql` queda preparada y **no se aplicó**.
- Las cuentas históricas con Gmail conservan el acceso por contraseña.
- Detalle y lista de comprobación: `docs/OTP-ACCESO.md`.

### B.5 Diseño y rendimiento

- Se conservó la paleta obsidiana/roja, tipografías Manrope/Inter, logotipo y
  fotografías institucionales existentes.
- No se añadieron dependencias pesadas (sin Three.js). La profundidad 3D sigue
  siendo CSS.
- `prefers-reduced-motion` se respeta en CSS y en los componentes de movimiento.
- Se corrigió la hidratación sin eliminar animaciones: `FadeIn` mantiene el mismo
  árbol SSR/cliente y el lector QR ya no ramifica `initial`, `whileHover` ni
  `whileTap` por la preferencia de movimiento.

### B.6 Seguridad

- `npm audit fix` actualizó Next.js a 16.4.6 y sharp a 0.35.6; **0
  vulnerabilidades** restantes (`npm audit --omit=dev`).
- `.env.local` sigue ignorado; no se versionaron secretos ni claves.
- Se añadieron a `.gitignore` los artefactos temporales de auditoría y el archivo
  de claves temporales.
- Recomendación pendiente (no aplicada, requiere panel de Supabase):
  desactivar el registro público nativo (`disable_signup`), ya que la aplicación
  crea cuentas solo por el flujo institucional y el panel administrativo.
- `/api/diagnostico-perfil` sigue existiendo (ruta heredada, protegida por
  sesión); devuelve solo datos del propio usuario, pero conviene retirarla en una
  limpieza posterior.
- `/api/qr/[codigo]/png` es público y cacheable; no expone datos, pero no tiene
  límite de peticiones. Uso previsto: impresión de QR.

---

## C. Resultados de pruebas

| Prueba | Comando / herramienta | Resultado | Evidencia | Observaciones |
|---|---|---|---|---|
| Typecheck | `npm run typecheck` | ✅ 0 errores | salida `tsc --noEmit` | Ejecutado tras todas las correcciones |
| Pruebas unitarias | `npm test` | ✅ 35/35 | `tests/pruebas_unitarias.mjs` | QR, IDs, filtros, CSV |
| Pruebas de autenticación y migraciones | `npm test` | ✅ 18/18 | `node --test` | OTP/HMAC, RLS, 0026/0027/0028, rollback |
| Build de producción | `npm run build` | ✅ | 75 rutas, `Compiled successfully` | Next 16.4.6; advertencia preexistente de `package-lock` fuera del repo |
| Linter | — | ⚠️ No ejecutado | — | El proyecto no tiene ESLint ni script `lint`; no se añadió configuración nueva |
| Auditoría de dependencias | `npm audit --omit=dev` | ✅ 0 vulnerabilidades | 1 crítica + 2 altas corregidas | `npm audit fix` sin `--force` |
| Matriz responsive | Playwright 1.65.1 | ✅ 63/63 | `docs/capturas-auditoria-final/resultados.json` | 9 resoluciones, 7 vistas, reduce-motion |
| Errores de consola | Playwright | ✅ 0 | mismo JSON | Incluye hidratación |
| Desbordamiento horizontal | Playwright | ✅ 0 px | mismo JSON | Documento y viewport |
| Sidebar compacto | Playwright | ✅ 76 px, 15 tooltips | capturas `panel-compacto-*` | 1280 y 1024 |
| Drawer móvil | Playwright | ✅ dentro del viewport | capturas `panel-drawer-*` | 768 y 390 |
| Smoke local | Playwright, 390×844 | ✅ 10/10, 0 errores | salida local | Incluye `/registro`, `/recuperar`, `/r/...`, `/admin`, `/tecnico/dashboard` |
| CI de GitHub Actions | workflow `CI` | ✅ success | run final sobre `2b91e26` | Falló dos veces por el chequeo Edge; corregido fijando Deno 2.9.6, caché y `--frozen` |
| Smoke de producción | Playwright, 1440 y 390 | ✅ 16/16, 0 errores | <https://sir-upsjb.online/> | 8 rutas públicas × 2 anchos, sin overflow ni consola |
| Redirect de rutas protegidas | proxy + layouts | ✅ 307 a login | producción | `/admin`, `/tecnico/dashboard`, `/mis-incidencias` |
| Entrega real de OTP | — | ❌ No verificada | — | Bloqueada por el correo integrado de Supabase |
| Paneles con cuentas reales | — | ❌ No ejecutado | — | Sin credenciales válidas por rol |

> Los resultados de la Fase 2 no se reutilizaron: todas las pruebas de esta tabla
> se volvieron a ejecutar después de los cambios finales.

---

## D. Resoluciones verificadas

Todas las resoluciones se probaron con las cinco rutas públicas y el shell del
panel. El resultado por resolución fue el mismo: **0 px de desbordamiento y 0
errores de consola**.

| Dispositivo | Resolución | Rutas públicas | Panel | Compacto | Drawer |
|---|---|---:|---:|---:|---:|
| Escritorio grande | 1920 × 1080 | ✅ | ✅ | ✅ | — |
| Laptop | 1366 × 768 | ✅ | ✅ | ✅ | — |
| Laptop pequeña | 1280 × 720 | ✅ | ✅ | ✅ | — |
| Tablet horizontal | 1024 × 768 | ✅ | ✅ | ✅ | — |
| Tablet vertical | 768 × 1024 | ✅ | ✅ | — | ✅ |
| Móvil grande | 430 × 932 | ✅ | ✅ | — | ✅ |
| Móvil estándar | 390 × 844 | ✅ | ✅ | — | ✅ |
| Móvil pequeño | 360 × 800 | ✅ | ✅ | — | ✅ |
| Móvil compacto | 360 × 640 | ✅ | ✅ | — | ✅ |

Criterios comprobados: sin scroll horizontal no intencionado, sin texto
importante cortado, botones dentro del área visible, formularios legibles,
tarjetas y tablas adaptadas, imágenes con proporción correcta y navegación
utilizable.

---

## E. Limitaciones pendientes

1. **Paneles autenticados no probados con cuentas reales.** No se dispone de
   credenciales válidas para administrador, coordinador, técnico y usuario. No se
   crearon cuentas ni se alteraron roles. La auditoría de paneles es estática y
   de contratos; debe completarse con sesiones reales.
2. **Entrega real de OTP no comprobada.** El servicio integrado de Supabase no
   entrega a `@upsjb.edu.pe` (solo al equipo de la organización, 2 correos/hora).
   Se requiere SMTP institucional o un Send Email Hook de la universidad. No se
   configuró ningún proveedor externo ni se inventaron credenciales.
3. **Migración `0027` no aplicada.** Activarla sin transporte de correo
   bloquearía los accesos actuales.
4. **Registro nativo de Supabase habilitado.** `disable_signup: false` en
   `/auth/v1/settings`; la app no lo usa, pero conviene desactivarlo desde el
   panel cuando el administrador lo confirme.
5. **Linter ausente.** No hay ESLint configurado; no se añadió para no alterar el
   alcance ni las dependencias del proyecto.
6. **Correo de recuperación de contraseña** depende del SMTP configurado en
   Supabase; no se probó una entrega real.
7. **CRUD, asignaciones, evidencias y Realtime** no se recorrieron con datos
   reales; las pruebas automatizadas cubren contratos y RLS en PGlite, no la
   operación completa en producción.
8. **Advertencia de build preexistente:** Next.js ignora `package-lock.json`
   porque el proyecto está anidado en una carpeta superior que también es un
   repositorio Git. No afecta al artefacto desplegado.

---

## F. Despliegue

| Elemento | Valor |
|---|---|
| Rama | `main` |
| Repositorio de publicación | `JedE21/UPSJB-INCIDENCIAS` (remoto `jede21`, rama seguida por `main`) |
| Commit de correcciones | `8d9d34b` — 157 archivos |
| Commits de CI | `dceed13` (lockfile) y `2b91e26` (Deno fijado + frozen) |
| Push | ✅ `c8bfa44..8d9d34b`, `8d9d34b..dceed13`, `f960ee4..2b91e26` sin errores |
| CI de GitHub Actions | ✅ `build: completed / success` sobre `2b91e26` |
| Build de Vercel | ✅ estado `Vercel: success` sobre `2b91e26`; dominio sirviendo HTTP 200 |
| URL de producción | <https://sir-upsjb.online/> |
| URL heredada | <https://sir-upsjb.vercel.app/> |

**Incidente de CI resuelto:** el primer run (#14) falló en el paso *Edge security
checks*. Se detectó que `deno.lock` se había generado antes de añadir
`@playwright/test` y se regeneró (`dceed13`), pero el fallo reapareció de forma
intermitente en un commit que solo tocaba documentación. El chequeo Edge pasaba
localmente con caché limpia y `--frozen`, por lo que el problema era la versión
flotante `v2.x` de Deno y la resolución de módulos remotos en el runner. Se fijó
**Deno 2.9.6**, se añadió caché de módulos y se ejecutan `deno check` y
`deno test` con `--frozen` (`2b91e26`). El workflow quedó en `success`. El build
de aplicación y las 53 pruebas ya habían pasado en todos los runs.

**Smoke de producción (30/11/2026):** 8 rutas públicas en 1440×900 y 390×844,
todas HTTP 200, sin desbordamiento horizontal y sin errores de consola. Las rutas
`/admin`, `/tecnico/dashboard` y `/mis-incidencias` responden 307 hacia
`/login?siguiente=…` sin sesión. El commit que contiene esta versión actualizada
del informe se publica a continuación sobre la misma rama.

### Condiciones de publicación

- Build correcto: ✅
- Sin errores críticos de compilación: ✅
- Pruebas automatizadas críticas aprobadas: ✅ (53/53)
- Sin vulnerabilidades graves introducidas: ✅ (0 en `npm audit`)
- Sin secretos expuestos: ✅ (`.env.local` ignorado; sin claves en el diff)
- Rutas públicas funcionando: ✅ (local y producción)
- Correcciones visuales principales verificadas: ✅
- Limitaciones de cuentas y SMTP documentadas: ✅

---

## G. Capturas

Directorio: `docs/capturas-auditoria-final/` (22 capturas PNG + `resultados.json`).

| Vista | Archivos |
|---|---|
| Landing | `landing-1920-escritorio.png`, `landing-1024-tablet-horizontal.png`, `landing-390-movil-estandar.png` |
| Login | `login-1366-laptop.png`, `login-768-tablet-vertical.png`, `login-390-movil-estandar.png` |
| Reportar | `reportar-1280-laptop-pequena.png`, `reportar-390-movil-estandar.png` |
| Seguimiento | `seguimiento-1280-laptop-pequena.png`, `seguimiento-360-movil-pequeno.png` |
| Información | `informacion-1366-laptop.png`, `informacion-768-tablet-vertical.png`, `informacion-360x640-movil-compacto.png` |
| Panel (shell) | `panel-1920-escritorio.png`, `panel-1280-laptop-pequena.png`, `panel-1024-tablet-horizontal.png`, `panel-768-tablet-vertical.png`, `panel-390-movil-estandar.png` |
| Panel compacto | `panel-compacto-1280-laptop-pequena.png`, `panel-compacto-1024-tablet-horizontal.png` |
| Drawer móvil | `panel-drawer-768-tablet-vertical.png`, `panel-drawer-390-movil-estandar.png` |

Las capturas del panel se obtuvieron con una ruta temporal de verificación sin
sesión, eliminada antes del commit; no contienen datos reales ni credenciales.

---

## H. Recomendaciones

1. **Resolver el transporte de correo institucional:** configurar el SMTP de la
   UPSJB en Supabase Auth (o un Send Email Hook institucional), verificar
   SPF/DKIM y ejecutar la lista de comprobación de `docs/OTP-ACCESO.md` con un
   buzón `@upsjb.edu.pe` de ensayo autorizado.
2. **Configurar la plantilla y el OTP en Supabase:** pegar
   `supabase/templates/otp-acceso.html`, fijar `Email OTP Length = 6` y
   `Email OTP Expiration = 300`. Confirmar que el cuerpo conserva `{{ .Token }}`.
3. **Desactivar el registro nativo de Supabase** (`disable_signup`) cuando el
   administrador confirme que el alta solo ocurre por el registro institucional y
   el panel admin.
4. **Completar la validación por roles** con cuentas reales: login, dashboards,
   CRUD, asignación, atención técnica, notificaciones Realtime, evidencias, CSV y
   auditoría. Usar `docs/MATRIZ-PRUEBAS.md`.
5. **Aplicar `0027` solo después** de validar la entrega real de códigos y en una
   ventana coordinada; probar primero el rollback
   `supabase/rollback/0026_identidad_otp.sql` en una copia.
6. **Retirar `/api/diagnostico-perfil`** en una limpieza posterior y evaluar un
   límite de peticiones para `/api/qr/[codigo]/png`.
7. **Configurar backups/PITR y monitoreo** en Supabase y Vercel; revisar
   periódicamente logs de Auth y API.
8. **Mantener el dominio y `NEXT_PUBLIC_SITE_URL`** sincronizados con las Redirect
   URLs de Supabase al cambiar de dominio.

---

*Informe generado tras ejecutar las verificaciones sobre el build de producción
local. Las afirmaciones de entrega de correo y de operación con sesiones reales
quedan explícitamente fuera de lo verificado.*
