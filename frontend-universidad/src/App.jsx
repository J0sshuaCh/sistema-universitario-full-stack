import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ProtectedRoute, homePorRol } from './components/ProtectedRoute';
import { AppLayout } from './components/AppLayout';
import { Login } from './pages/Login';
import { DashboardAdmin } from './pages/DashboardAdmin';
import { VistaDocente } from './pages/VistaDocente';
import { VistaEstudiante } from './pages/VistaEstudiante';
import { NoAutorizado } from './pages/NoAutorizado';
import { NotFound } from './pages/NotFound';

function HomeRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={homePorRol(user.rol)} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<HomeRedirect />} />

            <Route
              path="/admin/estudiantes"
              element={
                <ProtectedRoute allowedRoles={['ROLE_ADMIN']}>
                  <DashboardAdmin />
                </ProtectedRoute>
              }
            />

            <Route
              path="/docente"
              element={
                <ProtectedRoute allowedRoles={['ROLE_DOCENTE']}>
                  <VistaDocente />
                </ProtectedRoute>
              }
            />

            <Route
              path="/estudiante"
              element={
                <ProtectedRoute allowedRoles={['ROLE_ESTUDIANTE']}>
                  <VistaEstudiante />
                </ProtectedRoute>
              }
            />
          </Route>

          <Route
            path="/no-autorizado"
            element={
              <ProtectedRoute>
                <NoAutorizado />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
