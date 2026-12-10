import { useMemo, useState } from 'react'
import Reveal from '../components/Reveal.jsx'
import PageHero from '../components/PageHero.jsx'
import SectionHeader from '../components/SectionHeader.jsx'
import Icon from '../components/Icon.jsx'
import NewsCard from '../components/NewsCard.jsx'
import { publishedNews, usePublications } from '../hooks/usePublications.js'

const categories = [
  { id: 'todas', label: 'Todas' },
  { id: 'comunicado', label: 'Comunicados' },
  { id: 'evento', label: 'Eventos' },
  { id: 'noticia', label: 'Noticias' },
]

// Búsqueda sin distinguir mayúsculas ni tildes
const normalize = (text) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')

export default function News() {
  const [category, setCategory] = useState('todas')
  const [query, setQuery] = useState('')
  const { rows: items, loading, error } = usePublications('news', 'all', publishedNews)

  const counts = useMemo(() => {
    const result = { todas: items.length }
    items.forEach((item) => {
      result[item.category] = (result[item.category] || 0) + 1
    })
    return result
  }, [items])

  const filtered = useMemo(() => {
    const q = normalize(query.trim())
    return items.filter((item) => {
      const matchesCategory = category === 'todas' || item.category === category
      const matchesQuery =
        q === '' || normalize(`${item.title} ${item.excerpt || ''} ${item.content || ''}`).includes(q)
      return matchesCategory && matchesQuery
    })
  }, [category, query, items])

  // La publicación destacada solo se muestra aparte cuando no hay filtros activos
  const showFeatured = category === 'todas' && query.trim() === ''
  const featured = showFeatured ? filtered.find((item) => item.featured) : null
  const list = featured ? filtered.filter((item) => item.id !== featured.id) : filtered

  const clearFilters = () => {
    setCategory('todas')
    setQuery('')
  }

  return (
    <>
      <PageHero
        eyebrow="Noticias"
        title="Comunicados, eventos y novedades"
        description="Mantente al tanto de lo que ocurre en la comunidad educativa."
      />

      <section className="section">
        <div className="container news-page">
          <div className="news-page__main">
            <SectionHeader
              eyebrow="Publicaciones"
              title="Encuentra lo que necesitas"
              description="Filtra por categoría o busca por palabra clave."
            />
            <h2 className="visually-hidden">Listado de publicaciones</h2>

            <div className="news-toolbar">
              <div className="filter-chips" role="group" aria-label="Filtrar por categoría">
                {categories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`filter-chip ${category === c.id ? 'is-active' : ''}`}
                    aria-pressed={category === c.id}
                    onClick={() => setCategory(c.id)}
                  >
                    {c.label}
                    <span className="filter-chip__count">{counts[c.id] || 0}</span>
                  </button>
                ))}
              </div>

              <div className="news-search">
                <label htmlFor="news-search" className="visually-hidden">
                  Buscar publicaciones
                </label>
                <input
                  id="news-search"
                  type="search"
                  placeholder="Buscar por palabra clave"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  autoComplete="off"
                />
              </div>
            </div>

            {loading && <p>Cargando noticias...</p>}
            {error && <p role="alert">No se pudieron cargar las noticias.</p>}

            {!loading && !error && (
              <p className="news-status" aria-live="polite">
                Mostrando {filtered.length}{' '}
                {filtered.length === 1 ? 'publicación' : 'publicaciones'}
              </p>
            )}

            {!loading && !error && featured && (
              <Reveal className="news-page__featured">
                <NewsCard item={featured} />
              </Reveal>
            )}

            {!loading && !error && list.length > 0 ? (
              <ul className="news-page__grid">
                {list.map((item, i) => (
                  <Reveal as="li" key={item.id} delay={i * 70}>
                    <NewsCard item={item} />
                  </Reveal>
                ))}
              </ul>
            ) : (
              !loading && !error && !featured && (
                <div className="news-empty">
                  <Icon name="news" size={36} />
                  <h3>No hay publicaciones disponibles</h3>
                  {items.length > 0 && <p>Prueba con otra palabra o cambia de categoría.</p>}
                  {items.length > 0 && <button type="button" className="btn btn--ghost" onClick={clearFilters}>
                    Limpiar filtros
                  </button>}
                </div>
              )
            )}
          </div>


        </div>
      </section>
    </>
  )
}