import { Link } from 'react-router-dom'
import { categoryLabel, coverUrl, formatPublicationDate } from '../hooks/usePublications.js'

export default function NewsCard({ item }) {
  const cover = coverUrl(item.cover_image_url)
  const date = item.publish_date || item.created_at
  return (
    <article className={`news-card news-card--${item.category}`}>
      {cover && <img className="publication-cover" src={cover} alt="" loading="lazy" />}
      <div className="news-card__band">
        <span className="news-card__tag">{categoryLabel[item.category]}</span>
        {item.featured && <span className="news-featured__flag">Destacado</span>}
      </div>
      <div className="news-card__body">
        <time className="news-card__date" dateTime={date}>{formatPublicationDate(date)}</time>
        <h3 className="news-card__title"><Link to={`/noticias/${item.id}`}>{item.title}</Link></h3>
        {item.excerpt && <p>{item.excerpt}</p>}
      </div>
    </article>
  )
}
