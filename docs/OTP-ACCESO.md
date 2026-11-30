# Acceso por código OTP · Supabase Auth

Estado a **30 de noviembre de 2026**. Implementación de código terminada. La
entrega real de correos **no está operativa** por una restricción de la
plataforma, no por un defecto de la aplicación.

## 1. Qué estaba roto y qué se corrigió

`lib/auth/actions.ts` llamaba a `supabase.auth.signInWithOtp()` y acto seguido
redirigía al panel **sin verificar el código**. No existía `verifyOtp`, no había
pantalla para introducir el código y el alta automática estaba permitida
(`shouldCreateUser: true`). El correo usaba la plantilla de *Magic Link*, que
muestra un enlace y no un código.

Implementación actual:

- `solicitarCodigoOTP` valida el dominio `@upsjb.edu.pe`, aplica un enfriamiento
  de 45 s y llama a `signInWithOtp({ shouldCreateUser: false })`.
- `verificarCodigoOTP` exige 6 dígitos, limita a 8 intentos por ventana de
  15 minutos, llama a `verifyOtp({ type: "email" })`, resuelve el rol desde la
  base de datos y devuelve el home del panel correspondiente.
- Formulario de dos pasos con 6 casillas, pegado/teclado, correo enmascarado,
  cuenta regresiva, reenvío y confirmación visual.
- La contraseña se conserva como método alternativo para las cuentas históricas
  con correo Gmail (no se elimina ningún acceso existente).
- El flujo usa **exclusivamente Supabase Auth**: no hay Resend, SendGrid, SES ni
  otro proveedor integrado en esta ruta.

## 2. Restricción que impide usar solo el correo integrado de Supabase

Supabase ofrece un servicio de correo integrado para probar Auth. **No sirve
para producción** y, en este caso, no puede entregar códigos a la comunidad
institucional:

1. **Solo entrega a miembros del equipo de la organización.** Salvo que se
   configure un SMTP propio, Supabase Auth rechaza cualquier destinatario que no
   pertenezca al *Team* de la organización con el error
   `Email address not authorized` (`email_address_not_authorized`). Un usuario
   que exista en `auth.users` con `@upsjb.edu.pe` **no** está autorizado por ese
   solo hecho.
2. **Límite de 2 correos por hora por proyecto.** No es configurable con el
   servicio integrado; solo se eleva al configurar SMTP propio o un Send Email
   Hook.
3. Sin garantía de entrega ni de disponibilidad; Supabase lo describe como
   *best-effort* y no destinado a producción.

Consecuencia: **es imposible cumplir el objetivo con el servicio integrado
únicamente**. La única forma de que el correo institucional reciba el código sin
usar un proveedor externo es configurar el **SMTP institucional** de la UPSJB en
Supabase Auth (o un *Send Email Hook* contra la infraestructura de correo de la
universidad). Ambas opciones envían el correo desde Supabase Auth, pero requieren
credenciales y autorización que no están en el repositorio.

No se configuró ningún proveedor externo ni se inventaron credenciales.

Referencias:

- <https://supabase.com/docs/guides/auth/auth-smtp>
- <https://supabase.com/docs/guides/auth/testing-auth-flows>
- <https://supabase.com/docs/guides/auth/rate-limits>

## 3. Configuración obligatoria en Supabase Dashboard

Proyecto: `uwagkptyvwdhpesphcxk`.

### 3.1 Plantilla con el token

1. **Authentication → Emails → Magic Link** (Supabase usa esta plantilla también
   para el OTP por correo).
2. Pegar el contenido de `supabase/templates/otp-acceso.html`.
3. Asunto: `SIR-UPSJB · Tu código de acceso es {{ .Token }}`.
4. Confirmar que contiene `{{ .Token }}`. Si solo queda
   `{{ .ConfirmationURL }}`, el usuario recibirá un enlace y no un código.

### 3.2 Longitud y vigencia del código

En **Authentication → Providers → Email** (o **Settings**, según la versión del
panel):

- **Email OTP Length: 6**. El servidor solo acepta `/^\d{6}$/`; cualquier otro
  valor rompe la verificación.
- **Email OTP Expiration: 300 segundos (5 minutos)**. La interfaz muestra una
  cuenta regresiva de 5 minutos y la plantilla lo declara. Si se deja el valor
  por defecto, el código puede seguir siendo válido más tiempo del que la UI
  indica.
- Proveedor **Email habilitado**. Confirmado en `/auth/v1/settings`
  (`external.email: true`, `mailer_autoconfirm: false`).

### 3.3 Transporte de correo (bloqueante)

1. **Authentication → Emails → SMTP Settings**: habilitar SMTP propio con el
   servidor de correo institucional (`no-reply@upsjb.edu.pe` o el buzón que TI
   autorice), host, puerto, usuario y contraseña.
2. Verificar SPF/DKIM del dominio remitente para evitar spam.
3. Revisar **Authentication → Rate Limits** después de configurar el SMTP.
4. Enviar una prueba real a un buzón `@upsjb.edu.pe` de ensayo **autorizado**.

Sin el paso 1, la API puede responder correctamente y aun así no entregar nada:
el destinatario institucional no pertenece al equipo de Supabase.

## 4. Lista de comprobación para la prueba real

- [ ] Plantilla guardada con `{{ .Token }}` y sin enlace como método principal.
- [ ] `Email OTP Length` = 6.
- [ ] `Email OTP Expiration` = 300 s.
- [ ] SMTP institucional configurado y remitente verificado (SPF/DKIM).
- [ ] Cuenta de ensayo `@upsjb.edu.pe` existente en `auth.users`, activa y con
      rol asignado.
- [ ] `signInWithOtp` responde sin error y el correo llega (bandeja y spam).
- [ ] El código de 6 dígitos se verifica con `verifyOtp({ type: "email" })`.
- [ ] La sesión resultante entra al panel del rol correcto.
- [ ] Un código vencido y un código erróneo se rechazan con mensajes claros.
- [ ] El reenvío antes de 45 s se bloquea; pasados 45 s funciona.
- [ ] Se registra la prueba (fecha, cuenta de ensayo, hora de entrega).

No crear cuentas reales de personas ni usar buzones ajenos para esta prueba.

## 5. Pendientes que no se pueden resolver desde el repositorio

- **Entrega real no verificada.** No hay credencial SMTP institucional ni acceso
  al panel de Supabase. No se afirma que el correo funcione.
- **Migración `0027_activar_identidad_otp.sql` no aplicada.** Instala guardas
  obligatorias del sistema MFA propio; aplicarla antes de tener transporte de
  correo bloquearía los accesos actuales. Queda preparada y documentada.
- **Registro público de Supabase Auth habilitado** (`disable_signup: false` en
  `/auth/v1/settings`). La aplicación no lo usa para el alta (usa
  `sir_solicitar_acceso`), pero conviene desactivarlo en el panel cuando el
  administrador confirme que el alta solo ocurre por el registro institucional y
  el panel admin. Es un cambio de configuración externa y no se aplicó.
- Las cuentas históricas con correo Gmail no pueden usar OTP con restricción de
  dominio; conservan el acceso por contraseña.
