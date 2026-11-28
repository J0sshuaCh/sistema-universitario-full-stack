import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { homePorRol } from '../components/ProtectedRoute';
import { FullPageLoader, Spinner } from '../components/Spinner';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  ShieldCheck,
  Sparkle,
  User,
  Users,
} from '../components/Icons';

const CUENTAS_DEMO = [
  { rol: 'Administrador', username: 'admin', password: 'admin123' },
  { rol: 'Docente', username: 'docente', password: 'docente123' },
  { rol: 'Estudiante', username: 'estudiante', password: 'estudiante123' },
];

export function Login() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ username: '', password: '' });
  const [verPassword, setVerPassword] = useState(false);
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  if (loading) return <FullPageLoader label="Comprobando sesión…" />;
  if (user) return <Navigate to={homePorRol(user.rol)} replace />;

  const cambiar = (campo) => (event) => {
    setForm((anterior) => ({ ...anterior, [campo]: event.target.value }));
    setError(null);
  };

  const usarDemo = (cuenta) => {
    setForm({ username: cuenta.username, password: cuenta.password });
    setError(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.username.trim() || !form.password) {
      setError('Ingresa tu usuario y contraseña para continuar.');
      return;
    }

    setEnviando(true);
    setError(null);

    try {
      const sesion = await login({
        username: form.username.trim(),
        password: form.password,
      });

      const destino = location.state?.from;
      navigate(destino && destino !== '/login' ? destino : homePorRol(sesion.rol), {
        replace: true,
      });
    } catch (err) {
      if (err.status === 401) {
        setError('Usuario o contraseña incorrectos. Verifica tus credenciales.');
      } else if (err.status === 403) {
        setError('Tu cuenta no tiene permisos para acceder al sistema.');
      } else {
        setError(
          err.message ||
            'No se pudo conectar con el servidor. Verifica que Spring Boot esté en ejecución.',
        );
      }
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="login-page">
      <aside className="login-aside">
        <div className="login-brand">
          <span className="brand-crest">
            <GraduationCap size={23} />
          </span>
          <div>
            <strong>UNMSM</strong>
            <span>FISI · Sistema Académico</span>
          </div>
        </div>

        <div className="login-hero">
          <span className="login-kicker">
            <Sparkle size={14} />
            Plataforma universitaria
          </span>
          <h1>
            El campus,
            <br />
            <em>en un solo lugar.</em>
          </h1>
          <p className="login-lead">
            Administra matrículas, calificaciones y accesos desde una plataforma
            que conecta React con Spring Boot y PostgreSQL.
          </p>

          <ul className="login-features">
            <li>
              <span className="feature-icon">
                <Users size={18} />
              </span>
              <div>
                <strong>Gestión de estudiantes</strong>
                <p>Altas, ediciones y búsquedas en tiempo real.</p>
              </div>
            </li>
            <li>
              <span className="feature-icon">
                <BookOpen size={18} />
              </span>
              <div>
                <strong>Calificaciones por curso</strong>
                <p>Docentes registran notas; alumnos consultan su avance.</p>
              </div>
            </li>
            <li>
              <span className="feature-icon">
                <ShieldCheck size={18} />
              </span>
              <div>
                <strong>Acceso por roles</strong>
                <p>Sesiones HttpOnly y rutas protegidas en el frontend.</p>
              </div>
            </li>
          </ul>
        </div>

        <div className="login-aside-footer">
          <span>Universidad Nacional Mayor de San Marcos</span>
          <span>Actividad de integración · 2026</span>
        </div>
      </aside>

      <main className="login-main">
        <div className="login-card">
          <div className="login-mobile-brand">
            <span className="brand-crest">
              <GraduationCap size={20} />
            </span>
            <div>
              <strong>UNMSM</strong>
              <span>FISI · Sistema Académico</span>
            </div>
          </div>

          <div className="login-card-head">
            <span className="eyebrow">Acceso institucional</span>
            <h2>Bienvenido de nuevo</h2>
            <p>Ingresa con las credenciales asignadas a tu rol.</p>
          </div>

          {error && (
            <div className="alert alert-error" role="alert">
              <AlertTriangle size={18} />
              <span>{error}</span>
            </div>
          )}

          <form className="login-form" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="username">Usuario</label>
              <div className="input-icon">
                <User size={17} />
                <input
                  id="username"
                  name="username"
                  value={form.username}
                  onChange={cambiar('username')}
                  placeholder="admin"
                  autoComplete="username"
                  autoFocus
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="password">Contraseña</label>
              <div className="input-icon">
                <Lock size={17} />
                <input
                  id="password"
                  name="password"
                  type={verPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={cambiar('password')}
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="input-action"
                  onClick={() => setVerPassword((valor) => !valor)}
                  aria-label={verPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {verPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <div className="login-meta">
              <span className="session-note">
                <ShieldCheck size={14} />
                Sesión segura de 30 minutos
              </span>
            </div>

            <button type="submit" className="btn btn-primary btn-block" disabled={enviando}>
              {enviando ? <Spinner size={17} /> : <ArrowRight size={17} />}
              {enviando ? 'Validando credenciales…' : 'Iniciar sesión'}
            </button>
          </form>

          <div className="demo-section">
            <div className="divider">
              <span>Cuentas de prueba</span>
            </div>
            <div className="demo-grid">
              {CUENTAS_DEMO.map((cuenta) => (
                <button
                  key={cuenta.username}
                  type="button"
                  className="demo-card"
                  onClick={() => usarDemo(cuenta)}
                >
                  <strong>{cuenta.rol}</strong>
                  <span>{cuenta.username}</span>
                  <code>{cuenta.password}</code>
                </button>
              ))}
            </div>
            <p className="demo-hint">Pulsa una cuenta para completar el formulario.</p>
          </div>

          <p className="login-legal">
            <Lock size={13} />
            La sesión se almacena en una cookie <strong>HttpOnly</strong>. El navegador
            nunca expone el identificador a JavaScript.
          </p>
        </div>
      </main>
    </div>
  );
}
