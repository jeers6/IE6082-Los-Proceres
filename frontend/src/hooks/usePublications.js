import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { archiveNews } from '../data/institutionalNews.js'

export async function publishedNews(mode) {
  const query = supabase.from('news')
    .select('id,title,excerpt,content,category,cover_image_url,publish_date,created_at,featured')
    .eq('published', true)
    .order('publish_date', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })

  if (mode === 'latest') query.limit(3)
  else if (mode !== 'all') {
    if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(mode)) return { data: [] }
    query.eq('id', mode)
  }
  const result = await query.abortSignal(AbortSignal.timeout(5000))
  if (import.meta.env.VITE_CAMPUS_DEMO === 'true' && !result.data?.length) return archiveNews(mode)
  return result
}

export function formatPublicationDate(value) {
  return new Intl.DateTimeFormat('es-PE', { dateStyle: 'long', timeZone: 'America/Lima' })
    .format(new Date(value.length === 10 ? value + 'T12:00:00Z' : value))
}

export function usePublications(table, key, query) {
  const [result, setResult] = useState(null)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const { data, error } = await query(key)
        if (active) setResult({ table, key, rows: data ?? [], error: Boolean(error) })
      } catch {
        if (active) setResult({ table, key, rows: [], error: true })
      }
    }
    load()
    return () => { active = false }
  }, [table, key, query])

  if (result?.table !== table || result.key !== key) return { rows: [], loading: true, error: false }
  return { ...result, loading: false }
}

export const categoryLabel = { comunicado: 'Comunicado', evento: 'Evento', noticia: 'Noticia' }

export function coverUrl(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' ? url.href : undefined
  } catch {
    return undefined
  }
}

