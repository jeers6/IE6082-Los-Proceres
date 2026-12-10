import { Link } from 'react-router-dom'
import { school } from '../data/siteData.js'
import { campusSettings, events } from '../campus/data.js'
import { EventList } from '../campus/Life.jsx'
import { today } from '../campus/model.js'
import NewsCard from '../components/NewsCard.jsx'
import Announcements from '../components/Announcements.jsx'
import { publishedNews, usePublications } from '../hooks/usePublications.js'
import { demoEvents } from '../campus/demo.js'

const demo = import.meta.env.VITE_CAMPUS_DEMO === 'true'
const homeEvents = async (date) => {
  const result = await events(date).abortSignal(AbortSignal.timeout(5000))
  return demo && result.error ? { data: demoEvents(date) } : result
}

export default function Home() {
  const { rows, loading, error } = usePublications('news', 'latest', publishedNews)
  const agenda = usePublications('school_events', today(), homeEvents)
  const settings = usePublications('portal_settings', 'home', campusSettings).rows[0]
  return (
    <>
      <section className="institution-hero">
        <div className="container institution-hero__inner">
          <div>
            <p className="eyebrow">Santiago de Surco · Lima</p>
            <h1>{school.name}</h1>
            <p className="institution-hero__lead">Estudio, constancia y superación.</p>
            <div className="hero__actions">
              <Link to="/campus" className="btn btn--primary">Entrar a Campus Próceres</Link>
              {import.meta.env.VITE_CAMPUS_DEMO === 'true' && <Link to="/campus-demo" className="btn institution-hero__secondary">Abrir demostración</Link>}
              <Link to="/oferta-educativa" className="btn institution-hero__secondary">Oferta educativa</Link>
            </div>
          </div>
          {import.meta.env.VITE_FACHADA_INSTITUCIONAL === 'true' ? <img className="institution-hero__photo" src="/institucion/fachada.webp" alt="Fachada de la I.E. Los Próceres" fetchPriority="high" /> : <div className="institution-hero__edition">
            <span>Desde</span>
            <strong>1974</strong>
            <span>Educación pública en Surco</span>
          </div>}
        </div>
      </section>
      <nav className="container campus-grid school-quick-links" aria-label="Accesos rápidos">
        <Link className="card institution-level" to="/campus"><h2>Campus Próceres</h2><p>Organiza tus tareas y tu semana.</p></Link>
        <Link className="card institution-level" to="/noticias"><h2>Noticias y comunicados</h2><p>Consulta las novedades de la comunidad.</p></Link>
        <Link className="card institution-level" to="/contacto"><h2>Ubicación y contacto</h2><p>{school.address}</p></Link>
      </nav>
      <section className="section">
        <div className="container institution-intro">
          <div>
            <h2>Una escuela que nació de su comunidad</h2>
            <p>Los vecinos de la urbanización Los Próceres impulsaron la creación del colegio. Hoy la institución ofrece educación primaria y secundaria y forma parte del programa Escuelas Bicentenario.</p>
            <Link to="/nosotros">Conoce su historia</Link>
          </div>
          <div className="grid grid--2">
            <Link className="card institution-level" to="/oferta-educativa?nivel=primaria"><h3>Primaria</h3><p>1.º a 6.º grado</p></Link>
            <Link className="card institution-level" to="/oferta-educativa?nivel=secundaria"><h3>Secundaria</h3><p>1.º a 5.º grado</p></Link>
          </div>
        </div>
      </section>
      <section className="section section--sand">
        <div className="container">
          <h2>Noticias recientes</h2>
          {loading && <p role="status">Cargando noticias…</p>}
          {error && <p role="alert">No se pudieron cargar las noticias.</p>}
          {!loading && !error && rows.length === 0 && <p>No hay noticias publicadas.</p>}
          <div className="grid grid--3 publication-grid">{rows.map((item) => <NewsCard key={item.id} item={item} />)}</div>
          <Link to="/noticias">Ver todas las noticias</Link>
        </div>
      </section>
      <section className="section">
        <div className="container campus-grid">
          {settings?.show_events !== false && <EventList {...agenda} />}
          {settings?.show_announcements !== false && <div className="campus-card"><Announcements demoFallback={demo} /></div>}
        </div>
      </section>
      <section className="section section--sand">
        <div className="container">
          <h2>Inicio del año escolar 2026</h2>
          <p>El 16 de marzo, el colegio recibió a su comunidad educativa en la jornada de apertura organizada por la Municipalidad de Santiago de Surco.</p>
          <a href="https://www.munisurco.gob.pe/surco-dio-inicio-al-ano-escolar-2026-en-el-colegio-los-proceres/">Leer la publicación de la municipalidad</a>
        </div>
      </section>
      <section className="container cta-banner">
        <div><h2 className="cta-banner__title">Información para estudiantes y familias</h2><p>Consulta sobre matrícula, trámites académicos o cómo llegar al colegio.</p></div>
        <Link to="/contacto" className="btn btn--primary">Consultar al colegio</Link>
      </section>
    </>
  )
}
