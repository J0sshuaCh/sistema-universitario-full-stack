import { useEffect } from 'react';
import { AlertTriangle, CheckCircle } from './Icons';

export function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(onClose, 4200);
    return () => clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;

  const Icon = toast.tipo === 'error' ? AlertTriangle : CheckCircle;

  return (
    <div className={`toast toast-${toast.tipo}`} role="status">
      <Icon size={19} />
      <span>{toast.mensaje}</span>
      <button type="button" className="toast-close" onClick={onClose} aria-label="Cerrar notificación">
        ×
      </button>
    </div>
  );
}
