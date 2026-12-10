# Entrega y verificación

Desde `frontend`, ejecuta `npm ci`, `npm run lint`, `npm run build` y `npm run dev`. Configura en el entorno las variables públicas que lee `src/lib/supabase.js`. Sirve el directorio `dist` con una regla de fallback a `index.html` para las rutas de React Router. Mantén las migraciones existentes como referencia.

## Google y correos de autenticación

1. En Supabase, abre Authentication → Sign In / Providers → Google y copia la URL de callback que muestra el panel.
2. En Google Cloud, configura la pantalla de consentimiento y sus usuarios de prueba si la aplicación sigue en modo de prueba. En Google Auth Platform → Clients, crea un cliente OAuth de tipo Web application. Añade los orígenes autorizados del portal y registra la URL de callback de Supabase como Authorized redirect URI.
3. Pega el Client ID y el Client Secret en el proveedor Google de Supabase y habilítalo. El secreto se configura únicamente en Supabase.
4. En Supabase Authentication → URL Configuration, configura Site URL con el dominio del portal y añade las URL exactas de retorno para los entornos autorizados. Vite usa normalmente `http://localhost:5173`. Incluye `/campus`, `/panel`, `/iniciar-sesion` y `/restablecer-contrasena` en cada origen aplicable.
5. En un entorno autorizado, prueba el alta de Google y el retorno de un usuario existente. Una vez habilitado el proveedor y configuradas las URL, establece `VITE_GOOGLE_AUTH_ENABLED=true` y recompila el frontend para activar el botón. Revisa la fila de `profiles` y comprueba que las altas nuevas reciben un rol no privilegiado. La creación del perfil depende del trigger instalado y de las restricciones vigentes en la tabla.
6. Verifica las plantillas de confirmación y recuperación, así como el transporte de correo. Con una cuenta de prueba, solicita recuperación, abre el enlace, cambia la contraseña y vuelve a iniciar sesión.

Con el correo predeterminado de Supabase, el buzón de prueba debe corresponder a un miembro del equipo del proyecto. Para recuperar cuentas del público general, configura SMTP propio. [Requisitos de correo de Supabase](https://supabase.com/docs/guides/auth/auth-smtp)

[Guía oficial de Google en Supabase](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)

## Pruebas con cuentas y archivos de un entorno autorizado

- Como visitante, abre Inicio, Noticias, una ruta de detalle y Galería. Comprueba que se muestran solo publicaciones y archivos publicados.
- Como estudiante, familia y docente, verifica el público de los comunicados y que la ruta administrativa redirige. Comprueba la edición del nombre desde el panel.
- Como administrador, realiza el ciclo de borrador, publicación, edición, despublicación y eliminación en noticias, comunicados y galería. Revisa la vista de visitante en una ventana privada.
- Comprueba el enlace de contacto y el borrador de correo en un dispositivo con cliente configurado. El envío se realiza desde ese cliente.

## Verificación del 17 de noviembre de 2026

- El lint y la compilación de producción finalizaron sin advertencias.
- En Chrome se verificaron las rutas públicas, la navegación móvil a 390 px, el cierre del menú con Escape, el visor de galería con flechas y Escape, la validación de contacto y la redirección de visitantes desde administración. Se usaron respuestas simuladas para ejercitar noticias, comunicados e imágenes publicados.
- Con la clave pública del entorno, Supabase respondió HTTP 200 a las consultas de noticias, comunicados y galería. Las consultas anónimas no devolvieron filas visibles. La existencia y protección de archivos concretos requiere datos de prueba en un entorno autorizado.
- Supabase devolvió HTTP 400 e indicó que el proveedor Google está deshabilitado. Falta activar y probar el flujo completo. También falta comprobar el correo de recuperación y los ciclos de edición y publicación con cuentas de prueba.
