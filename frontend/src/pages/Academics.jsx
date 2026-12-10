import { Link, useSearchParams } from 'react-router-dom'
import Reveal from '../components/Reveal.jsx'
import PageHero from '../components/PageHero.jsx'
import SectionHeader from '../components/SectionHeader.jsx'
import Icon from '../components/Icon.jsx'

// Estructura y áreas basadas en el Currículo Nacional de la Educación Básica del Perú.
// Son datos REFERENCIALES: confirmar con el plan de estudios de la I.E. N.º 6082.
const levels = [
  {
    id: 'primaria',
    label: 'Primaria',
    grades: ['1.º', '2.º', '3.º', '4.º', '5.º', '6.º'],
    intro:
      'Nivel en el que niñas y niños consolidan las bases del aprendizaje: lectura, escritura, pensamiento matemático y convivencia.',
    areas: [
      'Matemática',
      'Comunicación',
      'Personal Social',
      'Ciencia y Tecnología',
      'Arte y Cultura',
      'Educación Física',
      'Educación Religiosa',
      'Inglés',
    ],
  },
  {
    id: 'secundaria',
    label: 'Secundaria',
    grades: ['1.º', '2.º', '3.º', '4.º', '5.º'],
    intro:
      'Nivel que acompaña a las y los adolescentes en el desarrollo de pensamiento crítico, autonomía y proyecto de vida.',
    areas: [
      'Matemática',
      'Comunicación',
      'Inglés',
      'Ciencias Sociales',
      'Desarrollo Personal, Ciudadanía y Cívica',
      'Ciencia y Tecnología',
      'Arte y Cultura',
      'Educación Física',
      'Educación Religiosa',
      'Educación para el Trabajo',
    ],
  },
]

const approach = [
  { icon: 'book', title: 'Comunicación y pensamiento matemático', text: 'Leer de manera crítica, comunicar ideas y resolver problemas en contextos cotidianos.' },
  { icon: 'users', title: 'Convivencia y ciudadanía', text: 'Participar en la comunidad, construir acuerdos y respetar la diversidad.' },
  { icon: 'star', title: 'Autonomía y competencias digitales', text: 'Organizar el propio aprendizaje y desenvolverse en entornos virtuales.' },
]

export default function Academics() {
  const [params, setParams] = useSearchParams()
  const active = params.get('nivel') === 'secundaria' ? 'secundaria' : 'primaria'
  const setActive = (id) => setParams({ nivel: id }, { replace: true, preventScrollReset: true })
  const level = levels.find((l) => l.id === active)

  // Navegación por teclado entre pestañas (flechas izquierda/derecha)
  const handleKeyDown = (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const index = levels.findIndex((l) => l.id === active)
    const step = e.key === 'ArrowRight' ? 1 : -1
    const next = levels[(index + step + levels.length) % levels.length]
    setActive(next.id)
    document.getElementById(`tab-${next.id}`)?.focus()
  }

  return (
    <>
      <PageHero
        eyebrow="Oferta educativa"
        title="Primaria y Secundaria"
        description="Conoce los niveles que ofrece la institución y las áreas de aprendizaje de cada uno."
      />

      {/* ---------- Niveles ---------- */}
      <section className="section">
        <div className="container">
          <SectionHeader
            eyebrow="Niveles"
            title="Elige un nivel para ver el detalle"
            description="Consulta los grados y las áreas del Currículo Nacional de Educación Básica Regular para cada nivel."
          />

          <div className="tabs" role="tablist" aria-label="Niveles educativos" onKeyDown={handleKeyDown}>
            {levels.map((l) => (
              <button
                key={l.id}
                id={`tab-${l.id}`}
                type="button"
                role="tab"
                aria-selected={active === l.id}
                aria-controls={`panel-${l.id}`}
                tabIndex={active === l.id ? 0 : -1}
                className={`tab ${active === l.id ? 'is-active' : ''}`}
                onClick={() => setActive(l.id)}
              >
                {l.label}
              </button>
            ))}
          </div>

          <div
            key={level.id}
            id={`panel-${level.id}`}
            role="tabpanel"
            aria-labelledby={`tab-${level.id}`}
            className="tab-panel"
          >
            <div className="tab-panel__main">
              <h3 className="tab-panel__title">{level.label}</h3>
              <p>{level.intro}</p>

              <h4 className="tab-panel__sub">Grados</h4>
              <ul className="grade-chips">
                {level.grades.map((g) => (
                  <li key={g} className="grade-chip">{g}</li>
                ))}
              </ul>

              <p className="tab-panel__note">El Padrón 2026 registra turnos de mañana y tarde.</p>
            </div>

            <div className="tab-panel__areas">
              <h4 className="tab-panel__sub">Áreas del Currículo Nacional</h4>
              <ul className="areas-grid">
                {level.areas.map((a) => (
                  <li key={a} className="area-item">
                    <Icon name="check" size={18} />
                    <span>{a}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Enfoque ---------- */}
      <section className="section section--sand">
        <div className="container">
          <SectionHeader
            eyebrow="Enfoque"
            title="Competencias para la vida escolar"
            description="El Currículo Nacional promueve competencias en todas las etapas de la Educación Básica Regular."
          />
          <ul className="approach-grid">
            {approach.map((a, i) => (
              <Reveal as="li" key={a.title} className="approach-card" delay={i * 90}>
                <span className="approach-card__icon"><Icon name={a.icon} size={24} /></span>
                <h3>{a.title}</h3>
                <p>{a.text}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <div className="container section"><a href="https://www.gob.pe/institucion/minedu/colecciones/69390-programas-curriculares-de-la-educacion-basica-regular">Programas curriculares oficiales del MINEDU</a></div>

      <section className="container">
        <Reveal className="cta-banner">
          <div>
            <h2 className="cta-banner__title">¿Tienes preguntas sobre la matrícula?</h2>
            <p>Contáctanos para recibir información oficial del colegio.</p>
          </div>
          <Link to="/contacto" className="btn btn--primary">
            Ir a contacto <Icon name="arrow" size={18} />
          </Link>
        </Reveal>
      </section>
    </>
  )
}