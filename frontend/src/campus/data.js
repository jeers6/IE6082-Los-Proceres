import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { demoOrganizer, readDemo, writeDemo } from './demo.js'
const tables = ['student_tasks', 'student_subjects', 'student_preferences']
const empty = Object.fromEntries(tables.map((table) => [table, []]))
const demoKey = 'v1'
const localOrganizer = () => ({ ...empty, ...readDemo(demoKey, demoOrganizer()) })

export function useOrganizer(owner, demo) {
  const [state, setState] = useState(null)
  const [revision, reload] = useState(0)
  const key = demo ? demoKey : owner
  useEffect(() => {
    if (!key) return
    let active = true
    async function load() {
      try {
        const rows = demo ? localOrganizer() : Object.fromEntries(await Promise.all(tables.map(async (table) => {
          const { data, error } = await supabase.from(table).select('*').eq('owner_id', owner)
          if (error) throw error
          return [table, data]
        })))
        if (active) setState({ key, revision, rows })
      } catch {
        if (active) setState({ key, revision, error: 'No se pudo cargar el organizador. Comprueba la conexión y las migraciones del campus.' })
      }
    }
    load()
    return () => { active = false }
  }, [owner, demo, key, revision])
  async function save(table, values, id, remove = false) {
    if (demo) {
      const rows = localOrganizer()
      if (remove) rows[table] = rows[table].filter((row) => row.id !== id)
      else if (table === 'student_preferences') rows[table] = [values]
      else if (id) rows[table] = rows[table].map((row) => row.id === id ? { ...row, ...values } : row)
      else rows[table] = [...rows[table], { ...values, id: crypto.randomUUID() }]
      if (table === 'student_subjects' && remove) rows.student_tasks = rows.student_tasks.map((row) => row.subject_id === id ? { ...row, subject_id: null } : row)
      writeDemo(demoKey, rows)
    } else {
      const query = supabase.from(table)
      const response = await (remove ? query.delete().eq('id', id).eq('owner_id', owner).select('id').single()
        : table === 'student_preferences' ? query.upsert({ ...values, owner_id: owner }).select('owner_id').single()
        : id ? query.update(values).eq('id', id).eq('owner_id', owner).select('id').single()
        : query.insert({ ...values, owner_id: owner }).select('id').single())
      if (response.error) throw response.error
    }
    reload((value) => value + 1)
  }
  const current = state?.key === key ? state : null
  return { rows: current?.rows || empty, error: current?.error, loading: Boolean(key && (!current || (current.error && current.revision !== revision))), save, retry: () => reload((value) => value + 1) }
}

export function events(from = 'all') {
  const query = supabase.from('school_events').select('id,title,description,event_on,event_time,location').eq('published', true).order('event_on').order('event_time')
  return from === 'all' ? query : query.gte('event_on', from).limit(12)
}
export function assignments() {
  return supabase.from('class_assignments').select('id,title,description,due_on,group_id,published').eq('published', true).order('due_on')
}

export const galleryCategories = { general: 'General', infraestructura: 'Infraestructura', actividades: 'Actividades', eventos: 'Eventos' }
export const gallerySupport = () => supabase.from('gallery_images').select('category').limit(0)
export const campusSettings = () => supabase.from('portal_settings').select('show_events,show_announcements').eq('id', 1)
