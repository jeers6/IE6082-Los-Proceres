import { useCallback, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { PrimaryButton, OutlineButton, DangerButton } from '../components/Button.jsx'
import { Publishing } from './Publishing.jsx'
import { useRecords } from './useRecords.js'
import { campusSettings } from './data.js'
import { today } from './model.js'

const eventQuery = () => supabase.from('school_events').select('*').order('event_on', { ascending: false })


export function AdminEvents() {
  return <Publishing table="school_events" query={eventQuery} />
}

async function metrics() {
  const definitions = [
    ['Usuarios registrados', supabase.from('profiles').select('id', { count: 'exact', head: true })],
    ['Noticias publicadas', supabase.from('news').select('id', { count: 'exact', head: true }).eq('published', true)],
    ['Comunicados activos', supabase.from('announcements').select('id', { count: 'exact', head: true }).eq('published', true)],
    ['Imágenes publicadas', supabase.from('gallery_images').select('id', { count: 'exact', head: true }).eq('published', true)],
    ['Próximos eventos', supabase.from('school_events').select('id', { count: 'exact', head: true }).eq('published', true).gte('event_on', today())],
  ]
  const rows = await Promise.all(definitions.map(async ([label, response]) => {
    try { const { count, error } = await response; return { label, count: error ? null : count } }
    catch { return { label, count: null } }
  }))
  const activity = await Promise.all(['news', 'announcements', 'gallery_images', 'school_events'].map(async (table) => {
    try {
      const { data } = await supabase.from(table).select('id,title,created_at').order('created_at', { ascending: false }).limit(2)
      return (data || []).map((row) => ({ ...row, table }))
    } catch { return [] }
  }))
  return { data: [{ rows, activity: activity.flat().sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 6) }] }
}
const activityNames = { news: 'Noticia', announcements: 'Comunicado', gallery_images: 'Imagen', school_events: 'Evento' }

