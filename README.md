# I.E. N.º 6082 Los Próceres

Portal institucional y Campus Próceres para una entrega universitaria de Ingeniería de Sistemas. El portal reúne oferta educativa, noticias, comunicados, galería y contacto. Campus añade un motivo para volver cada día a una plataforma escolar que, si solo ofrece información estática, tiene poca utilidad para organizar el trabajo diario. Los estudiantes priorizan sus entregas en Mi día, gestionan materias y tareas y revisan calendario y progreso semanal. Las familias consultan la agenda y sus avisos. Los docentes publican actividades de grupos autorizados.

## Inicio local

Requiere Node.js 22.12 o superior, npm y un navegador moderno. Para la suite de navegador usa Chrome, Edge o Chromium.

```powershell
cd frontend
npm ci
$env:VITE_CAMPUS_DEMO = 'true'
npm run dev
```

Abre `http://localhost:5173/campus-demo` y selecciona el rol. Se puede iniciar la demostración sin credenciales. En el portal, **Abrir demostración** lleva a la misma ruta. Para usar el backend real, copia `frontend/.env.example` a `frontend/.env.local`, configura el origen y la clave pública de Supabase y reinicia Vite. En un PowerShell nuevo la demostración está desactivada por defecto.

| Directorio | Responsabilidad |
| --- | --- |
| `frontend/src/pages` | Rutas públicas, autenticación, perfil y administración |
| `frontend/src/campus` | Organizador, calendario, grupos, publicaciones y datos de prueba |
| `frontend/src/lib` | Cliente Supabase y validación de imágenes |
| `frontend/supabase` | Migraciones SQL, prevalidación e importación |
| `frontend/tests` | Pruebas de reglas, PostgreSQL local y navegador |
| `docs` | Operación, fuentes, demostración y entrega |

React y React Router renderizan la aplicación, Vite genera el sitio estático y Supabase proporciona Auth, PostgreSQL con RLS y Storage. Consulta la [guía operativa](docs/operacion.md) y el [informe de entrega](docs/entrega-final.md).
