# Entrega de Campus Próceres

## Iniciar y demostrar

En `frontend`, con Node 22.12 o posterior, ejecuta `npm ci`, `npm test` y `npm run dev`. El cliente usa `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` en `.env.local`. Esta última debe ser una clave pública del proyecto, nunca service_role.

Para demostrar el organizador sin crear cuentas ni aplicar SQL, inicia Vite con `VITE_CAMPUS_DEMO=true` y abre `/campus-demo`. En PowerShell puedes ejecutar `$env:VITE_CAMPUS_DEMO = 'true'` antes de `npm run dev`. La vista comienza vacía y guarda solo datos de demostración en el navegador. Desactiva esta variable antes de compilar para publicar. Las cuentas reales usan `/campus` y PostgreSQL.

## Cambios

| Archivos | Funcionalidad |
| --- | --- |
| `src/pages/Campus.jsx`, `src/campus/Organizer.jsx`, `src/campus/model.js`, `src/campus/data.js` | Mi día, prioridad transparente, tareas y materias personales, calendario, semana, objetivos y progreso. Preferencias privadas de vista inicial, acento, modo y módulos. |
| `src/campus/Life.jsx`, `src/campus/Staff.jsx`, `src/campus/Publishing.jsx` | Vida escolar, experiencia familiar, agenda institucional y actividades de grupos autorizados. |
| `src/pages/Admin.jsx`, `src/campus/AdminCampus.jsx`, `src/campus/useRecords.js` | Navegación lateral, indicadores exactos, registros recientes, eventos, grupos, integrantes y configuración de Inicio. Los listados de contenido incluyen búsqueda, filtros de estado y paginación. Conserva usuarios, noticias, comunicados y galería. |
| `src/styles/campus.css`, `src/components/Button.jsx`, `src/components/Logo.jsx`, `public/favicon.svg` | Paleta aproximada proporcionada por el usuario, botones reutilizables y presentación adaptable. |
| `src/pages/Home.jsx`, `src/pages/Contact.jsx`, `src/pages/Gallery.jsx`, `public/institucion/` | Accesos rápidos, agenda, mapa, categorías tras migración y ubicaciones para activos autorizados. El contacto prepara un borrador de correo. |
| `src/App.jsx`, `src/components/ProtectedRoute.jsx`, `src/components/Navbar.jsx`, `src/pages/Login.jsx`, `src/pages/Register.jsx`, `src/pages/Dashboard.jsx` | Integración del campus con las rutas, la sesión, el registro y el perfil. |
| `supabase/migrations_campus/01_campus.sql`, `tests/`, `package.json`, `package-lock.json` | Migración revisable, pruebas de reglas, PostgreSQL local y Chrome. |

## Datos, seguridad y migración

No se aplicó SQL en Supabase de producción. En un proyecto de prueba con el esquema institucional existente, guarda una copia de la base y revisa `frontend/supabase/migrations_campus/01_campus.sql` antes de ejecutar el archivo completo en SQL Editor. El script es transaccional y debe aplicarse una sola vez. Usa `public.profiles`, `public.gallery_images` y las funciones institucionales `get_user_role()` e `is_admin()`. No vuelvas a ejecutar las migraciones iniciales sobre una base que ya las tiene.

- `student_subjects`, `student_tasks` y `student_preferences` referencian el perfil propietario. Las políticas requieren el rol estudiante y el ID de sesión. La clave foránea compuesta valida que tarea y materia pertenezcan al mismo perfil. Eliminar una materia conserva las tareas y borra su referencia. Los índices cubren nombre normalizado, vencimiento y materia. La base valida prioridad, estado y fecha de completitud. Los logros y el progreso se calculan a partir de tareas.
- `class_groups`, `class_memberships` y `class_assignments` representan grupos, sus integrantes y las actividades oficiales. Administración crea grupos y autoriza publicaciones por integrante. RLS valida tanto el rol docente como la pertenencia al grupo y su permiso. Los estudiantes leen actividades publicadas de sus grupos. Las familias no acceden a datos de estudiantes. Los índices cubren pertenencia y vencimiento. La migración no agrega funciones con privilegios elevados.
- `school_events` tiene lectura pública solo para publicaciones. Administración gestiona borradores y eventos. `portal_settings` expone dos preferencias públicas de Inicio con edición exclusiva de administración.
- La categoría por defecto en `gallery_images` es `general`. El bucket de galería sigue siendo privado. Antes de migrar, la galería general mantiene su funcionamiento anterior. La agenda y el organizador real muestran un estado de error si sus tablas faltan.

