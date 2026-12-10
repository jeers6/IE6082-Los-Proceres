import { useState } from 'react'
import { days, advance, dayLabel, shift, monday, progress, statuses, priorities, today } from './model.js'
import { PrimaryButton, OutlineButton, DangerButton, IconButton } from '../components/Button.jsx'

function Options({ items }) {
  return Object.entries(items).map(([value, label]) => <option key={value} value={value}>{label}</option>)
}

export function TaskEditor({ item, subjects, busy, save, cancel }) {
  return <form className="campus-card campus-form" onSubmit={(event) => {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const title = fields.get('title').trim()
    if (!title) { event.currentTarget.elements.title.setCustomValidity('Escribe un título.'); event.currentTarget.reportValidity(); return }
    const status = fields.get('status')
    save('student_tasks', {
      title, description: fields.get('description').trim(), subject_id: fields.get('subject_id') || null,
      due_on: fields.get('due_on') || null, priority: Number(fields.get('priority')), status,
      completed_at: status === 'completada' ? item.completed_at || new Date().toISOString() : null,
    }, item.id)
  }}>
    <h2 className="campus-wide">{item.id ? 'Editar tarea' : 'Nueva tarea'}</h2>
    <label className="campus-wide">Título<input name="title" defaultValue={item.title} maxLength={120} required onInput={(event) => event.target.setCustomValidity('')} /></label>
    <label>Materia<select name="subject_id" defaultValue={item.subject_id || ''}><option value="">Sin materia</option>{subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}</select></label>
    <label>Fecha de entrega<input type="date" name="due_on" defaultValue={item.due_on || ''} /></label>
    <label>Prioridad<select name="priority" defaultValue={item.priority || 1}><Options items={priorities} /></select></label>
    <label>Estado<select name="status" defaultValue={item.status || 'pendiente'}><Options items={statuses} /></select></label>
    <label className="campus-wide">Descripción<textarea name="description" rows={3} maxLength={2000} defaultValue={item.description} /></label>
    <div className="campus-actions campus-wide"><PrimaryButton type="submit" busy={busy}>Guardar tarea</PrimaryButton><OutlineButton onClick={cancel} disabled={busy}>Cancelar</OutlineButton></div>
  </form>
}

