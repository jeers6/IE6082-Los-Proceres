import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useProfile } from '../hooks/useProfile.js'
import { usePublications } from '../hooks/usePublications.js'
import { PrimaryButton, OutlineButton } from '../components/Button.jsx'
import Announcements from '../components/Announcements.jsx'
import { assignments, events, useOrganizer } from '../campus/data.js'
import { defaults, dayLabel, rank, shift, today } from '../campus/model.js'
import { Calendar, Progress, Subjects, TaskEditor, TaskList } from '../campus/Organizer.jsx'
import { EventList, Life } from '../campus/Life.jsx'
import Staff from '../campus/Staff.jsx'
import { Publishing } from '../campus/Publishing.jsx'
import { demoAnnouncements, demoAssignments, demoEvents } from '../campus/demo.js'
import { AdminSummary } from '../campus/AdminCampus.jsx'
import { archiveNews } from '../data/institutionalNews.js'

const studentViews = { dia: 'Mi día', tareas: 'Mis tareas', calendario: 'Calendario', semana: 'Mi semana', materias: 'Mis materias', progreso: 'Mi progreso', comunidad: 'Vida escolar', preferencias: 'Preferencias' }
const roleViews = { dia: 'Resumen', calendario: 'Calendario institucional', comunidad: 'Vida escolar' }
const roleTitle = { familia: 'Campus de familias', docente: 'Campus docente', administrador: 'Campus institucional' }
const emptyQuery = () => Promise.resolve({ data: [] })
const demoEventQuery = (from) => ({ data: demoEvents(from) })
const demoEventEditor = () => demoEventQuery('editor')
const demoGroupEditor = () => ({ data: demoAssignments() })
const demoStudentAssignments = () => ({ data: demoAssignments().filter(item => item.group_id === 'grupo-1' && item.published) })
const demoMetrics = () => {
  const news = archiveNews('all').data
  const announcements = demoAnnouncements('admin-demo').data
  const upcoming = demoEvents(today())
  const rows = [
    ['Roles de demostración', 4], ['Noticias del archivo', news.length],
    ['Comunicados de demostración', announcements.length], ['Próximos eventos de demostración', upcoming.length],
  ].map(([label, count]) => ({ label, count }))
  const activity = [
    ...announcements.map(item => ({ ...item, table: 'announcements', created_at: item.publish_date + 'T17:00:00Z' })),
    ...news.map(item => ({ ...item, table: 'news', created_at: item.publish_date + 'T17:00:00Z' })),
  ].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 6)
  return { data: [{ rows, activity }] }
}

export default function Campus({ demo = false }) {
  return demo ? <DemoCampus /> : <PrivateCampus />
}
function DemoCampus() {
  const [role, setRole] = useState('estudiante')
  return <>
    <div className="container campus-filters"><label>Rol de demostración<select value={role} onChange={event => setRole(event.target.value)}>
      <option value="estudiante">Estudiante</option><option value="familia">Familia</option>
      <option value="docente">Docente</option><option value="administrador">Administración</option>
    </select></label></div>
    <Workspace key={role} demo role={role} name={role === 'estudiante' ? 'Estudiante' : ''} />
  </>
}
function PrivateCampus() {
  const { user, profile, loading } = useProfile()
  if (loading) return <p className="container section" role="status">Cargando Campus Próceres…</p>
  if (!profile || !user) return <p className="container section" role="alert">No se pudo recuperar tu perfil.</p>
  return <Workspace key={user.id + profile.role} owner={user.id} name={profile.full_name} role={profile.role} />
}

