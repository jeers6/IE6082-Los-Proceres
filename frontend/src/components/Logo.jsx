export default function Logo({ className = '' }) {
  if (import.meta.env.VITE_ESCUDO_INSTITUCIONAL === 'true') return <img className={className} src="/institucion/escudo.webp" alt="" />
  return <span className={`${className} institution-mark`} aria-hidden="true">LP</span>
}
