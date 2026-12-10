import { monday, shift, today } from './model.js'

const subjects = ['Matemática', 'Comunicación', 'Ciencia y Tecnología', 'Ciencias Sociales', 'Inglés', 'Arte y Cultura', 'Educación Física', 'Educación para el Trabajo', 'Desarrollo Personal', 'Tutoría']
const titles = [
  ['Resolver problemas de porcentajes', 'Interpretar un gráfico de barras', 'Corregir ejercicios de fracciones'],
  ['Preparar una reseña de lectura', 'Esbozar un argumento', 'Revisar los conectores del texto'],
  ['Registrar observaciones de germinación', 'Dibujar el ciclo del agua', 'Completar la ficha de laboratorio'],
  ['Trazar una línea del tiempo', 'Ubicar los valles de Lima', 'Comparar dos fuentes históricas'],
  ['Grabar una presentación breve', 'Practicar verbos de uso cotidiano', 'Reescribir el diálogo del taller'],
  ['Preparar el boceto del afiche', 'Elaborar una paleta de colores', 'Describir la composición del mural'],
  ['Diseñar un calentamiento', 'Registrar tiempos del circuito', 'Anotar los acuerdos del equipo'],
  ['Probar el prototipo del grupo', 'Calcular materiales del proyecto', 'Completar el plano del prototipo'],
  ['Redactar acuerdos de convivencia', 'Preparar un caso para el debate', 'Revisar la ficha de ciudadanía'],
  ['Planificar la próxima semana', 'Ordenar los apuntes por materia', 'Revisar el objetivo semanal'],
]

export function demoOrganizer(date = today()) {
  return {
    student_subjects: subjects.map((name, index) => ({ id: 'materia-' + index, name })),
    student_tasks: titles.flatMap((items, subject) => items.map((title, index) => {
      const done = index === 2 || (index === 1 && subject < 2)
      return {
        id: 'tarea-' + subject + '-' + index,
        title, description: 'Actividad ficticia de ' + subjects[subject] + '.',
        subject_id: 'materia-' + subject,
        due_on: shift(date, done ? -(subject % 4) : (subject + index) % 9),
        priority: 1 + subject % 3,
        status: done ? 'completada' : index === 1 ? 'en_progreso' : 'pendiente',
        completed_at: done ? (subject < 6 ? monday(date) : shift(monday(date), -1)) + 'T17:00:00Z' : null,
        created_at: shift(date, -7) + 'T17:00:00Z',
      }
    })),
    student_preferences: [],
  }
}

export function demoEvents(from) {
  const date = today()
  const entries = [
    'Control de lectura', 'Entrenamiento de vóley', 'Revisión de portafolios', 'Entrega del afiche',
    'Trabajo en equipos', 'Evaluación de porcentajes', 'Lectura compartida', 'Feria de prototipos',
    'Reunión de orientación familiar', 'Circuito deportivo', 'Presentación de ciencias', 'Revisión del plan semanal',
  ]
  const rows = readDemo('events', entries.map((title, index) => ({
    id: 'evento-' + index, title: '[Demo] ' + title, description: 'Actividad ficticia para la exposición universitaria.',
    event_on: shift(date, index - 2), event_time: index % 2 ? '14:30' : '09:00', published: true,
  })))
  return from === 'editor' ? rows : rows.filter(row => row.published && (from === 'all' || row.event_on >= from)).sort((a, b) => a.event_on.localeCompare(b.event_on))
}

const notices = [
  ['todos', 'Bienvenida al Campus', 'Abre Mi día para revisar prioridades, próximos eventos y avisos de tu público.'],
  ['todos', 'Convivencia escolar', 'Respeta los turnos de participación y pide apoyo al equipo docente para resolver desacuerdos.'],
  ['todos', 'Cuidado de los espacios', 'Devuelve los materiales compartidos y deja libre la mesa al terminar cada taller.'],
  ['estudiantes', 'Organiza tus entregas', 'Asigna una fecha, materia y prioridad. Marca cada actividad cuando termines.'],
  ['estudiantes', 'Hábitos de estudio', 'Reserva un bloque para revisar apuntes y otro para resolver un ejercicio sin ayuda.'],
  ['estudiantes', 'Responsabilidad digital', 'Mantén tus contraseñas en privado y comprueba la fuente antes de reenviar contenido.'],
  ['familias', 'Revisión de agenda en familia', 'Revisen juntos el calendario y acuerden un horario para las actividades de la semana.'],
  ['familias', 'Canales de atención', 'Usa la página Contacto para consultar los canales institucionales.'],
  ['docentes', 'Planificación por grupos', 'Comprueba el grupo y la fecha de entrega antes de publicar una actividad.'],
  ['docentes', 'Participación en clase', 'Incluye una pauta breve para que cada equipo pueda revisar su trabajo antes de entregarlo.'],
]

export function demoAnnouncements(audience) {
  return { data: notices.flatMap(([target, title, content], index) => audience === 'admin-demo' || target === 'todos' || target === audience
    ? [{ id: index, title: '[Demo] ' + title, content, publish_date: shift(today(), -(index % 5)) }] : []) }
}

export function readDemo(key, initial) {
  const stored = localStorage.getItem('proceres-demo-' + key)
  return stored === null ? initial : JSON.parse(stored)
}

export function writeDemo(key, value) {
  localStorage.setItem('proceres-demo-' + key, JSON.stringify(value))
}

export function demoAssignments() {
  return readDemo('assignments', [
    { id: 'actividad-1', group_id: 'grupo-1', title: '[Demo] Informe de germinación', description: 'Compara tus observaciones y registra una conclusión.', due_on: shift(today(), 3), published: true },
    { id: 'actividad-2', group_id: 'grupo-1', title: '[Demo] Afiches de ciencias', description: 'Presenta tu propuesta al equipo para revisar los materiales.', due_on: shift(today(), 6), published: false },
  ])
}
