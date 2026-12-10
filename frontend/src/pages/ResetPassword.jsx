import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function ResetPassword() {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [checkingSession, setCheckingSession] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [hasValidSession, setHasValidSession] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    let active = true

    const { data: listener } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (!active) return
      if (event === 'PASSWORD_RECOVERY' && newSession) {
        setHasValidSession(true)
        setError('')
        setCheckingSession(false)
      }
    })

    async function checkSession() {
      try {
        const { data, error: sessionError } = await supabase.auth.getSession()

        if (!active) return

        const recoveryError = new URLSearchParams(window.location.hash.slice(1)).get('error_code')
        if (recoveryError || sessionError || !data.session) {
          setHasValidSession(false)
          setError(
            recoveryError === 'otp_expired'
              ? 'El enlace de recuperación expiró. Solicita uno nuevo y ábrelo dentro del plazo indicado.'
              : 'El enlace de recuperación es inválido o ha expirado. Solicita uno nuevo.',
          )
        } else {
          setHasValidSession(true)
        }
      } catch {
        if (!active) return
        setHasValidSession(false)
        setError(
          'El enlace de recuperación es inválido o ha expirado. Solicita uno nuevo.',
        )
      } finally {
        if (active) {
          setCheckingSession(false)
        }
      }
    }

    checkSession()

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    if (!hasValidSession || loading) return
    setError('')
    setMessage('')

    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.')
      return
    }

    if (password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.')
      return
    }

    setLoading(true)

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      })

      if (updateError) {
        setError(
          'No se pudo restablecer la contraseña. El enlace puede haber expirado o ser inválido.',
        )
        return
      }

      const { error: logoutError } = await supabase.auth.signOut({ scope: 'local' })
      if (logoutError) {
        setMessage('Contraseña actualizada. Puedes volver al inicio de sesión.')
        return
      }
      navigate('/iniciar-sesion', { replace: true, state: { reset: true } })
    } catch {
      setError('Ocurrió un problema de conexión. Inténtalo nuevamente.')
    } finally {
      setLoading(false)
    }
  }

  if (checkingSession) {
    return (
      <section className="auth-page">
        <div className="auth-card">
          <p>Cargando...</p>
        </div>
      </section>
    )
  }

  if (!hasValidSession) {
    return (
      <section className="auth-page">
        <div className="auth-card">
          <div className="auth-heading">
            <span className="auth-eyebrow">PORTAL EDUCATIVO</span>
            <h1>Enlace inválido o expirado</h1>
            <p>{error}</p>
          </div>

          <div className="auth-footer">
            <p>
              <Link to="/recuperar-contrasena">
                Solicitar un nuevo enlace de recuperación
              </Link>
            </p>
            <Link to="/iniciar-sesion">Volver a iniciar sesión</Link>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="auth-page">
      <div className="auth-card">
        <div className="auth-heading">
          <span className="auth-eyebrow">PORTAL EDUCATIVO</span>
          <h1>Restablecer contraseña</h1>
          <p>Ingresa y confirma tu nueva contraseña.</p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="reset-password">Nueva contraseña</label>
          <div className="auth-password">
            <input
              id="reset-password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Mínimo 8 caracteres"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            >
              {showPassword ? 'Ocultar' : 'Mostrar'}
            </button>
          </div>

          <label htmlFor="reset-confirm">Confirmar contraseña</label>
          <input
            id="reset-confirm"
            type="password"
            placeholder="Repite tu nueva contraseña"
            minLength={8}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            autoComplete="new-password"
            required
          />

          <button
            className="btn btn--primary auth-submit"
            type="submit"
            disabled={loading}
          >
            {loading ? 'Restableciendo...' : 'Restablecer contraseña'}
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
          <Link to="/iniciar-sesion">Volver a iniciar sesión</Link>
        </div>
      </div>
    </section>
  )
}
