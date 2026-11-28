import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FullPageLoader } from './Spinner';

/**
 * Protege rutas privadas.
 * - Sin sesión -> /login (recordando la ruta de origen).
 * - Rol no permitido -> /no-autorizado (403).
 */
export function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <FullPageLoader />;
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (allowedRoles && !allowedRoles.includes(user.rol)) {
    return <Navigate to="/no-autorizado" replace />;
  }

  return children;
}

export function homePorRol(rol) {
  switch (rol) {
    case 'ROLE_ADMIN':
      return '/admin/estudiantes';
    case 'ROLE_DOCENTE':
      return '/docente';
    case 'ROLE_ESTUDIANTE':
      return '/estudiante';
    default:
      return '/login';
  }
}
