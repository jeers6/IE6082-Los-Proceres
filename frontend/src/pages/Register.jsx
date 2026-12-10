
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'


export default function Register() {
  const [role, setRole] = useState('estudiante')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const navigate = useNavigate()

    
  async function handleSubmit(event) {
    event.preventDefault()
    setMessage('')
    setError('')

    const fields = new FormData(event.currentTarget)
    const read = (name) => String(fields.get(name) ?? '').trim()
    const name = read('name')
    const dni = read('dni')
    const grade = read('grade')
    const section = read('section')

    if (!name || !/^\d{8}$/.test(dni) || (role === 'estudiante' && (!grade || !section))) {
      setError('Revisa el nombre, los ocho dígitos del DNI y los datos escolares que correspondan.')
      return
    }

    if (password !== confirmPassword || password.length < 8) {
      setError('Las contraseñas deben coincidir y tener al menos ocho caracteres.')
      return
    }

    setLoading(true)
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: read('email'),
        password,
        options: {
          emailRedirectTo: window.location.origin + '/iniciar-sesion',
          data: {
            full_name: name,
            dni,
            role: role === 'familia' ? 'familia' : 'estudiante',
            grade: role === 'estudiante' ? grade : null,
            section: role === 'estudiante' ? section : null,
          },
        },
      })

      if (signUpError && !['user_already_exists', 'email_exists'].includes(signUpError.code)) {
        setError('No se pudo completar el registro. Revisa los datos e inténtalo de nuevo.')
        return
      }

      if (data?.session) {
        navigate('/campus', { replace: true })
        return
      }

      setMessage('Revisa tu correo para confirmar la cuenta. Si ya está registrada, inicia sesión o recupera tu contraseña.')
    } catch {
      setError('Ocurrió un problema de conexión. Inténtalo nuevamente.')
    } finally {
      setLoading(false)
    }
  }


  return (
    <section className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <span className="eyebrow">PORTAL EDUCATIVO</span>
          <h1>Crea tu cuenta</h1>
          <p>
            Regístrate en la comunidad educativa
            de Los Próceres.
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <label htmlFor="role">Tipo de usuario</label>
          <select
            id="role"
            value={role}
            onChange={(event) => setRole(event.target.value)}
          >
            <option value="estudiante">Estudiante</option>
            <option value="familia">
              Padre o madre de familia
            </option>
          </select>

          <label htmlFor="name">Nombres y apellidos</label>
          <input
            id="name" name="name"
            type="text"
            placeholder="Ingresa tu nombre completo"
            autoComplete="name"
            required
          />

          <label htmlFor="dni">DNI</label>
          <input
            id="dni" name="dni"
            type="text"
            inputMode="numeric"
            pattern="[0-9]{8}"
            maxLength={8}
            placeholder="Ingresa tu DNI de 8 dígitos"
            required
          />

          {role === 'estudiante' && (
            <>
              <label htmlFor="grade">Grado</label>
              <select id="grade" name="grade" required defaultValue="">
                <option value="" disabled>
                  Selecciona tu grado
                </option>
                <optgroup label="Primaria">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <option key={`p${n}`} value={`P${n}`}>
                      {n}.° de primaria
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Secundaria">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={`s${n}`} value={`S${n}`}>
                      {n}.° de secundaria
                    </option>
                  ))}
                </optgroup>
              </select>

              <label htmlFor="section">Sección</label>
              <input
                id="section" name="section"
                type="text"
                maxLength={5}
                placeholder="A"
                required
              />
            </>
          )}

          <label htmlFor="email">Correo electrónico</label>
          <input
            id="email" name="email"
            type="email"
            placeholder="correo@ejemplo.com"
            autoComplete="email"
            required
          />

          <label htmlFor="password">Contraseña</label>
          <div className="password-field">
            <input
              id="password"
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
            >
              {showPassword ? 'Ocultar' : 'Mostrar'}
            </button>
          </div>

          <label htmlFor="confirm">
            Confirmar contraseña
          </label>
          <input
            id="confirm"
            type="password"
            placeholder="Repite tu contraseña"
            minLength={8}
            value={confirmPassword}
            onChange={(e) =>
              setConfirmPassword(e.target.value)
            }
            autoComplete="new-password"
            required
          />

          {error && (
            <p role="alert" style={{ color: '#c0392b' }}>
              {error}
            </p>
          )}

          <button type="submit" className="btn btn--primary" disabled={loading}>
            {loading ? 'Creando cuenta...' : 'Crear cuenta'}
          </button>

          {message && <p role="status">{message}</p>}
        </form>

        <div className="auth-footer">
          <p>
            ¿Ya tienes una cuenta?{' '}
            <Link to="/iniciar-sesion">
              Inicia sesión
            </Link>
          </p>
          <p>
            <Link to="/">Volver al inicio</Link>
          </p>
          <small>
            Las cuentas de docentes y administradores
            son gestionadas por el colegio.
          </small>
        </div>
      </div>
    </section>
  )
}
