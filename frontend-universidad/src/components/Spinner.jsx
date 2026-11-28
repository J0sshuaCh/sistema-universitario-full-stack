export function Spinner({ size = 18, className = '' }) {
  return (
    <span
      className={`spinner ${className}`}
      style={{ width: size, height: size }}
      role="status"
      aria-label="Cargando"
    />
  );
}

export function FullPageLoader({ label = 'Verificando tu sesión…' }) {
  return (
    <div className="fullpage-loader">
      <div className="loader-crest">
        <span className="spinner spinner-light" style={{ width: 26, height: 26 }} />
      </div>
      <p>{label}</p>
    </div>
  );
}