function Workspace({ owner, name, role, demo = false }) {
  const student = role === 'estudiante'
  const date = today()
  const organizer = useOrganizer(student ? owner : null, demo && student)
  const upcoming = usePublications('school_events', date, demo ? demoEventQuery : events)
  const fullCalendar = usePublications('school_events', 'all', demo ? demoEventQuery : events)
  const official = usePublications('class_assignments', owner || 'demo', student ? (demo ? demoStudentAssignments : assignments) : emptyQuery)
  const [selection, setSelection] = useState('')
  const [editing, setEditing] = useState(null)
  const [notice, setNotice] = useState(null)
  const [busy, setBusy] = useState(false)
  const lock = useRef(false)
  const tasks = organizer.rows.student_tasks
  const subjects = organizer.rows.student_subjects
  const prefs = { ...defaults, ...organizer.rows.student_preferences[0] }
  const views = student ? studentViews : role === 'docente' ? { ...roleViews, grupos: 'Mis grupos' }
    : demo && role === 'administrador' ? { ...roleViews, eventos: 'Gestionar eventos' } : roleViews
  const view = selection || (student ? prefs.landing : 'dia')
  const pending = rank(tasks, date)
  const urgent = pending.filter((item) => item.due_on && item.due_on <= shift(date, 2))
  const next = [
    ...upcoming.rows.map((item) => ({ ...item, on: item.event_on, type: 'Evento escolar' })),
    ...pending.map((item) => ({ ...item, on: item.due_on, type: 'Tarea personal' })),
    ...official.rows.map((item) => ({ ...item, on: item.due_on, type: 'Tarea escolar' })),
  ].filter((item) => item.on && item.on >= date).sort((a, b) => a.on.localeCompare(b.on))[0]
  const ready = !organizer.loading && !organizer.error

  function openTask(item = {}) {
    setNotice(null)
    setEditing(item)
    setSelection('tareas')
  }
  async function save(table, values, id, remove = false) {
    if (lock.current) return false
    lock.current = true
    setBusy(true)
    setNotice(null)
    try {
      await organizer.save(table, values, id, remove)
      setNotice({ text: remove ? 'Elemento eliminado.' : 'Cambios guardados.' })
      if (table === 'student_tasks') setEditing(null)
      return true
    } catch {
      setNotice({ error: true, text: 'No se pudo completar la operación. Revisa los datos e inténtalo nuevamente.' })
      return false
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  function remove(table, item) {
    const note = table === 'student_subjects' ? ' Sus tareas quedarán sin materia.' : ''
    if (window.confirm('¿Eliminar «' + item.title + '»?' + note)) save(table, {}, item.id, true)
  }

  return <section className="campus" data-theme={prefs.theme} data-accent={prefs.accent}>
    <div className="campus-shell">
      <aside className="campus-sidebar"><h2>Campus Próceres</h2>
        <nav aria-label="Navegación del campus">
          {Object.entries(views).map(([id, title]) => <button key={id} type="button" aria-pressed={view === id} onClick={() => { setSelection(id); setEditing(null); setNotice(null) }}>{title}</button>)}
          {!demo && <Link to="/panel">Mi perfil</Link>}
          {role === 'administrador' && !demo && <Link to="/admin">Administración</Link>}
        </nav>
      </aside>
      <div className="campus-main">
        {demo && <p className="campus-card"><strong>Demostración local.</strong> Los datos de prueba quedan en este navegador.</p>}
        <header className="campus-banner"><p>{dayLabel(date)}</p><h1>{view === 'dia' && !student ? roleTitle[role] : views[view]}</h1>
          {view === 'dia' && name && <p>Hola, {name.trim().split(/\s+/)[0]}.</p>}
          {student && ready && <div className="campus-actions"><PrimaryButton onClick={() => openTask()}>+ Crear tarea</PrimaryButton></div>}
        </header>
        {notice && <p className="campus-card campus-toast" role={notice.error ? 'alert' : 'status'}>{notice.text}</p>}
        {student && organizer.loading && <p className="campus-card" role="status">Cargando organizador…</p>}
        {student && organizer.error && <div className="campus-card"><p role="alert">{organizer.error}</p><OutlineButton onClick={organizer.retry}>Reintentar</OutlineButton></div>}
        {view === 'dia' && demo && role === 'administrador' && <AdminSummary query={demoMetrics} />}
        {view === 'dia' && !(demo && role === 'administrador') && <>
          {student && ready && <div className="campus-grid">
            <section className="campus-card"><h2>Prioridad de hoy</h2>{pending[0] ? <><h3>{pending[0].title}</h3><p>La sugerencia considera vencimiento, prioridad manual, estado y carga del día.</p><OutlineButton onClick={() => openTask(pending[0])}>Editar prioridad</OutlineButton></> : <p>Estás al día. Añade una tarea para planificar lo siguiente.</p>}</section>
            <section className="campus-card"><h2>Qué tienes pendiente</h2><p>{pending.length} pendientes · {urgent.length} vencidas o por vencer en dos días.</p><ul className="campus-list">{urgent.slice(0, 4).map((item) => <li key={item.id}><button type="button" className="campus-text-button" onClick={() => openTask(item)}>{item.title} · {dayLabel(item.due_on)}</button></li>)}</ul></section>
            {prefs.show_progress && <Progress tasks={tasks} target={prefs.weekly_goal} date={date} />}
          </div>}
          <div className="campus-grid">
            <section className="campus-card"><h2>Próxima actividad</h2>{next ? <><h3>{next.title}</h3><p>{next.type} · {dayLabel(next.on)}</p></> : <p>Consulta el calendario para organizar tus próximas actividades.</p>}<OutlineButton onClick={() => setSelection('calendario')}>Abrir calendario</OutlineButton></section>
            {(!student || prefs.show_events) && <EventList {...upcoming} />}
            {!student && <section className="campus-card"><h2>Información para la comunidad</h2><p><Link to="/contacto">Contacto y ubicación</Link></p><p><Link to="/oferta-educativa">Oferta educativa</Link></p></section>}
          </div>
          <div className="campus-card"><Announcements role={role} accountId={owner} demo={demo} /></div>
        </>}
        {view === 'tareas' && <>
          {editing && !organizer.error && <TaskEditor key={editing.id || editing.due_on || 'new'} item={editing} subjects={subjects} save={save} busy={busy} cancel={() => setEditing(null)} />}
          {ready && <TaskList tasks={tasks} subjects={subjects} edit={openTask} remove={remove} save={save} busy={busy} />}
          <section className="campus-card"><h2>Tareas escolares asignadas</h2>{official.loading && <p role="status">Cargando asignaciones…</p>}{official.error && <p role="alert">No se pudieron consultar las tareas escolares.</p>}{!official.loading && !official.error && !official.rows.length && <p>No tienes asignaciones escolares publicadas.</p>}{official.rows.map((item) => <article key={item.id}><h3>{item.title}</h3><p>{item.due_on ? dayLabel(item.due_on) : 'Sin fecha de entrega'}</p><p className="publication-text">{item.description}</p></article>)}</section>
        </>}
        {(view === 'calendario' || view === 'semana') && <>
          {fullCalendar.error && <p className="campus-card" role="alert">La agenda institucional no está disponible.</p>}
          <Calendar key={view} initial={view === 'semana' ? 'proximos' : 'semana'} tasks={tasks} events={fullCalendar.rows} official={official.rows} edit={openTask} create={student && ready ? openTask : undefined} />
        </>}
        {view === 'materias' && ready && <Subjects subjects={subjects} save={save} remove={remove} busy={busy} />}
        {view === 'progreso' && ready && <Progress tasks={tasks} target={prefs.weekly_goal} date={date} detailed />}
        {view === 'comunidad' && <Life upcoming={upcoming} role={role} owner={owner} demo={demo} />}
        {view === 'grupos' && (demo ? <><h2>3.º A · Ciencia y Tecnología</h2><Publishing table="class_assignments" query={demoGroupEditor} group="grupo-1" demo /></> : <Staff owner={owner} />)}
        {view === 'eventos' && <Publishing table="school_events" query={demoEventEditor} demo />}
        {view === 'preferencias' && ready && <form className="campus-card campus-form" onSubmit={(event) => {
          event.preventDefault()
          const fields = new FormData(event.currentTarget)
          save('student_preferences', { theme: fields.get('theme'), accent: fields.get('accent'), landing: fields.get('landing'), weekly_goal: Number(fields.get('weekly_goal')), show_events: fields.has('events'), show_progress: fields.has('progress') })
        }}>
          <h2 className="campus-wide">Personalizar mi campus</h2>
          <label>Modo<select name="theme" defaultValue={prefs.theme}><option value="claro">Claro</option><option value="oscuro">Oscuro</option></select></label>
          <label>Acento<select name="accent" defaultValue={prefs.accent}><option value="violeta">Violeta</option><option value="azul">Azul</option></select></label>
          <label>Vista inicial<select name="landing" defaultValue={prefs.landing}>{Object.entries(studentViews).filter(([id]) => id !== 'preferencias').map(([id, text]) => <option key={id} value={id}>{text}</option>)}</select></label>
          <label>Objetivo semanal<input name="weekly_goal" type="number" min={1} max={50} defaultValue={prefs.weekly_goal} required /></label>
          <label><span><input type="checkbox" name="events" defaultChecked={prefs.show_events} /> Mostrar eventos</span></label>
          <label><span><input type="checkbox" name="progress" defaultChecked={prefs.show_progress} /> Mostrar progreso</span></label>
          <PrimaryButton type="submit" busy={busy}>Guardar preferencias</PrimaryButton>
        </form>}
      </div>
    </div>
  </section>
}
