import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import Reveal from '../components/Reveal.jsx'
import PageHero from '../components/PageHero.jsx'
import SectionHeader from '../components/SectionHeader.jsx'
import Icon from '../components/Icon.jsx'
import { supabase } from '../lib/supabase'
import { galleryCategories } from '../campus/data.js'
import { coverUrl } from '../hooks/usePublications.js'

/* ---------- Visor ampliado ---------- */
function Lightbox({ items: list, index, onClose, onNavigate }) {
  const dialogRef = useRef(null)
  const closeRef = useRef(null)
  const touchStartX = useRef(null)
  const total = list.length
  const item = list[index]

  const prev = useCallback(() => onNavigate((index - 1 + total) % total), [index, total, onNavigate])
  const next = useCallback(() => onNavigate((index + 1) % total), [index, total, onNavigate])

  // Al abrir: foco en el botón de cerrar y bloqueo del scroll de fondo
  useEffect(() => {
    closeRef.current?.focus()
    document.body.classList.add('lightbox-open')
    return () => document.body.classList.remove('lightbox-open')
  }, [])

  // Teclado: Esc cierra, flechas navegan, Tab se mantiene dentro del visor
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        onClose()
      } else if (e.key === 'ArrowLeft') {
        prev()
      } else if (e.key === 'ArrowRight') {
        next()
      } else if (e.key === 'Tab') {
        const focusables = dialogRef.current?.querySelectorAll('button:not([disabled])')
        if (!focusables || focusables.length === 0) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, prev, next])

  // Gesto de deslizar en celulares
  const handleTouchStart = (e) => {
    touchStartX.current = e.changedTouches[0].clientX
  }
  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return
    const delta = e.changedTouches[0].clientX - touchStartX.current
    touchStartX.current = null
    if (Math.abs(delta) > 50) {
      if (delta > 0) prev()
      else next()
    }
  }

  return createPortal(
    <div
      className="lightbox"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        ref={dialogRef}
        className="lightbox__dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Visor de galería"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div className="lightbox__bar">
          <p className="lightbox__count" aria-live="polite">
            {index + 1} / {total}
          </p>
          <button
            ref={closeRef}
            type="button"
            className="lightbox__btn"
            onClick={onClose}
            aria-label="Cerrar visor"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
              focusable="false"
            >
              <path d="M6 6l12 12" />
              <path d="M18 6L6 18" />
            </svg>
          </button>
        </div>

        <div className="lightbox__stage">
          <button
            type="button"
            className="lightbox__btn lightbox__btn--prev"
            onClick={prev}
            aria-label="Foto anterior"
          >
            <Icon name="arrow" size={20} />
          </button>

          <figure className="lightbox__figure" key={item.id}>
            <div className="lightbox__media">
              <img src={item.src} alt={item.alt} />
            </div>
            <figcaption className="lightbox__caption">
              <strong>{item.label}</strong>
              {item.description && <p>{item.description}</p>}
            </figcaption>
          </figure>

          <button
            type="button"
            className="lightbox__btn lightbox__btn--next"
            onClick={next}
            aria-label="Foto siguiente"
          >
            <Icon name="arrow" size={20} />
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

/* ---------- Página ---------- */
export default function Gallery() {
  const [openId, setOpenId] = useState(null)
  const [category, setCategory] = useState('')
  const triggerRef = useRef(null)
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function fetchGallery(initial = false) {
      if (initial) setLoading(true)
      setError('')

      try {
        const { data, error: fetchError } = await supabase
          .from('gallery_images')
          .select('*')
          .eq('published', true)
          .order('created_at', { ascending: false })

        if (!active) return

        if (fetchError) {
          setError('No se pudo cargar la galería.')
          setItems([])
        } else {
          const rows = data ?? []
          const paths = rows.map((item) => item.storage_path).filter(Boolean)
          const { data: signed, error: signError } = paths.length
            ? await supabase.storage.from('gallery').createSignedUrls(paths, 60 * 15)
            : { data: [] }
          if (!active) return
          const urls = new Map((signed ?? []).map((item) => [item.path, item.signedUrl]))
          const mapped = rows.map((item) => ({
            id: item.id,
            label: item.title || 'Imagen institucional',
            alt: item.title || 'Imagen de la galería institucional',
            description: item.description,
            category: item.category,
            src: item.storage_path ? urls.get(item.storage_path) : coverUrl(item.public_url),
          })).filter((item) => item.src)
          if (signError || mapped.length !== rows.length) {
            setError('Algunas imágenes no se pudieron cargar. Vuelve a abrir la galería para reintentar.')
          }
          setItems(mapped)
        }
      } catch {
        if (!active) return
        setError('Ocurrió un problema al cargar la galería.')
        setItems([])
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    fetchGallery(true)
    const refresh = window.setInterval(() => fetchGallery(), 12 * 60 * 1000)

    return () => {
      active = false
      window.clearInterval(refresh)
    }
  }, [])

  const visibleItems = category ? items.filter((item) => (item.category || 'general') === category) : items
  const openIndex = visibleItems.findIndex(item => item.id === openId)
  const openViewer = (index, event) => {
    triggerRef.current = event.currentTarget
    setOpenId(visibleItems[index].id)
  }

  const closeViewer = useCallback(() => {
    setOpenId(null)
    // Devuelve el foco a la miniatura desde la que se abrió el visor
    requestAnimationFrame(() => triggerRef.current?.focus())
  }, [])

  return (
    <>
      <PageHero
        eyebrow="Galería"
        title="Actividades e infraestructura en imágenes"
        description="Un recorrido visual por la vida escolar y los espacios de la institución."
      />

      <section className="section">
        <div className="container">
          <SectionHeader
            eyebrow="Fotografías"
            title="Fotografías del colegio"
            description={items.length ? 'Abre una imagen para ampliarla y navegar con las flechas.' : undefined}
          />

          {items.some((item) => item.category) && <div className="filter-chips" role="group" aria-label="Categorías de galería">
            <button className="filter-chip" aria-pressed={!category} onClick={() => setCategory('')}>Todas</button>
            {Object.entries(galleryCategories).filter(([key]) => items.some((item) => (item.category || 'general') === key)).map(([key, label]) => <button className="filter-chip" key={key} aria-pressed={category === key} onClick={() => setCategory(key)}>{label}</button>)}
          </div>}
          {loading && <p role="status">Cargando galería…</p>}
          {error && <p role="alert">{error}</p>}

          {!loading && !error && (
            <p className="gallery-status" aria-live="polite">
              Mostrando {visibleItems.length} {visibleItems.length === 1 ? 'imagen' : 'imágenes'}
            </p>
          )}
          {!loading && !items.length && <p><a href="https://peip-eb.gob.pe/nuestros_proyectos/ie-6082-los-proceres/">Ver las fotografías de la renovación en Escuelas Bicentenario</a></p>}

          {!loading && visibleItems.length > 0 ? (
            <ul className="gallery-grid">
              {visibleItems.map((item, i) => (
                <Reveal as="li" key={item.id} delay={i * 50}>
                  <button
                    type="button"
                    className="gallery-item"
                    onClick={(e) => openViewer(i, e)}
                    aria-label={`Ampliar: ${item.label}`}
                  >
                    <span className="gallery-item__art">
                      <img src={item.src} alt="" loading="lazy" decoding="async" />
                    </span>
                    <span className="gallery-item__cap">
                      <span className="gallery-item__label">{item.label}</span>
                      {item.description && <span>{item.description}</span>}
                    </span>
                  </button>
                </Reveal>
              ))}
            </ul>
          ) : (
            !loading && !error && (
              <p>No hay imágenes publicadas en la galería.</p>
            )
          )}
        </div>
      </section>

      <section className="container">
        <Reveal className="cta-banner">
          <div>
            <h2 className="cta-banner__title">¿Tienes consultas sobre el colegio?</h2>
            <p>Escríbenos y te responderemos con información oficial.</p>
          </div>
          <Link to="/contacto" className="btn btn--primary">
            Ir a contacto <Icon name="arrow" size={18} />
          </Link>
        </Reveal>
      </section>

      {openIndex >= 0 && (
        <Lightbox
          items={visibleItems}
          index={openIndex}
          onClose={closeViewer}
          onNavigate={index => setOpenId(visibleItems[index].id)}
        />
      )}
    </>
  )
}
