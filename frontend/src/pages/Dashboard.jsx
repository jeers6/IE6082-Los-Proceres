

import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useProfile } from '../hooks/useProfile'
import Announcements from '../components/Announcements.jsx'

export default function Dashboard() {
  const { user, profile, loading, error: profileError } = useProfile()
  const [logoutError, setLogoutError] = useState('')
  const navigate = useNavigate()

  async function handleLogout() {
    setLogoutError('')
    const { error } = await supabase.auth.signOut()

    if (error) {
      setLogoutError('No se pudo cerrar sesión.')
      return
    }

    navigate('/iniciar-sesion', { replace: true })
  }

  if (loading) {
    return <section className="auth-page" role="status">Cargando perfil…</section>
  }

  return (
    <section className="section"><div className="container institution-intro">
      <div className="auth-card">
        <div className="auth-header">
          <span className="eyebrow">PORTAL EDUCATIVO</span>
          <h1>¡Bienvenido!</h1>
          <p>Institución Educativa N.º 6082 Los Próceres</p>
        </div>

        {profileError && <p role="alert">{profileError}</p>}
        {logoutError && <p role="alert">{logoutError}</p>}

        {profile && (
          <>
            <ProfileName key={user.id} accountId={user.id} fullName={profile.full_name} />

            <p>
              <strong>Correo:</strong> {user?.email || 'No disponible'}
            </p>
            <p>
              <strong>DNI:</strong> {profile.dni || 'No registrado'}
            </p>

            <p>
              <strong>Tipo de usuario:</strong>{' '}
              {profile.role === 'estudiante'
                ? 'Estudiante'
                : profile.role === 'familia'
                  ? 'Padre o madre de familia'
                  : profile.role === 'docente'
                    ? 'Docente'
                    : profile.role === 'administrador'
                      ? 'Administrador'
                      : profile.role || 'Sin especificar'}
            </p>

            {profile.role === 'estudiante' && (
              <>
                <p>
                  <strong>Grado:</strong> {profile.grade || 'No registrado'}
                </p>
                <p>
                  <strong>Sección:</strong> {profile.section || 'No registrada'}
                </p>
              </>
            )}

            {profile.role === 'administrador' && (
              <div style={{ marginTop: '16px' }}>
                <Link to="/admin" className="btn btn--ghost">
                  Ir al panel administrativo
                </Link>
              </div>
            )}
          </>
        )}

        <div className="campus-actions"><Link to="/campus" className="btn btn--ghost">Volver a Campus Próceres</Link></div>
        <button
          className="btn btn--primary"
          onClick={handleLogout}
          style={{ marginTop: '20px' }}
        >
          Cerrar sesión
        </button>
      </div>
      {user && profile && <Announcements role={profile.role} accountId={user.id} />}
    </div></section>
  )
}

function ProfileName({ accountId, fullName }) {
  const [name, setName] = useState(fullName ?? '')
  const [status, setStatus] = useState(null)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    const value = name.trim()
    if (!value) {
      setStatus({ error: true, text: 'Escribe tu nombre completo.' })
      return
    }
    setSaving(true)
    setStatus(null)
    try {
      const { data, error } = await supabase.from('profiles')
        .update({ full_name: value })
        .eq('id', accountId)
        .select('full_name')
        .single()
      if (error) throw error
      setName(data.full_name)
      setStatus({ error: false, text: 'Nombre actualizado.' })
    } catch {
      setStatus({ error: true, text: 'No se pudo guardar el nombre.' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="contact-form" onSubmit={handleSubmit}>
      <label>Nombre completo<input value={name} onChange={(event) => setName(event.target.value)} maxLength={120} autoComplete="name" required /></label>
      <button className="btn btn--ghost" disabled={saving} type="submit">{saving ? 'Guardando…' : 'Guardar nombre'}</button>
      {status && <p role={status.error ? 'alert' : 'status'}>{status.text}</p>}
    </form>
  )
}
