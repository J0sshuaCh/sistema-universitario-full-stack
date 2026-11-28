import { Search, X } from './Icons';

export function BuscadorEstudiantes({ valor, onChange, resultados, total }) {
  return (
    <div className="buscador">
      <div className="search">
        <Search size={18} />
        <input
          type="search"
          value={valor}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Buscar por nombre, apellido o código…"
          aria-label="Buscar estudiantes"
        />
        {valor && (
          <button
            type="button"
            className="search-clear"
            onClick={() => onChange('')}
            aria-label="Limpiar búsqueda"
          >
            <X size={15} />
          </button>
        )}
      </div>
      <span className="search-hint">
        {valor
          ? `${resultados} de ${total} estudiantes`
          : `${total} estudiantes registrados`}
      </span>
    </div>
  );
}