export function AdminSummary({ query = metrics }) {
  const { rows, loading, error } = useRecords('admin_summary', query)
  const result = rows[0]
  return <section className="campus-stack"><h2>Resumen de gestión</h2>
    {loading && <p role="status">Consultando indicadores…</p>}
    {error && <p role="alert">No se pudo consultar la actividad.</p>}
    {result && <>
      <div className="campus-grid">{result.rows.map((item) => <article className="campus-card admin-stat" key={item.label}><p>{item.label}</p><strong>{item.count ?? 'Sin datos'}</strong></article>)}</div>
      <section className="campus-card"><h2>Últimos registros de contenido</h2>
        {result.activity.length ? <ul className="campus-list">{result.activity.map((item) => <li key={item.table + item.id}><strong>{activityNames[item.table]}</strong> · {item.title || 'Sin título'} · <time dateTime={item.created_at}>{new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', dateStyle: 'medium' }).format(new Date(item.created_at))}</time></li>)}</ul> : <p>No hay actividad disponible.</p>}
      </section>
    </>}
  </section>
}

export function AdminSettings() {
  const model = useRecords('portal_settings', campusSettings)
  const item = model.rows[0]
  return <section className="campus-card campus-stack"><h2>Configuración institucional</h2>
    {model.loading && <p role="status">Cargando configuración…</p>}
    {!model.loading && (!item || model.error) && <p role="alert">La configuración requiere la migración del campus.</p>}
    {model.notice && <p role={model.notice.error ? 'alert' : 'status'}>{model.notice.text}</p>}
    {item && <form className="campus-form" onSubmit={(event) => {
      event.preventDefault()
      const fields = new FormData(event.currentTarget)
      model.mutate(() => supabase.from('portal_settings').update({ show_events: fields.has('events'), show_announcements: fields.has('announcements') }).eq('id', 1).select('id').single())
    }}>
      <label><span><input type="checkbox" name="events" defaultChecked={item.show_events} /> Mostrar agenda en Inicio</span></label>
      <label><span><input type="checkbox" name="announcements" defaultChecked={item.show_announcements} /> Mostrar comunicados en Inicio</span></label>
      <PrimaryButton type="submit" busy={model.busy}>Guardar configuración</PrimaryButton>
    </form>}
  </section>
}

const groupsQuery = () => supabase.from('class_groups').select('*').order('name')
export function AdminGroups({ users }) {
  const model = useRecords('class_groups', groupsQuery)
  const [selection, setSelection] = useState('')
  const group = model.rows.find((item) => item.id === selection) || model.rows[0]
  return <div className="campus-stack"><section className="campus-card campus-stack"><h2>Grupos autorizados</h2>
    {model.loading && <p role="status">Cargando grupos…</p>}
    {model.error && <p role="alert">No se pudieron consultar los grupos.</p>}
    {model.notice && <p role={model.notice.error ? 'alert' : 'status'}>{model.notice.text}</p>}
    {!model.error && <form className="campus-form" onSubmit={async (event) => {
      event.preventDefault()
      const form = event.currentTarget
      const name = new FormData(form).get('name').trim()
      if (!name) { form.elements.name.setCustomValidity('Ingresa un nombre.'); form.reportValidity(); return }
      if (await model.mutate(() => supabase.from('class_groups').insert({ name }).select('id').single())) form.reset()
    }}>
      <label>Nuevo grupo<input name="name" maxLength={100} required onInput={(event) => event.target.setCustomValidity('')} /></label><PrimaryButton type="submit" busy={model.busy}>Crear grupo</PrimaryButton>
    </form>}
    {group && <label>Administrar grupo <select value={group.id} onChange={(event) => setSelection(event.target.value)}>{model.rows.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}
  </section>{group && <GroupMembers key={group.id} group={group} users={users} />}</div>
}
function GroupMembers({ group, users }) {
  const query = useCallback(() => supabase.from('class_memberships').select('profile_id,can_publish').eq('group_id', group.id), [group.id])
  const list = useRecords('class_memberships', query, group.id)
  const eligible = users.filter((user) => ['estudiante','docente'].includes(user.role) && !list.rows.some((member) => member.profile_id === user.id))
  const [memberId, setMemberId] = useState('')
  const selected = eligible.find((user) => user.id === memberId)

  return <section className="campus-card campus-stack">
    <h2>Integrantes de {group.name}</h2>
    {list.loading && <p role="status">Cargando integrantes…</p>}
    {list.error && <p role="alert">No se pudieron consultar los integrantes.</p>}
    {list.notice && <p role={list.notice.error ? 'alert' : 'status'}>{list.notice.text}</p>}
    <form className="campus-form" onSubmit={async (event) => {
      event.preventDefault()
      if (!selected) return
      const can_publish = selected.role === 'docente' && new FormData(event.currentTarget).has('publish')
      if (await list.mutate(() => supabase.from('class_memberships').insert({ group_id: group.id, profile_id: selected.id, can_publish }).select('profile_id').single())) setMemberId('')
    }}>
      <label>Cuenta<select required value={selected ? memberId : ''} onChange={(event) => setMemberId(event.target.value)}><option value="">Selecciona una cuenta</option>{eligible.map((user) => <option key={user.id} value={user.id}>{user.full_name} · {user.role} · {user.id.slice(0, 8)}</option>)}</select></label>
      {selected?.role === 'docente' && <label><span><input type="checkbox" name="publish" /> Puede publicar</span></label>}
      <PrimaryButton type="submit" busy={list.busy} disabled={!selected}>Asignar al grupo</PrimaryButton>
    </form>
    {!list.loading && !list.error && !list.rows.length && <p>Este grupo aún no tiene integrantes.</p>}
    {list.rows.map((item) => {
      const user = users.find((account) => account.id === item.profile_id)
      const scope = () => supabase.from('class_memberships')
      return <div key={item.profile_id} className="campus-actions"><strong>{user?.full_name || 'Cuenta registrada'}</strong>
        {user?.role === 'docente' && <OutlineButton disabled={list.busy} onClick={() => list.mutate(() => scope().update({ can_publish: !item.can_publish }).eq('group_id', group.id).eq('profile_id', item.profile_id).select('profile_id').single())}>{item.can_publish ? 'Revocar publicación' : 'Permitir publicación'}</OutlineButton>}
        <DangerButton disabled={list.busy} onClick={() => {
          if (window.confirm('¿Retirar a esta cuenta del grupo?')) list.mutate(() => scope().delete().eq('group_id', group.id).eq('profile_id', item.profile_id).select('profile_id').single())
        }}>Retirar</DangerButton>
      </div>
    })}
  </section>
}
