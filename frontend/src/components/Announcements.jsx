import { supabase } from '../lib/supabase.js'
import { formatPublicationDate, usePublications } from '../hooks/usePublications.js'
import { demoAnnouncements } from '../campus/demo.js'

const audiences = { estudiante: 'estudiantes', familia: 'familias', docente: 'docentes' }

function publishedAnnouncements(audience) {
  return supabase.from('announcements')
    .select('id,title,content,publish_date,created_at')
    .eq('published', true)
    .in('audience', audience === 'todos' ? ['todos'] : ['todos', audience])
    .order('publish_date', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })
    .abortSignal(AbortSignal.timeout(5000))
}

async function withDemoFallback(audience) {
  const result = await publishedAnnouncements(audience)
  return result.data?.length ? result : demoAnnouncements(audience)
}

export default function Announcements({ role, accountId, demo = false, demoFallback = false }) {
  const audience = audiences[role] || 'todos'
  const query = demo ? demoAnnouncements : demoFallback ? withDemoFallback : publishedAnnouncements
  return <AnnouncementList key={accountId || 'public'} audience={audience} query={query} />
}

function AnnouncementList({ audience, query }) {
  const { rows, loading, error } = usePublications('announcements', audience, query)
  return (
    <section aria-label="Comunicados">
      <h2>Comunicados</h2>
      {loading && <p role="status">Cargando comunicados…</p>}
      {error && <p role="alert">No se pudieron cargar los comunicados.</p>}
      {!loading && !error && rows.length === 0 && <p>No hay comunicados publicados para esta audiencia.</p>}
      <div className="publication-grid">
        {rows.map((item) => (
          <article className="contact-panel" key={item.id}>
            <time dateTime={item.publish_date || item.created_at}>{formatPublicationDate(item.publish_date || item.created_at)}</time>
            <h3>{item.title}</h3>
            <p className="publication-text">{item.content}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
