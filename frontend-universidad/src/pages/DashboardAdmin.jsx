import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  estudianteReducer,
  estadoInicial,
} from '../reducers/estudianteReducer';
import {
  deleteEstudiante,
  getEstudiantes,
} from '../services/estudianteService';
import { PageHeader } from '../components/PageHeader';
import { BuscadorEstudiantes } from '../components/BuscadorEstudiantes';
import { ContadorEstudiantes } from '../components/ContadorEstudiantes';
import { FormularioEstudiante } from '../components/FormularioEstudiante';
import { ListaEstudiantes } from '../components/ListaEstudiantes';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Toast } from '../components/Toast';
import { RoleBadge } from '../components/Avatar';
import { Refresh, ShieldCheck, Users } from '../components/Icons';

export function DashboardAdmin() {
  const { user } = useAuth();
  const [state, dispatch] = useReducer(estudianteReducer, estadoInicial);
  const [busqueda, setBusqueda] = useState('');
  const [toast, setToast] = useState(null);
  const [aEliminar, setAEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);
  const formRef = useRef(null);

  const cerrarToast = useCallback(() => setToast(null), []);

  const cargarEstudiantes = useCallback(async () => {
    dispatch({ type: 'FETCH_START' });
    try {
      const datos = await getEstudiantes();
      dispatch({ type: 'FETCH_SUCCESS', payload: datos });
    } catch (error) {
      dispatch({ type: 'FETCH_ERROR', payload: error.message });
    }
  }, []);

  useEffect(() => {
    cargarEstudiantes();
  }, [cargarEstudiantes]);

  useEffect(() => {
    if (state.estudianteEditando) {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [state.estudianteEditando]);

  const filtrados = useMemo(() => {
    const consulta = busqueda.trim().toLowerCase();
    if (!consulta) return state.estudiantes;

    return state.estudiantes.filter((estudiante) => {
      const campos = [
        estudiante.nombre,
        estudiante.apellido,
        `${estudiante.nombre} ${estudiante.apellido}`,
        `${estudiante.apellido} ${estudiante.nombre}`,
        estudiante.codigo,
        estudiante.correo,
      ];
      return campos.some((valor) => valor.toLowerCase().includes(consulta));
    });
  }, [state.estudiantes, busqueda]);

  const handleGuardado = (estudiante, eraEdicion) => {
    if (eraEdicion) {
      dispatch({ type: 'UPDATE_ESTUDIANTE', payload: estudiante });
      setToast({ tipo: 'success', mensaje: 'Los datos del estudiante se actualizaron.' });
    } else {
      dispatch({ type: 'ADD_ESTUDIANTE', payload: estudiante });
    }
  };

  const handleEditar = (estudiante) => {
    dispatch({ type: 'SET_EDITANDO', payload: estudiante });
  };

  const handleEliminar = (estudiante) => {
    setAEliminar(estudiante);
  };

  const confirmarEliminacion = async () => {
    if (!aEliminar) return;
    setEliminando(true);
    try {
      await deleteEstudiante(aEliminar.id);
      dispatch({ type: 'DELETE_ESTUDIANTE', payload: aEliminar.id });
      setToast({
        tipo: 'success',
        mensaje: `${aEliminar.nombre} ${aEliminar.apellido} fue eliminado del sistema.`,
      });
      setAEliminar(null);
    } catch (error) {
      setToast({ tipo: 'error', mensaje: error.message });
      setAEliminar(null);
    } finally {
      setEliminando(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Panel administrador"
        title="Gestión de estudiantes"
        description="Registra, actualiza y depura los expedientes académicos. Los cambios se sincronizan con la API REST y PostgreSQL."
        actions={
          <div className="header-actions">
            <RoleBadge rol="ROLE_ADMIN" />
            <span className="header-user">
              <ShieldCheck size={15} />
              {user?.nombre}
            </span>
          </div>
        }
      />

      <ContadorEstudiantes total={state.estudiantes.length} filtrados={filtrados} />

      <div className="admin-grid">
        <section className="card list-card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Directorio académico</h2>
              <p className="card-subtitle">
                {state.estudiantes.length > 0
                  ? 'Ordenado por apellido. Usa los controles para editar o eliminar.'
                  : 'Aún no hay registros disponibles.'}
              </p>
            </div>
            <button
              type="button"
              className="btn-icon"
              onClick={cargarEstudiantes}
              disabled={state.loading}
              title="Recargar estudiantes"
              aria-label="Recargar estudiantes"
            >
              <Refresh size={17} />
            </button>
          </div>

          <div className="list-toolbar">
            <BuscadorEstudiantes
              valor={busqueda}
              onChange={setBusqueda}
              resultados={filtrados.length}
              total={state.estudiantes.length}
            />
          </div>

          <ListaEstudiantes
            estudiantes={filtrados}
            loading={state.loading}
            error={state.error}
            busqueda={busqueda}
            editandoId={state.estudianteEditando?.id}
            onEditar={handleEditar}
            onEliminar={handleEliminar}
            onReintentar={cargarEstudiantes}
            onLimpiarBusqueda={() => setBusqueda('')}
          />

          <footer className="list-footer">
            <Users size={14} />
            <span>
              {state.estudiantes.length} registro
              {state.estudiantes.length === 1 ? '' : 's'} sincronizado
              {state.estudiantes.length === 1 ? '' : 's'} con la base de datos
            </span>
          </footer>
        </section>

        <aside className="admin-aside" ref={formRef}>
          <FormularioEstudiante
            estudianteEditando={state.estudianteEditando}
            onGuardado={handleGuardado}
            onCancelar={() => dispatch({ type: 'CLEAR_EDITANDO' })}
          />

          <div className="card tip-card">
            <h3>Cómo funciona</h3>
            <ol>
              <li>El formulario valida los datos y envía un JSON con <code>fetch()</code>.</li>
              <li>Spring Security verifica la sesión y el rol <strong>ADMIN</strong>.</li>
              <li>El reducer actualiza la lista sin recargar la página.</li>
            </ol>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={Boolean(aEliminar)}
        title="Eliminar estudiante"
        message={
          aEliminar
            ? `Se eliminará a ${aEliminar.nombre} ${aEliminar.apellido} (${aEliminar.codigo}). Esta acción no se puede deshacer.`
            : ''
        }
        confirmLabel="Sí, eliminar"
        loading={eliminando}
        onConfirm={confirmarEliminacion}
        onCancel={() => setAEliminar(null)}
      />

      <Toast toast={toast} onClose={cerrarToast} />
    </>
  );
}
