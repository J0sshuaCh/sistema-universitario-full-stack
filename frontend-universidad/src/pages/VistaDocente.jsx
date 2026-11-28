import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { getCursos } from '../services/cursoService';
import { getEstudiantes } from '../services/estudianteService';
import {
  createCalificacion,
  deleteCalificacion,
  getCalificaciones,
  updateCalificacion,
} from '../services/calificacionService';
import { PageHeader } from '../components/PageHeader';
import { Avatar, RoleBadge } from '../components/Avatar';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Toast } from '../components/Toast';
import { Spinner } from '../components/Spinner';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Calendar,
  CheckCircle,
  Pencil,
  Plus,
  Refresh,
  Trash,
  TrendUp,
  Users,
  X,
} from '../components/Icons';

const TIPOS_EVALUACION = [
  'Examen Parcial',
  'Examen Final',
  'Práctica Calificada',
  'Trabajo Final',
  'Participación en Clase',
];

const FORM_VACIO = {
  estudianteId: '',
  cursoId: '',
  tipoEvaluacion: 'Examen Parcial',
  nota: '',
  observacion: '',
};

function tonoNota(nota) {
  if (nota >= 16) return 'high';
  if (nota >= 13) return 'mid';
  if (nota >= 11) return 'low';
  return 'fail';
}

