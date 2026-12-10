import { Link } from 'react-router-dom'
import Announcements from '../components/Announcements.jsx'
import { publishedNews, usePublications } from '../hooks/usePublications.js'
import { dayLabel } from './model.js'
import { archiveNews } from '../data/institutionalNews.js'

export function EventList({ rows, loading, error }) {
  return <section className="campus-card"><h2>Próximos eventos</h2>
    {loading && <p role="status">Cargando actividades…</p>}
    {error && <p role="alert">La agenda institucional no está disponible.</p>}
    {!loading && !error && !rows.length && <p>No hay próximos eventos publicados.</p>}
    {rows.map((event) => <article key={event.id}><h3>{event.title}</h3><p><time dateTime={event.event_on}>{dayLabel(event.event_on)}</time>{event.event_time && ' · ' + event.event_time.slice(0, 5)}{event.location && ' · ' + event.location}</p>{event.description && <p className="publication-text">{event.description}</p>}</article>)}
  </section>
}

export function Life({ upcoming, role, owner, demo }) {
  const news = usePublications('news', 'latest', demo ? archiveNews : publishedNews)
  return <div className="campus-stack"><EventList {...upcoming} />
    <section className="campus-card"><h2>Novedades institucionales</h2>
      {news.loading && <p role="status">Cargando noticias…</p>}
      {news.error && <p role="alert">No se pudieron consultar las noticias.</p>}
      {!news.loading && !news.error && !news.rows.length && <p>No hay noticias publicadas.</p>}
      <ul className="campus-list">{news.rows.map((item) => <li key={item.id}><Link to={'/noticias/' + item.id}>{item.title}</Link></li>)}</ul>
    </section><div className="campus-card"><Announcements role={role} accountId={owner} demo={demo} /></div>
  </div>
}
