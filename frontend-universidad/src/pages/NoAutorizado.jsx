import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { homePorRol } from '../components/ProtectedRoute';
import { roleLabel } from '../components/Avatar';
import { ArrowLeft, LogOut, ShieldCheck } from '../components/Icons';

export function NoAutorizado() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const cerrarSesion = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const irAlLogin = () => navigate('/login', { replace: true });

  return (
    <div className="status-page">
      <div className="status-card">
        <span className="status-code">403</span>
        <span className="status-icon">
          <ShieldCheck size={34} />
        </span>
        <h1>Acceso restringido</h1>
        <p>
          {user ? (
            <>
              Tu rol actual (<strong>{roleLabel(user.rol)}</strong>) no tiene permisos para
              abrir esta sección del sistema.
            </>
          ) : (
            'Tu sesión terminó o no tienes permisos para abrir esta sección del sistema.'
          )}
        </p>

        <div className="status-actions">
          {user ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => navigate(homePorRol(user.rol))}
            >
              <ArrowLeft size={16} />
              Volver a mi panel
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={irAlLogin}>
              <ArrowLeft size={16} />
              Ir al inicio de sesión
            </button>
          )}
          <button type="button" className="btn btn-ghost" onClick={cerrarSesion}>
            <LogOut size={16} />
            Cerrar sesión
          </button>
        </div>

        <p className="status-hint">
          La restricción se aplica dos veces: en <code>ProtectedRoute</code> (React) y en
          las reglas de autorización de Spring Security.
        </p>
      </div>
    </div>
  );
}
