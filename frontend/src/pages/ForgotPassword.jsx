import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setMessage('')
    setLoading(true)

    try {
      const redirectTo = `${window.location.origin}/restablecer-contrasena`

      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo,
        },
      )

      if (resetError) {
        console.error('Supabase password recovery failed', {
          code: resetError.code,
          status: resetError.status,
          name: resetError.name,
        })
        setError('No se pudo enviar el enlace de recuperación. Inténtalo nuevamente.')
        return
      }

      setMessage(
        'Si hay una cuenta asociada, recibirás un enlace de recuperación. Revisa tu bandeja de entrada.',
      )
    } catch {
      setError('Ocurrió un problema de conexión. Inténtalo nuevamente.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-card">
        <div className="auth-heading">
          <span className="auth-eyebrow">PORTAL EDUCATIVO</span>
          <h1>¿Olvidaste tu contraseña?</h1>
          <p>
            Ingresa tu correo electrónico y te enviaremos un enlace para
            restablecerla.
          </p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="forgot-email">Correo electrónico</label>
          <input
            id="forgot-email"
            type="email"
            placeholder="correo@ejemplo.com"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <button
            className="btn btn--primary auth-submit"
            type="submit"
            disabled={loading}
          >
            {loading ? 'Enviando...' : 'Enviar enlace de recuperación'}
          </button>

          {error && (
            <p className="auth-notice" role="alert" style={{ color: '#c0392b' }}>
              {error}
            </p>
          )}

          {message && (
            <p className="auth-notice" role="status" style={{ color: '#16803c' }}>
              {message}
            </p>
          )}
        </form>

        <div className="auth-footer">
          <p>
            <Link to="/iniciar-sesion">Volver a iniciar sesión</Link>
          </p>
          <Link to="/">Volver al inicio</Link>
        </div>
      </div>
    </section>
  )
}