export function TaskList({ tasks, subjects, edit, remove, save, busy }) {
  const [subject, setSubject] = useState('')
  const [date, setDate] = useState('')
  const [status, setStatus] = useState('')
  const shown = tasks.filter((task) => (!subject || task.subject_id === subject) && (!date || task.due_on === date) && (!status || task.status === status))
  return <section className="campus-stack">
    <div className="campus-card campus-filters">
      <label>Materia<select value={subject} onChange={(event) => setSubject(event.target.value)}><option value="">Todas las materias</option>{subjects.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
      <label>Entrega<input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label>
      <label>Estado<select value={status} onChange={(event) => setStatus(event.target.value)}><option value="">Todos los estados</option><Options items={statuses} /></select></label>
    </div>
    {shown.length === 0 && <p className="campus-card">No hay tareas para esta vista.</p>}
    {shown.map((task) => <article className="campus-card" key={task.id}>
      <h3>{task.title}</h3>
      <p>{subjects.find((item) => item.id === task.subject_id)?.name || 'Sin materia'} · {statuses[task.status]} · Prioridad {priorities[task.priority].toLowerCase()}</p>
      <p>{task.due_on ? dayLabel(task.due_on) : 'Sin fecha de entrega'}</p>
      {task.description && <p className="publication-text">{task.description}</p>}
      <div className="campus-actions">
        <OutlineButton disabled={busy} onClick={() => edit(task)}>Editar</OutlineButton>
        <OutlineButton disabled={busy} onClick={() => save('student_tasks', { status: task.status === 'completada' ? 'pendiente' : 'completada', completed_at: task.status === 'completada' ? null : new Date().toISOString() }, task.id)}>{task.status === 'completada' ? 'Reabrir tarea' : 'Completar tarea'}</OutlineButton>
        <DangerButton disabled={busy} onClick={() => remove('student_tasks', task)}>Eliminar</DangerButton>
      </div>
    </article>)}
  </section>
}

export function Subjects({ subjects, busy, save, remove }) {
  const [editing, setEditing] = useState(null)
  return <section className="campus-card campus-stack"><h2>Mis materias</h2>
    <form key={editing?.id || 'new'} className="campus-form" onSubmit={async (event) => {
      event.preventDefault()
      const form = event.currentTarget
      const name = new FormData(form).get('name').trim()
      const duplicate = subjects.some((item) => item.id !== editing?.id && item.name.toLowerCase() === name.toLowerCase())
      if (!name || duplicate) { form.elements.name.setCustomValidity(duplicate ? 'Ya tienes esta materia.' : 'Escribe un nombre.'); form.reportValidity(); return }
      if (await save('student_subjects', { name }, editing?.id)) { form.reset(); setEditing(null) }
    }}>
      <label>{editing ? 'Editar materia' : 'Nueva materia'}<input name="name" placeholder="Matemática" defaultValue={editing?.name} maxLength={80} required onInput={(event) => event.target.setCustomValidity('')} /></label>
      <PrimaryButton type="submit" busy={busy}>{editing ? 'Guardar materia' : 'Añadir materia'}</PrimaryButton>
      {editing && <OutlineButton onClick={() => setEditing(null)}>Cancelar</OutlineButton>}
    </form>
    {!subjects.length && <p>Añade las materias que usas en tu grado.</p>}
    {subjects.map((item) => <div className="campus-actions" key={item.id}><strong>{item.name}</strong><OutlineButton disabled={busy} onClick={() => setEditing(item)}>Editar</OutlineButton><DangerButton disabled={busy} onClick={() => remove('student_subjects', { ...item, title: item.name })}>Eliminar</DangerButton></div>)}
  </section>
}

export function Calendar({ tasks, events, official, edit, create, initial }) {
  const [date, setDate] = useState(today)
  const [view, setView] = useState(initial)
  return <section className="campus-card campus-stack">
    <h2>{initial === 'proximos' ? 'Próximos siete días' : 'Calendario'}</h2>
    <div className="campus-actions">
      <IconButton label="Periodo anterior" onClick={() => setDate(advance(date, view, -1))}>‹</IconButton><strong>{dayLabel(date)}</strong><IconButton label="Periodo siguiente" onClick={() => setDate(advance(date, view, 1))}>›</IconButton>
      <OutlineButton onClick={() => setDate(today())}>Hoy</OutlineButton>
      <label>Vista <select value={view} onChange={(event) => setView(event.target.value)}><Options items={{ mes: 'Mes', semana: 'Semana', dia: 'Día', proximos: 'Próximos siete días' }} /></select></label>
    </div>
    <div className="campus-calendar" data-mode={view}>{days(date, view).map((day) => {
      const due = tasks.filter((item) => item.due_on === day)
      const entries = events.filter((item) => item.event_on === day)
      const assigned = official.filter((item) => item.due_on === day)
      const count = due.filter((item) => item.status !== 'completada').length + entries.length + assigned.length
      return <article key={day} data-today={day === today()} aria-label={dayLabel(day)}>
        <strong><time dateTime={day}>{day.slice(8)}/{day.slice(5, 7)}</time></strong>
        <p>{count ? count + (count === 1 ? ' actividad' : ' actividades') : 'Sin pendientes'}</p>
        <ul>{due.map((item) => <li key={item.id}><button className="campus-text-button" type="button" onClick={() => edit(item)}>{item.title}{item.status === 'completada' ? ' ✓' : ''}</button></li>)}{entries.map((item) => <li key={item.id}>Evento · {item.title}</li>)}{assigned.map((item) => <li key={item.id}>Escolar · {item.title}</li>)}</ul>
        {create && view !== 'mes' && <button type="button" className="campus-text-button" onClick={() => create({ due_on: day })} aria-label={'Crear tarea para ' + dayLabel(day)}>+ Tarea</button>}
      </article>
    })}</div>
  </section>
}

export function Progress({ tasks, target, date, detailed }) {
  const stats = progress(tasks, date)
  const pending = tasks.filter((item) => item.status !== 'completada')
  const achievements = [
    stats.count > 0 && 'Semana planificada',
    tasks.length - pending.length >= 5 && 'Cinco tareas completadas',
    tasks.some((item) => item.due_on === date) && !pending.some((item) => item.due_on === date) && 'Tareas de hoy al día',
    stats.count > 0 && !pending.some((item) => item.due_on && item.due_on < date) && 'Sin tareas vencidas',
  ].filter(Boolean)
  return <section className="campus-card"><h2>Progreso semanal</h2><p>{stats.finished} de {stats.count} entregas personales de esta semana completadas.</p><progress value={stats.percent} max={100} aria-label="Porcentaje de entregas completadas" /><p>{stats.percent}% · Objetivo personal {stats.completed}/{target}</p>
    {detailed && <><p>{pending.length} pendientes · {tasks.length - pending.length} completadas en total.</p><h3>Últimas cuatro semanas</h3><ul className="campus-list">{[-21, -14, -7, 0].map((offset) => <li key={offset}>Semana del {dayLabel(monday(shift(date, offset)))} · {progress(tasks, shift(date, offset)).completed} completadas</li>)}</ul><h3>Logros personales</h3>{achievements.length ? <ul className="campus-list">{achievements.map((item) => <li key={item}>{item}</li>)}</ul> : <p>Organiza tu semana para ver tus avances.</p>}<p>Indicadores de organización personal.</p></>}
  </section>
}
