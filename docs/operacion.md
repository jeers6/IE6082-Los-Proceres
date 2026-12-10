# Operación y demostración

## Arquitectura y datos

El navegador usa Supabase Auth para la sesión y consulta PostgREST y Storage con la clave pública del proyecto y la sesión del usuario. PostgreSQL decide qué filas puede leer o modificar cada rol mediante RLS. Storage usa un bucket privado y URLs firmadas para las fotografías. La demostración utiliza almacenamiento local del navegador para cambios del organizador, actividades de grupo y calendario.

```mermaid
erDiagram
  AUTH_USERS ||--o| PROFILES : identifica
  AUTH_USERS o|--o{ NEWS : autor
  AUTH_USERS o|--o{ ANNOUNCEMENTS : autor
  AUTH_USERS o|--o{ GALLERY_IMAGES : sube
  GALLERY_IMAGES }o--|| STORAGE_OBJECTS : ruta_logica
  PROFILES ||--o{ STUDENT_SUBJECTS : organiza
  PROFILES ||--o{ STUDENT_TASKS : posee
  PROFILES ||--o| STUDENT_PREFERENCES : personaliza
  STUDENT_SUBJECTS o|--o{ STUDENT_TASKS : clasifica
  PROFILES ||--o{ CLASS_MEMBERSHIPS : integra
  CLASS_GROUPS ||--o{ CLASS_MEMBERSHIPS : agrupa
  CLASS_GROUPS ||--o{ CLASS_ASSIGNMENTS : recibe
  SCHOOL_EVENTS {
    date event_on
  }
  PORTAL_SETTINGS {
    boolean show_events
  }
```

## Portal y Campus

- **Visitante.** Inicio muestra noticias, agenda y avisos públicos. Noticias permite filtrar y abrir el detalle. Galería permite ampliar cada imagen y navegar con flechas. Contacto prepara un borrador en la aplicación de correo.
- **Estudiante.** En Mis materias añade materias. En Mis tareas crea, filtra, edita, completa, reabre y elimina tareas personales. Mi día y Progreso resumen la semana. El calendario tiene vistas diaria, semanal y mensual. Las actividades publicadas por docentes aparecen en Tareas escolares asignadas.
- **Familia.** Consulta la agenda y los comunicados para familias. El alcance vigente ofrece información institucional y excluye la consulta de tareas privadas de estudiantes.
- **Docente.** En Mis grupos selecciona un grupo. Si la administración concedió permiso de publicación, crea o edita actividades y marca Publicar cuando estén listas.
- **Administración.** En Usuarios busca y filtra por rol. Noticias, Comunicados y Galería tienen edición, estado y eliminación con confirmación. En Galería usa archivos autorizados de hasta 5 MB. En Eventos administra la agenda. En Grupos asigna miembros y habilita la publicación por docente. Configuración controla la visibilidad de agenda y comunicados en Inicio.

## Exposición sin conexión

Abre `/campus-demo` siguiendo el README. Usa una ventana privada con almacenamiento vacío para comenzar desde los datos base. Muestra Mi día, los filtros de Mis tareas, el objetivo semanal y las vistas del calendario. Cambia a Familia para mostrar sus avisos y la agenda. En Docente abre Mis grupos, publica una actividad y vuelve a Estudiante para comprobar su visibilidad. En Administración abre Gestionar eventos, crea un evento y cambia de rol para verlo en el calendario. Los datos ficticios aparecen bajo el aviso de demostración. La descarga inicial de dependencias requiere conexión.

La demostración administrativa incluye indicadores y edición del calendario. El panel completo se abre en `/admin` con una cuenta administradora autorizada y Supabase conectado. La galería solo presenta fotos disponibles y autorizadas. Si está vacía, el portal enlaza a las fotografías de Escuelas Bicentenario.

## Supabase y carga inicial

Los archivos listos para SQL Editor están en `entrega/supabase`. Usa el proyecto existente.

1. Ejecuta `01-diagnostico.sql` y conserva los recuentos. Revisa que haya una cuenta administradora vinculada y que el esquema institucional esté completo.
2. Antes de escribir, confirma un respaldo recuperable del proyecto que incluya Auth y PostgreSQL. Si el panel no ofrece un respaldo disponible, exporta roles, esquema y datos según [la guía de Supabase](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore). Verifica que la copia pueda restaurarse en un destino de prueba. Los archivos de Storage requieren una copia independiente si existen. Conserva ambos respaldos fuera del ZIP y del repositorio.
3. Tras la autorización, ejecuta `02-campus-y-carga.sql` completo. Crea Campus y carga las 12 noticias y los 2 eventos históricos en una sola transacción. Un esquema Campus parcial, una colisión o un lote incompleto hacen que la operación se detenga. Si el diagnóstico revela que Campus ya está completo, usa `node frontend/supabase/content.mjs import` para generar únicamente la carga y revisa primero sus posibles colisiones.
4. Ejecuta `03-verificacion.sql`. Compara los recuentos de Auth, perfiles, administradores y galería con el paso 1. Confirma 12 noticias y 2 eventos publicados. Luego comprueba Inicio, Noticias, Galería y Calendario, y accede con cuentas de prueba a los paneles correspondientes. Los dos eventos históricos se comprueban en septiembre de 2024 y marzo de 2026.

Si hay que retirar el contenido tras confirmar la operación, `node frontend/supabase/content.mjs rollback` genera una reversión selectiva del lote. Esta conserva los registros preexistentes y las filas incorporadas que luego se editaron.

Los datos ficticios se precargan al abrir la demostración. Las fuentes y los enlaces de las noticias están en `frontend/src/data/institutionalNews.js`. Consulta [fuentes institucionales](fuentes-institucionales.md) y [permisos de imágenes](fuentes-imagenes.md).

## Despliegue

La configuración `netlify.toml` está lista para Netlify Free. Tras autorizar la publicación, elige el plan gratuito y configura `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` con los valores públicos. Netlify compila desde `frontend`, publica `dist` y copia el fallback SPA de `public/_redirects`. En otro alojamiento estático usa la misma salida y una reescritura a `index.html`. El propietario configura Google y verifica el correo siguiendo [la guía de autenticación](entrega-local.md).

## Integridad

En PowerShell ejecuta `Get-FileHash .\IE6082-LosProceres-entrega.zip -Algorithm SHA256` y repite con `-Algorithm MD5`. Compara ambas salidas con `integridad.txt`. MD5 se incluye como comprobación académica de integridad. Para comparar de forma confiable usa el SHA-256 y obtén el manifiesto por un canal de confianza.
