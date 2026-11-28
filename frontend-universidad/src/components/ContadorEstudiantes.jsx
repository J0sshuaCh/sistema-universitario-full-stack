import { BookOpen, Search, Users } from './Icons';

export function ContadorEstudiantes({ total, filtrados }) {
  const carreras = new Set(filtrados.map((estudiante) => estudiante.carrera)).size;

  return (
    <section className="stats-grid" aria-label="Resumen de estudiantes">
      <article className="stat-card">
        <span className="stat-icon">
          <Users size={21} />
        </span>
        <div>
          <span className="stat-value">{total}</span>
          <span className="stat-label">Estudiantes registrados</span>
        </div>
      </article>

      <article className="stat-card">
        <span className="stat-icon">
          <Search size={21} />
        </span>
        <div>
          <span className="stat-value">{filtrados.length}</span>
          <span className="stat-label">Coinciden con la búsqueda</span>
        </div>
      </article>

      <article className="stat-card">
        <span className="stat-icon">
          <BookOpen size={21} />
        </span>
        <div>
          <span className="stat-value">{carreras}</span>
          <span className="stat-label">Carreras representadas</span>
        </div>
      </article>
    </section>
  );
}
