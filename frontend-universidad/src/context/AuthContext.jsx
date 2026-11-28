import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as authService from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Al montar la app se consulta /api/auth/me para mantener la sesion viva
  // aunque el usuario recargue la pagina.
  useEffect(() => {
    let activo = true;

    authService
      .checkSession()
      .then((sesion) => {
        if (activo) setUser(sesion);
      })
      .catch(() => {
        if (activo) setUser(null);
      })
      .finally(() => {
        if (activo) setLoading(false);
      });

    return () => {
      activo = false;
    };
  }, []);

  // Si cualquier petición responde 401, se limpia la sesión local y
  // ProtectedRoute redirige automáticamente al login.
  useEffect(() => {
    const cerrarPorExpiracion = () => setUser(null);
    window.addEventListener('auth:unauthorized', cerrarPorExpiracion);
    return () => window.removeEventListener('auth:unauthorized', cerrarPorExpiracion);
  }, []);

  const login = useCallback(async (credentials) => {
    const sesion = await authService.login(credentials);
    setUser(sesion);
    return sesion;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, logout, isAuthenticated: Boolean(user) }),
    [user, loading, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de un AuthProvider');
  }
  return context;
}
