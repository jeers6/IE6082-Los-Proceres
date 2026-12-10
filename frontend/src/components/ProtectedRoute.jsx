
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useProfile } from '../hooks/useProfile'

const ALLOWED_ROLES = ['estudiante', 'familia']

export default function ProtectedRoute({ allowedRoles } = {}) {
  const { user, profile, loading, error } = useProfile()
  const location = useLocation()

  const rolesToCheck =
    Array.isArray(allowedRoles) && allowedRoles.length > 0
      ? allowedRoles
      : null

  if (loading) {
    return <section className="auth-page" role="status">Cargando sesión…</section>
  }

  if (!user) {
    return <Navigate to="/iniciar-sesion" replace state={{ from: location.pathname }} />
  }

  if (rolesToCheck) {
    if (error || !profile) {
      return <Navigate to="/" replace />
    }

    const role = profile.role
    if (!role || !rolesToCheck.includes(role)) {
      return <Navigate to="/campus" replace />
    }
  } else {
    // Rutas protegidas genéricas solo requieren sesión autenticada.
    // El rol se valida desde public.profiles cuando se especifiquen allowedRoles.
    if (error || !profile) {
      return <section className="auth-page" role="alert">No se pudo cargar el perfil de la cuenta.</section>
    }
  }

  return <Outlet />
}

export { ALLOWED_ROLES }
