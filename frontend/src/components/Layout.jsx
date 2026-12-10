import { Suspense } from 'react'
import { Outlet } from 'react-router-dom'
import Navbar from './Navbar.jsx'
import Footer from './Footer.jsx'
import ScrollToTop from './ScrollToTop.jsx'

export default function Layout() {
  return (
    <>
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>
      <ScrollToTop />
      <Navbar />
      <main id="contenido" tabIndex={-1}>
        <Suspense fallback={<p className="container section" role="status">Cargando página…</p>}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
    </>
  )
}