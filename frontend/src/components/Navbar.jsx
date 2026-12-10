
import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import Logo from './Logo.jsx'
import { school, navLinks } from '../data/siteData.js'
import { supabase } from '../lib/supabase'

export default function Navbar() {
  const [menuPath, setMenuPath] = useState(null)
  const [scrolled, setScrolled] = useState(false)
  const [session, setSession] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [loggingOut, setLoggingOut] = useState(false)

  const { pathname } = useLocation()
  const navigate = useNavigate()

  const open = menuPath === pathname

  // Sombra al hacer scroll
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)

    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })

    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Bloqueo de scroll y cierre con Escape
  useEffect(() => {
    if (!open) return

    document.body.classList.add('menu-open')

    const onKey = (e) => {
      if (e.key === 'Escape') setMenuPath(null)
    }

    window.addEventListener('keydown', onKey)

    return () => {
      document.body.classList.remove('menu-open')
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  // Detectar sesión de Supabase
  useEffect(() => {
    let active = true

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        if (!active) return

        setSession(newSession)
        setAuthLoading(false)
      }
    )

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return

      if (error) {
        console.error('Error al consultar la sesión:', error)
      } else {
        setSession(data.session)
      }

      setAuthLoading(false)
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  // Cerrar sesión
  async function handleLogout() {
    if (loggingOut) return

    setLoggingOut(true)

    const { error } = await supabase.auth.signOut()

    if (error) {
      alert('No se pudo cerrar sesión: ' + error.message)
      setLoggingOut(false)
      return
    }

    setSession(null)
    setMenuPath(null)
    setLoggingOut(false)
    navigate('/iniciar-sesion', { replace: true })
  }

  return (
    <header className={`site-header ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="container site-header__inner">
        <Link
          to="/"
          className="brand"
          onClick={() => setMenuPath(null)}
          aria-label={`${school.name} - Ir al inicio`}
        >
          <Logo className="brand__mark" />

          <span className="brand__text">
            <span className="brand__name">Los Próceres</span>
            <span className="brand__sub">I.E. N.º 6082 · Surco</span>
          </span>
        </Link>

        <button
          type="button"
          className="nav-toggle"
          aria-expanded={open}
          aria-controls="main-nav"
          onClick={() => setMenuPath(open ? null : pathname)}
        >
          <span className="visually-hidden">
            {open ? 'Cerrar menú' : 'Abrir menú'}
          </span>

          <span className="nav-toggle__bars" aria-hidden="true" />
        </button>

        <nav
          id="main-nav"
          className={`main-nav ${open ? 'is-open' : ''}`}
          aria-label="Principal"
        >
          <ul className="main-nav__list">
            {navLinks.map((link) => (
              <li key={link.to}>
                <NavLink
                  to={link.to}
                  end={link.end}
                  className="main-nav__link"
                  onClick={() => setMenuPath(null)}
                >
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>

          <div className="main-nav__auth">
            {!authLoading && (
              session ? (
                <>
                  <Link to="/campus" className="btn btn--ghost" onClick={() => setMenuPath(null)}>
                    Mi campus
                  </Link>

                  <button
                    type="button"
                    className="btn btn--primary"
                    onClick={handleLogout}
                    disabled={loggingOut}
                  >
                    {loggingOut ? 'Cerrando...' : 'Cerrar sesión'}
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/iniciar-sesion"
                    onClick={() => setMenuPath(null)}
                    className="btn btn--ghost"
                  >
                    Iniciar sesión
                  </Link>

                  <Link
                    to="/campus"
                    onClick={() => setMenuPath(null)}
                    className="btn btn--primary"
                  >
                    Campus Próceres
                  </Link>
                </>
              )
            )}
          </div>
        </nav>
      </div>
    </header>
  )
}
