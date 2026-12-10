import { Link } from 'react-router-dom'
import PageHero from '../components/PageHero.jsx'
import { school } from '../data/siteData.js'

export default function About() {
  return (
    <>
      <PageHero eyebrow="Nosotros" title="Nuestra historia en Santiago de Surco" description="Educación pública para la comunidad de Los Próceres desde 1974." />
      <section className="section">
        <div className="container institution-intro">
          <article>
            <h2>De la iniciativa vecinal al Colegio Nacional 6082</h2>
            <p>Los vecinos de la urbanización Los Próceres promovieron la creación de un colegio para sus hijos. La institución se creó el 11 de junio de 1974 mediante la Resolución Zonal N.º 1124. Ese mismo año se tramitó el nombre Los Próceres.</p>
            <p>En 2024 se celebró el 50.º aniversario en el plantel renovado por el proyecto Escuelas Bicentenario.</p>
            <ol>
              <li><strong>1974.</strong> Creación del Colegio Nacional 6082.</li>
              <li><strong>2023.</strong> Acuerdo para usar aulas temporales durante la obra.</li>
              <li><strong>Septiembre de 2024.</strong> Inauguración de la sede renovada.</li>
              <li><strong>Noviembre de 2024.</strong> Conmemoración de las bodas de oro.</li>
              <li><strong>Marzo de 2026.</strong> Jornada distrital de inicio escolar.</li>
            </ol>
            <a href="https://losproceres.edu.pe/nosotros2/">Reseña histórica del colegio</a>
          </article>
          <article className="card institution-level">
            <h2>Datos de la institución</h2>
            <dl className="institution-facts">
              <dt>Gestión</dt><dd>Pública de gestión directa</dd>
              <dt>Jurisdicción</dt><dd>UGEL 07 San Borja</dd>
              <dt>Código de local</dt><dd>340189</dd>
              <dt>Primaria</dt><dd>0328559</dd>
              <dt>Secundaria</dt><dd>0469205</dd>
              <dt>Turnos</dt><dd>Mañana y tarde</dd>
              <dt>Dirección escolar</dt><dd>Raquel Ramos Centeno, Padrón 2026</dd>
            </dl>
          </article>
        </div>
      </section>
      <section className="section section--sand">
        <div className="container institution-intro">
          <article>
            <h2>Identidad educativa</h2>
            <p>La misión publicada por el colegio destaca la formación integral, la ciudadanía democrática, el cuidado ambiental, la autonomía y las competencias digitales. Su lema es «Estudio, constancia y superación».</p>
            <p>La visión publicada en Identicole plantea para 2027 una escuela reconocida en su comunidad por la formación integral y la continuidad de la trayectoria educativa. La web del colegio destaca el respeto, la responsabilidad y la perseverancia.</p>
            <p><a href="https://identicole.minedu.gob.pe/colegio/mi_colegio/04692050">Consultar la ficha de Identicole</a></p>
            <a href={school.website}>Consultar el sitio del colegio</a>
          </article>
          <article>
            <h2>Espacios para aprender</h2>
            <p>Identicole registra biblioteca, auditorio, sala de música, aula de innovación pedagógica y laboratorio de ciencia y tecnología.</p>
            <a href="https://peip-eb.gob.pe/nuestros_proyectos/ie-6082-los-proceres/">Ver el proyecto Escuelas Bicentenario</a>
          </article>
        </div>
      </section>
      <section className="section"><div className="container"><h2>Encuéntranos en Surco</h2><p>{school.address}, {school.location}.</p><Link to="/contacto">Ubicación y contacto</Link></div></section>
    </>
  )
}
