import { Link } from 'react-router-dom';
import { ArrowLeft, Search } from '../components/Icons';

export function NotFound() {
  return (
    <div className="status-page">
      <div className="status-card">
        <span className="status-code">404</span>
        <span className="status-icon">
          <Search size={32} />
        </span>
        <h1>Página no encontrada</h1>
        <p>La dirección que intentaste abrir no existe dentro del sistema académico.</p>
        <div className="status-actions">
          <Link className="btn btn-primary" to="/">
            <ArrowLeft size={16} />
            Ir al inicio
          </Link>
        </div>
      </div>
    </div>
  );
}