## Activos, ubicación y servicios

El archivo del escudo no apareció entre los adjuntos accesibles ni en el proyecto. Las rutas de incorporación están en `frontend/public/institucion/README.md`. La marca tipográfica se usa hasta recibir el recurso autorizado. Tampoco se incorporó una fotografía de fachada, dado que no se verificó permiso de reutilización. Consulta [fuentes de imágenes](fuentes-imagenes.md).

El mapa de Google busca por nombre y por la dirección registrada por MINEDU en Identicole. Se carga de forma diferida y deja una dirección legible y un enlace de indicaciones como alternativa. No fija coordenadas manualmente. Antes de publicar, confirma visualmente que el proveedor resuelve la ficha y el portón correctos.

Google OAuth requiere habilitar el proveedor en Supabase, configurar el cliente web y añadir el retorno `/campus`. La recuperación por correo depende de la configuración de Auth y de la entrega efectiva del correo. Consulta [configuración de autenticación](entrega-local.md). El formulario de contacto conserva el envío desde el cliente de correo del visitante.

## Verificación y despliegue

- `npm test` ejecuta pruebas del motor de prioridad, fechas de Lima, progreso y RLS en PostgreSQL local con PGlite. La base es efímera y usa cuentas sintéticas.
- `npm run test:browser` compila una copia de prueba con una URL de backend simulada y ejecuta Chrome en modo invisible. Para otro Chromium, configura `CAMPUS_BROWSER` con la ruta de su ejecutable.
- Ejecuta `npm run lint` y `npm run build` para generar `frontend/dist`. Configura el alojamiento estático para devolver `index.html` en las rutas de React Router y usa HTTPS. Mantén la demostración desactivada y configura las URL de Auth para el origen autorizado.
- Antes de un despliegue público, verifica en preproducción con cuentas separadas el correo real, los accesos de cada rol, el almacenamiento en Supabase y las operaciones administrativas. Confirma el marcador de Maps y la autorización de los activos. El despliegue y cualquier cambio en producción requieren autorización.

## Resultados del 17 de noviembre de 2026

- Pasaron `npm test` (4 pruebas), `npm run lint`, `npm run build` y `npm run test:browser`.
- Chrome verificó rutas públicas, detalle de noticias, visor y categorías, presencia del mapa y su enlace, inicio y cierre de sesión simulados, solicitud simulada de recuperación y bloqueo de administración para estudiantes. Probó publicación de noticias, comunicados y eventos y una subida WebP usando un backend simulado. La prueba de 390 px comprobó creación y edición de tareas, uso de materias, fecha en el calendario, filtros, completado, progreso, persistencia tras recarga y eliminación.
- PostgreSQL local ejecutó la migración y verificó prohibiciones entre cuentas, escritura de estudiantes, publicación por docentes autorizados, lectura del alumno asignado y privacidad de borradores.
- No se ensayaron en Supabase real el alta, el correo de recuperación, el retorno completo de Google, las escrituras de contenido ni la autorización de archivos. El iframe y el enlace de Maps se inspeccionaron en el navegador. La ubicación exacta del marcador que devuelve el proveedor requiere confirmación visual.
- `npm audit --omit=dev` no informó vulnerabilidades de dependencias de ejecución. La auditoría completa señaló un aviso alto en picomatch y avisos derivados en la cadena de herramientas de desarrollo previa. El registro consultado ofreció hasta picomatch 4.0.7, versión dentro del rango reportado.
