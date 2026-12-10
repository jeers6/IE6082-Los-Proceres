import { Link } from 'react-router-dom'
import PageHero from '../components/PageHero.jsx'

export default function NotFound() {
  return (
    <>
      <PageHero eyebrow="Error 404" title="Página no encontrada" description="Revisa la dirección o vuelve a la portada para continuar." />
      <div className="container section"><Link to="/" className="btn btn--primary">Volver al inicio</Link></div>
    </>
  )
}