function formatearFecha(fecha) {
  if (!fecha) return '—';
  return new Intl.DateTimeFormat('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(`${fecha}T00:00:00`));
}

export function VistaDocente() {
  const { user } = useAuth();

  const [cursos, setCursos] = useState([]);
  const [estudiantes, setEstudiantes] = useState([]);
  const [calificaciones, setCalificaciones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filtroCurso, setFiltroCurso] = useState('todos');

  const [form, setForm] = useState(FORM_VACIO);
  const [editando, setEditando] = useState(null);
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [mensajeForm, setMensajeForm] = useState(null);

  const [toast, setToast] = useState(null);
  const [aEliminar, setAEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);

  const cerrarToast = useCallback(() => setToast(null), []);

  const cargar = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [listaCursos, listaEstudiantes, listaCalificaciones] = await Promise.all([
        getCursos(),
        getEstudiantes(),
        getCalificaciones(),
      ]);
      setCursos(listaCursos);
      setEstudiantes(listaEstudiantes);
      setCalificaciones(listaCalificaciones);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const visibles = useMemo(() => {
    if (filtroCurso === 'todos') return calificaciones;
    return calificaciones.filter((item) => String(item.cursoId) === String(filtroCurso));
  }, [calificaciones, filtroCurso]);

  const promedio = calificaciones.length
    ? (
        calificaciones.reduce((suma, item) => suma + item.nota, 0) / calificaciones.length
      ).toFixed(1)
    : '—';

  const aprobadas = calificaciones.filter((item) => item.nota >= 11).length;

  const cambiar = (campo) => (event) => {
    setForm((anterior) => ({ ...anterior, [campo]: event.target.value }));
    setErrores((anterior) => ({ ...anterior, [campo]: undefined }));
    setMensajeForm(null);
  };

  const limpiarFormulario = () => {
    setForm(FORM_VACIO);
    setEditando(null);
    setErrores({});
    setMensajeForm(null);
  };

  const empezarEdicion = (calificacion) => {
    setEditando(calificacion);
    setForm({
      estudianteId: String(calificacion.estudianteId),
      cursoId: String(calificacion.cursoId),
      tipoEvaluacion: calificacion.tipoEvaluacion,
      nota: String(calificacion.nota),
      observacion: calificacion.observacion || '',
    });
    setErrores({});
    setMensajeForm(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const nuevosErrores = {};
    if (!form.estudianteId) nuevosErrores.estudianteId = 'Selecciona un estudiante.';
    if (!form.cursoId) nuevosErrores.cursoId = 'Selecciona un curso.';
    if (form.nota === '' || Number.isNaN(Number(form.nota))) {
      nuevosErrores.nota = 'Ingresa una nota.';
    } else if (Number(form.nota) < 0 || Number(form.nota) > 20) {
      nuevosErrores.nota = 'La nota debe estar entre 0 y 20.';
    }

    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) return;

    setGuardando(true);
    setMensajeForm(null);

    const payload = {
      estudianteId: Number(form.estudianteId),
      cursoId: Number(form.cursoId),
      tipoEvaluacion: form.tipoEvaluacion,
      nota: Number(form.nota),
      observacion: form.observacion.trim() || null,
    };

    try {
      if (editando) {
        const actualizada = await updateCalificacion(editando.id, payload);
        setCalificaciones((anterior) =>
          anterior.map((item) => (item.id === actualizada.id ? actualizada : item)),
        );
        setToast({ tipo: 'success', mensaje: 'Calificación actualizada correctamente.' });
      } else {
        const creada = await createCalificacion(payload);
        setCalificaciones((anterior) => [creada, ...anterior]);
        setToast({ tipo: 'success', mensaje: 'Calificación registrada correctamente.' });
      }
      limpiarFormulario();
    } catch (err) {
      setMensajeForm(err.message);
    } finally {
      setGuardando(false);
    }
  };

  const confirmarEliminacion = async () => {
    if (!aEliminar) return;
    setEliminando(true);
    try {
      await deleteCalificacion(aEliminar.id);
      setCalificaciones((anterior) => anterior.filter((item) => item.id !== aEliminar.id));
      setToast({ tipo: 'success', mensaje: 'Calificación eliminada.' });
      if (editando?.id === aEliminar.id) limpiarFormulario();
      setAEliminar(null);
    } catch (err) {
      setToast({ tipo: 'error', mensaje: err.message });
      setAEliminar(null);
    } finally {
      setEliminando(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Panel docente"
        title="Calificaciones"
        description="Registra y actualiza las notas de tus cursos. Solo el rol DOCENTE puede modificar calificaciones en la API."
        actions={
          <div className="header-actions">
            <RoleBadge rol="ROLE_DOCENTE" />
            <span className="header-user">
              <BookOpen size={15} />
              {user?.nombre}
            </span>
          </div>
        }
      />

      {loading ? (
        <div className="card page-loading">
          <Spinner size={26} />
          <p>Cargando información académica…</p>
        </div>
      ) : error ? (
        <div className="card card-body">
          <div className="alert alert-error" role="alert">
            <AlertTriangle size={18} />
            <div>
              <strong>No se pudo cargar el panel.</strong>
              <p>{error}</p>
              <button type="button" className="btn btn-ghost btn-sm" onClick={cargar}>
                <Refresh size={15} />
                Reintentar
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          <section className="stats-grid four" aria-label="Resumen docente">
            <article className="stat-card">
              <span className="stat-icon">
                <BookOpen size={21} />
              </span>
              <div>
                <span className="stat-value">{cursos.length}</span>
                <span className="stat-label">Cursos activos</span>
              </div>
            </article>
            <article className="stat-card">
              <span className="stat-icon">
                <Users size={21} />
              </span>
              <div>
                <span className="stat-value">{estudiantes.length}</span>
                <span className="stat-label">Estudiantes matriculados</span>
              </div>
            </article>
            <article className="stat-card">
              <span className="stat-icon">
                <TrendUp size={21} />
              </span>
              <div>
                <span className="stat-value">{promedio}</span>
                <span className="stat-label">Promedio general</span>
              </div>
            </article>
            <article className="stat-card">
              <span className="stat-icon">
                <Award size={21} />
              </span>
              <div>
                <span className="stat-value">
                  {aprobadas}
                  <small>/{calificaciones.length}</small>
                </span>
                <span className="stat-label">Calificaciones aprobadas</span>
              </div>
            </article>
          </section>

          <div className="teaching-grid">
            <section className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Registro de calificaciones</h2>
                  <p className="card-subtitle">
                    {visibles.length}{' '}
                    {visibles.length === 1 ? 'evaluación visible' : 'evaluaciones visibles'}
                  </p>
                </div>
                <div className="header-tools">
                  <select
                    className="select-compact"
                    value={filtroCurso}
                    onChange={(event) => setFiltroCurso(event.target.value)}
                    aria-label="Filtrar por curso"
                  >
                    <option value="todos">Todos los cursos</option>
                    {cursos.map((curso) => (
                      <option key={curso.id} value={curso.id}>
                        {curso.codigo} · {curso.nombre}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="btn-icon"
                    onClick={cargar}
                    title="Recargar"
                    aria-label="Recargar calificaciones"
                  >
                    <Refresh size={17} />
                  </button>
                </div>
              </div>

              {visibles.length === 0 ? (
                <div className="empty-state">
                  <span className="empty-icon">
                    <Award size={26} />
                  </span>
                  <h3>Sin calificaciones</h3>
                  <p>Registra la primera evaluación con el formulario lateral.</p>
                </div>
              ) : (
                <div className="table-scroll">
                  <div className="grade-table" role="table" aria-label="Calificaciones">
                    <div className="grade-head" role="row">
                      <span role="columnheader">Estudiante</span>
                      <span role="columnheader">Curso</span>
                      <span role="columnheader">Evaluación</span>
                      <span role="columnheader">Nota</span>
                      <span role="columnheader" className="sr-only">
                        Acciones
                      </span>
                    </div>

                    {visibles.map((calificacion, index) => (
                      <div
                        className={`grade-row${editando?.id === calificacion.id ? ' is-editing' : ''}`}
                        role="row"
                        key={calificacion.id}
                      >
                        <div className="student-cell" role="cell">
                          <Avatar nombre={calificacion.nombreEstudiante} size="sm" index={index} />
                          <div className="student-info">
                            <span className="student-name">
                              {calificacion.nombreEstudiante}
                            </span>
                            <span className="student-email">
                              {calificacion.codigoEstudiante}
                            </span>
                          </div>
                        </div>

                        <div role="cell" className="grade-course">
                          <span className="code-chip">{calificacion.codigoCurso}</span>
                          <span className="grade-course-name">{calificacion.nombreCurso}</span>
                        </div>

                        <div role="cell" className="grade-type">
                          <span>{calificacion.tipoEvaluacion}</span>
                          <span className="grade-type-date">
                            <Calendar size={12} />
                            {formatearFecha(calificacion.fechaRegistro)}
                          </span>
                        </div>

                        <div role="cell">
                          <span className={`score-pill ${tonoNota(calificacion.nota)}`}>
                            {calificacion.nota.toFixed(1)}
                          </span>
                        </div>

                        <div className="row-actions" role="cell">
                          <button
                            type="button"
                            className="btn-icon"
                            onClick={() => empezarEdicion(calificacion)}
                            title="Editar calificación"
                            aria-label="Editar calificación"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            className="btn-icon danger"
                            onClick={() => setAEliminar(calificacion)}
                            title="Eliminar calificación"
                            aria-label="Eliminar calificación"
                          >
                            <Trash size={15} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            <aside className="admin-aside">
              <section className={`card form-card${editando ? ' is-editing' : ''}`}>
                <div className="card-header">
                  <div>
                    <h2 className="card-title">
                      {editando ? 'Editar calificación' : 'Registrar calificación'}
                    </h2>
                    <p className="card-subtitle">
                      {editando
                        ? 'Modifica la nota y guarda los cambios.'
                        : 'Selecciona alumno, curso y nota (escala 0–20).'}
                    </p>
                  </div>
                  <span className={`form-mode${editando ? ' edit' : ''}`}>
                    {editando ? <Pencil size={14} /> : <Plus size={14} />}
                    {editando ? 'Edición' : 'Nueva'}
                  </span>
                </div>

                <form className="card-body" onSubmit={handleSubmit} noValidate>
                  <div className="form-stack">
                    <div className="field">
                      <label htmlFor="estudiante">Estudiante</label>
                      <select
                        id="estudiante"
                        value={form.estudianteId}
                        onChange={cambiar('estudianteId')}
                        className={errores.estudianteId ? 'has-error' : ''}
                      >
                        <option value="">Selecciona un estudiante…</option>
                        {estudiantes.map((estudiante) => (
                          <option key={estudiante.id} value={estudiante.id}>
                            {estudiante.codigo} · {estudiante.nombre} {estudiante.apellido}
                          </option>
                        ))}
                      </select>
                      {errores.estudianteId && (
                        <span className="field-error">{errores.estudianteId}</span>
                      )}
                    </div>

                    <div className="field">
                      <label htmlFor="curso">Curso</label>
                      <select
                        id="curso"
                        value={form.cursoId}
                        onChange={cambiar('cursoId')}
                        className={errores.cursoId ? 'has-error' : ''}
                      >
                        <option value="">Selecciona un curso…</option>
                        {cursos.map((curso) => (
                          <option key={curso.id} value={curso.id}>
                            {curso.codigo} · {curso.nombre}
                          </option>
                        ))}
                      </select>
                      {errores.cursoId && (
                        <span className="field-error">{errores.cursoId}</span>
                      )}
                    </div>

                    <div className="form-grid">
                      <div className="field">
                        <label htmlFor="tipo">Evaluación</label>
                        <select
                          id="tipo"
                          value={form.tipoEvaluacion}
                          onChange={cambiar('tipoEvaluacion')}
                        >
                          {TIPOS_EVALUACION.map((tipo) => (
                            <option key={tipo} value={tipo}>
                              {tipo}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="field">
                        <label htmlFor="nota">Nota (0–20)</label>
                        <input
                          id="nota"
                          type="number"
                          min="0"
                          max="20"
                          step="0.5"
                          value={form.nota}
                          onChange={cambiar('nota')}
                          placeholder="16.5"
                          className={errores.nota ? 'has-error' : ''}
                        />
                        {errores.nota && <span className="field-error">{errores.nota}</span>}
                      </div>
                    </div>

                    <div className="field">
                      <label htmlFor="observacion">Observación (opcional)</label>
                      <textarea
                        id="observacion"
                        rows="3"
                        value={form.observacion}
                        onChange={cambiar('observacion')}
                        placeholder="Comentario para el estudiante…"
                      />
                    </div>
                  </div>

                  {mensajeForm && (
                    <div className="alert alert-error" role="alert">
                      <AlertTriangle size={17} />
                      <span>{mensajeForm}</span>
                    </div>
                  )}

                  <div className="form-actions">
                    <button type="submit" className="btn btn-primary" disabled={guardando}>
                      {guardando ? (
                        <Spinner size={16} />
                      ) : editando ? (
                        <CheckCircle size={17} />
                      ) : (
                        <Plus size={17} />
                      )}
                      {guardando
                        ? 'Guardando…'
                        : editando
                          ? 'Guardar cambios'
                          : 'Registrar nota'}
                    </button>
                    {editando && (
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={limpiarFormulario}
                        disabled={guardando}
                      >
                        <X size={16} />
                        Cancelar
                      </button>
                    )}
                  </div>
                </form>
              </section>

              <section className="card tip-card">
                <h3>Cursos del semestre</h3>
                <ul className="course-list">
                  {cursos.map((curso) => (
                    <li key={curso.id}>
                      <span className="course-code">{curso.codigo}</span>
                      <div>
                        <strong>{curso.nombre}</strong>
                        <span>
                          {curso.creditos} créditos · {curso.docente}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            </aside>
          </div>
        </>
      )}

      <ConfirmDialog
        open={Boolean(aEliminar)}
        title="Eliminar calificación"
        message={
          aEliminar
            ? `Se eliminará la nota ${aEliminar.nota} de ${aEliminar.nombreEstudiante} en ${aEliminar.nombreCurso}.`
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
