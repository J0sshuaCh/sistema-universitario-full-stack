import { AlertTriangle, Pencil, Refresh, Search, Trash, Users } from './Icons';
import { Avatar } from './Avatar';
import { Spinner } from './Spinner';

export function ListaEstudiantes({
  estudiantes,
  loading,
  error,
  busqueda,
  editandoId,
  onEditar,
  onEliminar,
  onReintentar,
  onLimpiarBusqueda,
}) {
  if (loading) {
    return (
      <div className="table-body" aria-busy="true" aria-label="Cargando estudiantes">
        <div className="list-loading">
          <Spinner size={15} />
          <span>Cargando estudiantes…</span>
        </div>
        {[0, 1, 2, 3, 4].map((i) => (
          <div className="skeleton-row" key={i}>
            <span className="skeleton-avatar" />
            <span className="skeleton-lines">
              <span className="skeleton-line w60" />
              <span className="skeleton-line w40" />
            </span>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="table-body">
        <div className="alert alert-error" role="alert">
          <AlertTriangle size={18} />
          <div>
            <strong>No se pudo cargar la lista.</strong>
            <p>{error}</p>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onReintentar}>
              <Refresh size={15} />
              Reintentar
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (estudiantes.length === 0) {
    return (
      <div className="empty-state">
        <span className="empty-icon">
          {busqueda ? <Search size={26} /> : <Users size={26} />}
        </span>
        <h3>{busqueda ? 'Sin coincidencias' : 'Aún no hay estudiantes'}</h3>
        <p>
          {busqueda
            ? `Ningún registro coincide con “${busqueda}”. Prueba con otro nombre o código.`
            : 'Registra el primer estudiante con el formulario de la derecha.'}
        </p>
        {busqueda && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={onLimpiarBusqueda}>
            Limpiar búsqueda
          </button>
        )}
      </div>
    );
  }

  return (
    <>
      <div className="students-table" role="table" aria-label="Lista de estudiantes">
        <div className="data-head" role="row">
          <span role="columnheader">Estudiante</span>
          <span role="columnheader">Código</span>
          <span role="columnheader">Carrera</span>
          <span role="columnheader" className="sr-only">
            Acciones
          </span>
        </div>

        <div className="table-body">
          {estudiantes.map((estudiante, index) => (
            <div
              className={`data-row${editandoId === estudiante.id ? ' is-editing' : ''}`}
              role="row"
              key={estudiante.id}
            >
              <div className="student-cell" role="cell">
                <Avatar nombre={`${estudiante.nombre} ${estudiante.apellido}`} index={index} />
                <div className="student-info">
                  <span className="student-name">
                    {estudiante.apellido}, {estudiante.nombre}
                  </span>
                  <span className="student-email">{estudiante.correo}</span>
                </div>
              </div>

              <div role="cell">
                <span className="code-chip">{estudiante.codigo}</span>
              </div>

              <div role="cell" className="career-cell">
                <span className="career-pill" title={estudiante.carrera}>
                  {estudiante.carrera}
                </span>
              </div>

              <div className="row-actions" role="cell">
                <button
                  type="button"
                  className="btn-icon"
                  onClick={() => onEditar(estudiante)}
                  title="Editar estudiante"
                  aria-label={`Editar a ${estudiante.nombre} ${estudiante.apellido}`}
                >
                  <Pencil size={16} />
                </button>
                <button
                  type="button"
                  className="btn-icon danger"
                  onClick={() => onEliminar(estudiante)}
                  title="Eliminar estudiante"
                  aria-label={`Eliminar a ${estudiante.nombre} ${estudiante.apellido}`}
                >
                  <Trash size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="students-cards">
        {estudiantes.map((estudiante, index) => (
          <article
            className={`student-card${editandoId === estudiante.id ? ' is-editing' : ''}`}
            key={estudiante.id}
          >
            <div className="student-card-top">
              <Avatar nombre={`${estudiante.nombre} ${estudiante.apellido}`} index={index} />
              <div className="student-info">
                <span className="student-name">
                  {estudiante.nombre} {estudiante.apellido}
                </span>
                <span className="student-email">{estudiante.correo}</span>
              </div>
            </div>
            <div className="student-card-meta">
              <span className="code-chip">{estudiante.codigo}</span>
              <span className="career-pill">{estudiante.carrera}</span>
            </div>
            <div className="student-card-actions">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onEditar(estudiante)}
              >
                <Pencil size={15} />
                Editar
              </button>
              <button
                type="button"
                className="btn btn-danger-soft btn-sm"
                onClick={() => onEliminar(estudiante)}
              >
                <Trash size={15} />
                Eliminar
              </button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
