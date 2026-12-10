import { useState } from 'react'
import { PrimaryButton, OutlineButton, DangerButton } from '../components/Button.jsx'
import { useRecords } from './useRecords.js'
import { supabase } from '../lib/supabase.js'
import { dayLabel } from './model.js'
import { demoAssignments, demoEvents, writeDemo } from './demo.js'

export function Publishing({ table, query, group, allowed = true, onChanged, demo = false }) {
  const calendar = table === 'school_events'
  const model = useRecords(table, query, group || '')
  const [editor, setEditor] = useState(null)
  const [filter, setFilter] = useState('')
  const [page, setPage] = useState(0)
  const field = calendar ? 'event_on' : 'due_on'
  const list = model.rows.filter((item) => item.title.toLowerCase().includes(filter.trim().toLowerCase()))
  const current = Math.min(page, Math.max(0, Math.ceil(list.length / 8) - 1))

  function changeLocal(id, payload) {
    const rows = calendar ? demoEvents('editor') : demoAssignments()
    const next = !payload ? rows.filter(row => row.id !== id)
      : id ? rows.map(row => row.id === id ? { ...row, ...payload } : row)
      : [...rows, { ...payload, id: crypto.randomUUID(), ...(group && { group_id: group }) }]
    writeDemo(calendar ? 'events' : 'assignments', next)
    return {}
  }

  async function save(event) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const title = data.get('title').trim()
    if (!title) { form.elements.title.setCustomValidity('Escribe un título.'); form.reportValidity(); return }
    const payload = { title, description: data.get('description').trim(), [field]: data.get(field) || null, published: data.has('published') }
    if (calendar) Object.assign(payload, { location: data.get('location').trim(), event_time: data.get('event_time') || null })
    const saved = await model.mutate(() => demo ? changeLocal(editor.id, payload) : editor.id
      ? supabase.from(table).update(payload).eq('id', editor.id).select('id').single()
      : supabase.from(table).insert(group ? { ...payload, group_id: group } : payload).select('id').single())
    if (saved) { setEditor(null); onChanged?.() }
  }

  return <section className="campus-card campus-stack">
    <h2>{calendar ? 'Eventos institucionales' : 'Actividades del grupo'}</h2>
    {model.loading && <p role="status">Cargando contenido…</p>}
    {model.error && <p role="alert">No se pudo consultar el contenido. Comprueba la migración del campus.</p>}
    {model.notice && <p role={model.notice.error ? 'alert' : 'status'}>{model.notice.text}</p>}
    {allowed && !model.error && !editor && <div><PrimaryButton onClick={() => setEditor({})}> {calendar ? 'Nuevo evento' : 'Nueva actividad'} </PrimaryButton></div>}
    {editor && <form key={editor.id || 'new'} className="campus-form" onSubmit={save}>
      <label className="campus-wide">Título<input name="title" maxLength={120} defaultValue={editor.title} required onInput={(event) => event.target.setCustomValidity('')} /></label>
      <label>Fecha<input name={field} type="date" defaultValue={editor[field] || ''} required={calendar} /></label>
      {calendar && <><label>Hora<input name="event_time" type="time" defaultValue={editor.event_time?.slice(0, 5) || ''} /></label><label>Lugar<input name="location" maxLength={160} defaultValue={editor.location} /></label></>}
      <label className="campus-wide">Descripción<textarea name="description" maxLength={2000} rows={3} defaultValue={editor.description} /></label>
      <label><span><input name="published" type="checkbox" defaultChecked={editor.published} /> Publicar</span></label>
      <div className="campus-actions"><PrimaryButton type="submit" busy={model.busy}>Guardar</PrimaryButton><OutlineButton disabled={model.busy} onClick={() => setEditor(null)}>Cancelar</OutlineButton></div>
    </form>}
    <div className="campus-filters"><label>Buscar por título<input type="search" value={filter} onChange={(event) => { setFilter(event.target.value); setPage(0) }} /></label></div>
    {!model.loading && !model.error && !list.length && <p>No hay resultados.</p>}
    {list.slice(current * 8, current * 8 + 8).map((item) => <article className="campus-record" key={item.id}>
      <h3>{item.title}</h3><p>{item.published ? 'Publicado' : 'Borrador'} · {item[field] ? dayLabel(item[field]) : 'Sin fecha'}</p>
      {item.description && <p className="publication-text">{item.description}</p>}
      {allowed && <div className="campus-actions"><OutlineButton disabled={model.busy} onClick={() => setEditor(item)}>Editar</OutlineButton><DangerButton disabled={model.busy} onClick={async () => {
        if (!window.confirm('¿Eliminar «' + item.title + '»?')) return
        if (await model.mutate(() => demo ? changeLocal(item.id) : supabase.from(table).delete().eq('id', item.id).select('id').single())) { if (editor?.id === item.id) setEditor(null); onChanged?.() }
      }}>Eliminar</DangerButton></div>}
    </article>)}
    {list.length > 8 && <div className="campus-actions"><OutlineButton disabled={current === 0} onClick={() => setPage(current - 1)}>Anterior</OutlineButton><span>Página {current + 1} de {Math.ceil(list.length / 8)}</span><OutlineButton disabled={(current + 1) * 8 >= list.length} onClick={() => setPage(current + 1)}>Siguiente</OutlineButton></div>}
  </section>
}
