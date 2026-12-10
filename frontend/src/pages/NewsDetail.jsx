import { Link, useParams } from 'react-router-dom'
import PageHero from '../components/PageHero.jsx'
import { categoryLabel, coverUrl, formatPublicationDate, publishedNews, usePublications } from '../hooks/usePublications.js'

export default function NewsDetail() {
  const { id } = useParams()
  const { rows, loading, error } = usePublications('news', id, publishedNews)
  const item = rows[0]
  const source = item?.content?.match(/\n\nFuente: (https:\/\/\S+)$/)

  return (
    <>
      <PageHero eyebrow={item ? categoryLabel[item.category] : 'Noticias'} title={item?.title ?? 'Publicación institucional'} />
      <div className="section container">
        <Link to="/noticias">Volver a noticias</Link>
        {loading && <p role="status">Cargando publicación…</p>}
        {error && <p role="alert">No se pudo cargar la publicación.</p>}
        {!loading && !error && !item && <p>Esta publicación no está disponible.</p>}
        {item && (
          <article className="publication-detail">
            <time dateTime={item.publish_date || item.created_at}>{formatPublicationDate(item.publish_date || item.created_at)}</time>
            {item.excerpt && <p><strong>{item.excerpt}</strong></p>}
            {coverUrl(item.cover_image_url) && <img src={coverUrl(item.cover_image_url)} alt="" />}
            <p className="publication-text">{source ? item.content.slice(0, source.index) : item.content}</p>
            {source && <p><a href={coverUrl(source[1])}>Consultar la fuente original</a></p>}
          </article>
        )}
      </div>
    </>
  )
}
