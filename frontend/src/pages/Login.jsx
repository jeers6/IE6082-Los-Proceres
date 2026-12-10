
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

const googleEnabled = import.meta.env.VITE_GOOGLE_AUTH_ENABLED === 'true'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState('')

  const navigate = useNavigate()
  const location = useLocation()
  const fromAdmin = location.state?.from === '/admin'

  async function handleGoogleSignIn() {
    if (!googleEnabled) return
    setError('')
    setGoogleLoading(true)

    try {
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin + '/campus' },
      })

      if (oauthError) {
        setError('No se pudo iniciar sesión con Google. Inténtalo nuevamente.')
        setGoogleLoading(false)
      }
    } catch {
      setError('Ocurrió un problema de conexión con Google.')
      setGoogleLoading(false)
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })

      if (loginError) {
        if (loginError.message === 'Email not confirmed') {
          setError('Debes confirmar tu correo electrónico antes de iniciar sesión.')
        } else {
          setError('No se pudo iniciar sesión. Verifica tu correo y contraseña.')
        }
        return
      }

      if (data.user) {
        const { data: profile } = await supabase.from('profiles').select('role')
          .eq('id', data.user.id).maybeSingle()
        navigate(profile?.role === 'administrador' ? '/admin' : '/campus', { replace: true })
      }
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
          <h1>Bienvenido de nuevo</h1>
          <p>
            Accede al portal de la Institución Educativa
            N.º 6082 Los Próceres.
          </p>
        </div>

        {location.state?.reset && <p role="status">Contraseña actualizada. Ya puedes iniciar sesión.</p>}
        {fromAdmin && <p>Inicia sesión con una cuenta administradora para acceder a la gestión del portal.</p>}
        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="login-email">Correo electrónico</label>
          <input
            id="login-email"
            type="email"
            placeholder="correo@ejemplo.com"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label htmlFor="login-password">Contraseña</label>
          <div className="auth-password">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Ingresa tu contraseña"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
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

          <div className="auth-options">
            <Link to="/recuperar-contrasena" className="auth-muted">
              ¿Olvidaste tu contraseña?
            </Link>
          </div>

          <button
            className="btn btn--primary auth-submit"
            type="submit"
            disabled={loading || googleLoading}
          >
            {loading ? 'Iniciando sesión...' : 'Iniciar sesión'}
          </button>

          <div className="auth-divider"><span>o continúa con</span></div>

          <button
            type="button"
            className="btn btn--ghost auth-submit"
            onClick={handleGoogleSignIn}
            disabled={!googleEnabled || loading || googleLoading}
            aria-describedby={googleEnabled ? undefined : "google-availability"}
          >
            {googleLoading ? 'Conectando con Google...' : 'Continuar con Google'}
          </button>

          {!googleEnabled && <p id="google-availability" className="auth-muted">El acceso con Google está deshabilitado. Puedes usar correo y contraseña.</p>}

          {error && (
            <p className="auth-notice" role="alert" style={{ color: '#c0392b' }}>
              {error}
            </p>
          )}
        </form>

        <div className="auth-footer">
          <p>
            ¿Todavía no tienes una cuenta?{' '}
            <Link to="/registrarse">Regístrate aquí</Link>
          </p>
          <Link to="/">Volver al inicio</Link>
        </div>
      </div>
    </section>
  )
}
