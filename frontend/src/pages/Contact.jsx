import PageHero from '../components/PageHero.jsx'
import { school } from '../data/siteData.js'

export default function Contact() {
  function handleSubmit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const fields = new FormData(form)
    const read = (name) => String(fields.get(name) ?? '').trim()
    for (const name of ['nombre', 'asunto', 'mensaje']) {
      if (!read(name)) {
        form.elements.namedItem(name).setCustomValidity('Completa este campo.')
        form.reportValidity()
        return
      }
    }
    const body = `Nombre: ${read('nombre')}\r\nCorreo: ${read('correo')}\r\n\r\n${read('mensaje')}`
    window.location.href = `mailto:${school.email}?subject=${encodeURIComponent(read('asunto'))}&body=${encodeURIComponent(body)}`
  }

  function clearValidation(event) {
    event.target.setCustomValidity('')
  }

  return (
    <>
      <PageHero eyebrow="Contacto" title="Comunícate con el colegio" description="Encuentra los canales que figuran en el padrón del Ministerio de Educación." />
      <section className="section">
        <div className="container institution-intro">
          <div className="contact-panel">
            <h2>Ubicación y canales</h2>
            <p>{school.address}<br />{school.location}</p>
            <p><a href={school.map}>Abrir en Google Maps</a></p>
            <p><a href={`tel:${school.phoneHref}`}>{school.phone}</a></p>
            <p><a href={`mailto:${school.email}`}>{school.email}</a></p>
            <p><a href={school.website}>Sitio del colegio</a></p>
          </div>
          <div className="contact-panel">
            <h2>Redacta una consulta</h2>
            <p>El formulario abre un borrador en tu aplicación de correo para que lo revises y envíes.</p>
            <form className="contact-form" onSubmit={handleSubmit} onInput={clearValidation}>
              <label>Nombre completo<input name="nombre" autoComplete="name" maxLength={100} required /></label>
              <label>Correo electrónico<input name="correo" type="email" autoComplete="email" maxLength={254} required /></label>
              <label>Asunto<input name="asunto" maxLength={120} required /></label>
              <label>Mensaje<textarea name="mensaje" rows={5} maxLength={1500} required /></label>
              <button type="submit" className="btn btn--primary">Abrir borrador de correo</button>
            </form>
          </div>
        </div>
        <div className="container section">
          <h2>Cómo llegar a Los Próceres</h2>
          <p>{school.address}, {school.location}.</p>
          <iframe className="institution-map" title="Mapa de la I.E. N.º 6082 Los Próceres en Santiago de Surco" loading="lazy" referrerPolicy="no-referrer" src={'https://maps.google.com/maps?q=' + encodeURIComponent(school.shortName + ', ' + school.address + ', ' + school.location) + '&output=embed'} />
          <a className="btn btn--ghost" href={'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(school.shortName + ', ' + school.address + ', ' + school.location)}>Cómo llegar en Google Maps</a>
        </div>
      </section>
    </>
  )
}
