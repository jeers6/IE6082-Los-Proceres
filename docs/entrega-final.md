# Entrega final de I.E. N.º 6082 Los Próceres

29 de noviembre de 2026 · Santiago de Surco, Lima

## Estado inicial y cambios

La carpeta local contenía el portal React/Vite, Supabase, las experiencias autenticadas, el panel de administración, las migraciones y las pruebas. Git no reconoció un historial en esta copia. Antes de editar se generó `IE6082-restauracion-20261129-093143.zip` en el directorio temporal de Windows, con el código, las pruebas, los SQL y la documentación. SHA-256 del respaldo inicial `1F68CECD9E0192E852309AEF242E877F084917B442E69B2F7D1A08E760D0ADB0`.

Se mantuvieron el diseño y las rutas. Se añadió un archivo editorial accesible desde las vistas de noticias en la demostración, con enlaces a fuentes y fechas de referencia. Nosotros incorpora una cronología y la visión de Identicole. La galería renueva las URL firmadas antes de su vencimiento y conserva la foto seleccionada por identificador. El panel recupera los perfiles en páginas para evitar el límite habitual de PostgREST, conserva la búsqueda por nombre y permite seleccionar cuentas para los grupos. La prueba de Chrome descubre navegadores mediante rutas de sistema o la variable `CAMPUS_BROWSER`.

| Contenido | Entrega local | Producción |
| --- | --- | --- |
| Noticias | 12 publicaciones redactadas con fuentes y 2 marcadas como destacadas | Carga preparada |
| Eventos | 2 eventos históricos verificados y 12 ficticios con fechas relativas | Carga histórica preparada |
| Comunicados | 10 ficticios para todos, estudiantes, familias y docentes | Datos exclusivos de la demostración |
| Galería y escudo | 0 fotografías incorporadas. Se mantiene la marca provisional y se enlazan las fotos externas | Pendiente de permisos y activos |
| Campus | 10 materias, 30 tareas personales, 12 completadas, dos actividades de grupo iniciales y cuatro roles de demostración | Migración pendiente de revisión y autorización |

El archivo editorial incluye historia, renovación, aniversario, desfile, actividades publicadas en 2025 y apertura escolar de 2026. Las diferencias entre fuentes y los permisos fotográficos están recogidos en [fuentes institucionales](fuentes-institucionales.md) y [fuentes de imágenes](fuentes-imagenes.md).

## Pruebas y seguridad

| Entorno | Resultado |
| --- | --- |
| Node.js y PostgreSQL local | Seis pruebas aprobadas. Comprueban fechas de Lima, prioridad, progreso, roles de autorregistro, aislamiento de tareas, grupos del docente, lectura por audiencia, borradores, políticas de objetos y la carga repetida con reversión selectiva. |
| Chrome con Supabase simulado | Suite aprobada en escritorio y móvil. Cubre rutas públicas, detalle, visor, renderizado del contacto y mapa, flujos simulados de autenticación, rutas protegidas, administración, subida WebP, organización personal, publicación docente, persistencia y funcionamiento de las vistas de demostración al interrumpir Supabase. |
| Código y compilación | `npm run lint` y `npm run build` aprobados. La compilación genera `frontend/dist`. |
| Supabase real, lectura anónima | Auth respondió y reportó Google desactivado. Noticias, comunicados y galería respondieron con cero filas visibles. Perfiles denegó acceso anónimo. La API no expone las ocho tablas Campus consultadas ni reconoce la categoría de galería. La clave configurada se verificó como pública. |

La prueba de Storage usa las políticas SQL sobre tablas de prueba y la suite de Chrome simula las URL. La entrega de correo, Google OAuth, escrituras con cuentas reales, subida real y validación del marcador en el mapa quedan pendientes de verificación. Contacto utiliza los datos del padrón y abre un borrador `mailto:`. La prueba verifica el enlace y el iframe, con la ubicación exacta del acceso pendiente de confirmar.

## Arranque y exposición

```powershell
cd frontend
npm ci
$env:VITE_CAMPUS_DEMO = 'true'
npm run dev
```

Abre `http://localhost:5173/` para el portal y `http://localhost:5173/campus-demo` para seleccionar un rol. En una ventana privada, los datos se inicializan para la semana actual. Muestra Mi día, el calendario y el progreso, cambia a Familia para su agenda y avisos, publica una actividad como Docente y verifícala como Estudiante. El rol Administración muestra indicadores y permite editar eventos locales. El panel completo de usuarios, noticias, comunicados, galería y grupos funciona en `/admin` con Supabase y una cuenta administradora autorizada. Consulta la [guía operativa](operacion.md).

## Estado de migración y despliegue

Supabase está accesible. La verificación posterior confirmó que la lectura pública de noticias, comunicados y galería sigue devolviendo cero filas visibles, Campus sigue sin aparecer en la API y Google sigue desactivado. Para escribir hace falta conexión administrativa autorizada y confirmar un respaldo recuperable. En `entrega/supabase` están el diagnóstico, el lote transaccional de Campus y carga, y la verificación. La prueba local confirma que las colisiones revierten la operación completa y conservan la cuenta administradora y los datos previos. El despliegue en Netlify Free está configurado localmente y pendiente de autorización para publicar.

## Paquete y comprobación

- Paquete de código y documentación en `entrega/IE6082-LosProceres-entrega.zip`.
- MD5 y SHA-256 en `entrega/integridad.txt`, junto al ZIP para evitar la autorreferencia del archivo.
- El ZIP excluye `node_modules`, compilados, credenciales, cachés y `.env.local`. Incluye `frontend/.env.example`.
- Comprueba los valores con `Get-FileHash` siguiendo [la guía de integridad](operacion.md#integridad).
