import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { homePorRol } from './ProtectedRoute';
import { Avatar, roleLabel } from './Avatar';
import {
  BookOpen,
  GraduationCap,
  LogOut,
  Menu,
  ShieldCheck,
  Users,
  X,
} from './Icons';

const NAVEGACION = {
  ROLE_ADMIN: [{ to: '/admin/estudiantes', label: 'Estudiantes', icon: Users }],
  ROLE_DOCENTE: [{ to: '/docente', label: 'Calificaciones', icon: BookOpen }],
  ROLE_ESTUDIANTE: [{ to: '/estudiante', label: 'Mi expediente', icon: GraduationCap }],
};

const TITULOS = {
  '/admin/estudiantes': 'Gestión de estudiantes',
  '/docente': 'Panel docente',
  '/estudiante': 'Mi expediente',
};

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawer, setDrawer] = useState(false);
  const [saliendo, setSaliendo] = useState(false);
  const [fecha] = useState(() =>
    new Intl.DateTimeFormat('es-PE', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(new Date()),
  );

  const items = NAVEGACION[user?.rol] || [];

  const handleLogout = async () => {
    setSaliendo(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setSaliendo(false);
    }
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar${drawer ? ' is-open' : ''}`}>
        <div className="brand">
          <span className="brand-crest">
            <GraduationCap size={22} />
          </span>
          <div className="brand-text">
            <strong>UNMSM</strong>
            <span>FISI · Sistema Académico</span>
          </div>
          <button
            type="button"
            className="sidebar-close"
            onClick={() => setDrawer(false)}
            aria-label="Cerrar menú"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Navegación principal">
          <span className="nav-section">Menú principal</span>
          {items.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setDrawer(false)}
              className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
            >
              <Icon size={19} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="security-card">
            <ShieldCheck size={18} />
            <div>
              <strong>Sesión protegida</strong>
              <span>Cookie HttpOnly · 30 min</span>
            </div>
          </div>
          <p className="sidebar-note">
            Proyecto académico de integración Frontend&nbsp;·&nbsp;Backend
          </p>
        </div>
      </aside>

      <div
        className={`sidebar-scrim${drawer ? ' show' : ''}`}
        onClick={() => setDrawer(false)}
        aria-hidden="true"
      />

      <div className="app-main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-button menu-button"
              onClick={() => setDrawer(true)}
              aria-label="Abrir menú"
            >
              <Menu size={21} />
            </button>
            <div className="topbar-context">
              <span className="topbar-eyebrow">Sistema académico</span>
              <span className="topbar-title">{TITULOS[location.pathname] || 'Panel'}</span>
            </div>
          </div>

          <div className="topbar-right">
            <span className="topbar-date">{fecha}</span>
            <div className="user-chip" onClick={() => navigate(homePorRol(user?.rol))}>
              <Avatar nombre={user?.nombre} size="sm" />
              <div className="user-meta">
                <strong>{user?.nombre}</strong>
                <span>{roleLabel(user?.rol)}</span>
              </div>
            </div>
            <button
              type="button"
              className="icon-button logout-button"
              onClick={handleLogout}
              disabled={saliendo}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
            >
              <LogOut size={19} />
            </button>
          </div>
        </header>

        <main className="page">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
