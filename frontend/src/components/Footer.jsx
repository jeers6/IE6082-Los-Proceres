import { Link } from 'react-router-dom'
import Logo from './Logo.jsx'
import { school, navLinks } from '../data/siteData.js'

const year = new Date().getFullYear()

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container site-footer__grid">
        <div className="site-footer__about">
          <div className="brand brand--light">
            <Logo className="brand__mark" />
            <span className="brand__text">
              <span className="brand__name">Los Próceres</span>
              <span className="brand__sub">I.E. N.º 6082 · Surco</span>
            </span>
          </div>
          <p>
            {school.name}. {school.location}.
          </p>
        </div>

        <nav aria-label="Enlaces del pie de página">
          <h2 className="site-footer__title">Explora</h2>
          <ul className="site-footer__list">
            {navLinks.map((link) => (
              <li key={link.to}>
                <Link to={link.to}>{link.label}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="site-footer__title">Contacto</h2>
          <ul className="site-footer__list">
            <li>{school.address}</li>
            <li><a href={`tel:${school.phoneHref}`}>{school.phone}</a></li>
            <li><a href={`mailto:${school.email}`}>{school.email}</a></li>
            <li><a href={school.website}>Sitio del colegio</a></li>
          </ul>
        </div>
      </div>

      <div className="site-footer__bottom">
        <div className="container site-footer__bottom-inner">
          <p>© {year} {school.shortName}. Todos los derechos reservados.</p>
          <p className="site-footer__note">
            Proyecto universitario.
          </p>
        </div>
      </div>
    </footer>
  )
}