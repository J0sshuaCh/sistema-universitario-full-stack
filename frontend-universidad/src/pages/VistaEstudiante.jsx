import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { getMiPerfil } from '../services/estudianteService';
import { getCalificaciones } from '../services/calificacionService';
import { PageHeader } from '../components/PageHeader';
import { Avatar, RoleBadge } from '../components/Avatar';
import { Spinner } from '../components/Spinner';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Calendar,
  GraduationCap,
  IdCard,
  Refresh,
  ShieldCheck,
  TrendUp,
} from '../components/Icons';

const ESCALA = [
  { rango: '18 – 20', etiqueta: 'Excelente', tono: 'high' },
  { rango: '14 – 17', etiqueta: 'Bueno', tono: 'mid' },
  { rango: '11 – 13', etiqueta: 'Regular', tono: 'low' },
  { rango: '0 – 10', etiqueta: 'Desaprobado', tono: 'fail' },
];

function tonoNota(nota) {
  if (nota >= 18) return 'high';
  if (nota >= 14) return 'mid';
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

export function VistaEstudiante() {
  const { user } = useAuth();
  const [perfil, setPerfil] = useState(null);
  const [calificaciones, setCalificaciones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [fechaHoy] = useState(() =>
    new Intl.DateTimeFormat('es-PE', {
      day: '2-digit',
      month: 'long',
    }).format(new Date()),
  );

  const cargar = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [datosPerfil, notas] = await Promise.all([getMiPerfil(), getCalificaciones()]);
      setPerfil(datosPerfil);
      setCalificaciones(notas);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const resumen = useMemo(() => {
    if (calificaciones.length === 0) {
      return { promedio: 0, aprobadas: 0, mejor: null };
    }
    const suma = calificaciones.reduce((total, item) => total + item.nota, 0);
    return {
      promedio: suma / calificaciones.length,
      aprobadas: calificaciones.filter((item) => item.nota >= 11).length,
      mejor: calificaciones.reduce((max, item) => (item.nota > max.nota ? item : max)),
    };
  }, [calificaciones]);

  const promedioTexto = resumen.promedio ? resumen.promedio.toFixed(1) : '—';
  const anillo = Math.round((resumen.promedio / 20) * 100);

  return (
    <>
      <PageHeader
        eyebrow="Panel estudiante"
        title="Mi expediente"
        description="Consulta tus calificaciones y el avance de tu semestre. Solo tú puedes ver esta información."
        actions={
          <div className="header-actions">
            <RoleBadge rol="ROLE_ESTUDIANTE" />
            <span className="header-user">
              <ShieldCheck size={15} />
              {user?.nombre}
            </span>
          </div>
        }
      />

      {loading ? (
        <div className="card page-loading">
          <Spinner size={26} />
          <p>Cargando tu expediente…</p>
        </div>
      ) : error ? (
        <div className="card card-body">
          <div className="alert alert-error" role="alert">
            <AlertTriangle size={18} />
            <div>
              <strong>No se pudo cargar tu expediente.</strong>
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
          <section className="student-hero">
            <div className="hero-identity">
              <span className="hero-avatar">
                <Avatar nombre={`${perfil.nombre} ${perfil.apellido}`} size="lg" />
              </span>
              <div>
                <span className="hero-eyebrow">Expediente académico · 2026</span>
                <h2>
                  {perfil.nombre} {perfil.apellido}
                </h2>
                <div className="hero-meta">
                  <span>
                    <IdCard size={15} />
                    {perfil.codigo}
                  </span>
                  <span>
                    <BookOpen size={15} />
                    {perfil.carrera}
                  </span>
                </div>
              </div>
            </div>

            <div className="hero-score">
              <div className="score-ring" style={{ '--score': anillo }}>
                <div className="score-ring-inner">
                  <strong>{promedioTexto}</strong>
                  <span>promedio</span>
                </div>
              </div>
              <span className="hero-score-caption">Escala vigesimal · {anillo}%</span>
            </div>
          </section>

          <section className="stats-grid" aria-label="Resumen académico">
            <article className="stat-card">
              <span className="stat-icon">
                <Calendar size={21} />
              </span>
              <div>
                <span className="stat-value">{calificaciones.length}</span>
                <span className="stat-label">Evaluaciones registradas</span>
              </div>
            </article>

            <article className="stat-card">
              <span className="stat-icon">
                <Award size={21} />
              </span>
              <div>
                <span className="stat-value">
                  {resumen.aprobadas}
                  <small>/{calificaciones.length}</small>
                </span>
                <span className="stat-label">Evaluaciones aprobadas</span>
              </div>
            </article>

            <article className="stat-card">
              <span className="stat-icon">
                <TrendUp size={21} />
              </span>
              <div>
                <span className="stat-value">
                  {resumen.mejor ? resumen.mejor.nota.toFixed(1) : '—'}
                </span>
                <span className="stat-label">
                  {resumen.mejor
                    ? `Mejor nota · ${resumen.mejor.nombreCurso}`
                    : 'Mejor nota'}
                </span>
              </div>
            </article>
          </section>

          <div className="student-grid">
            <section className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Calificaciones del semestre</h2>
                  <p className="card-subtitle">
                    {calificaciones.length} evaluaciones · actualizado al {fechaHoy}
                  </p>
                </div>
                <span className="header-user">
                  <GraduationCap size={15} />
                  {perfil.carrera}
                </span>
              </div>

              {calificaciones.length === 0 ? (
                <div className="empty-state">
                  <span className="empty-icon">
                    <Award size={26} />
                  </span>
                  <h3>Sin calificaciones todavía</h3>
                  <p>Cuando tus docentes registren notas aparecerán en este espacio.</p>
                </div>
              ) : (
                <div className="grade-list">
                  {calificaciones.map((calificacion) => (
                    <article className="grade-item" key={calificacion.id}>
                      <div className="grade-item-main">
                        <div className="grade-item-head">
                          <strong>{calificacion.nombreCurso}</strong>
                          <span className="code-chip">{calificacion.codigoCurso}</span>
                        </div>
                        <span className="grade-item-sub">
                          {calificacion.tipoEvaluacion} ·{' '}
                          {formatearFecha(calificacion.fechaRegistro)}
                        </span>
                        <div className="score-bar" aria-hidden="true">
                          <span
                            className={`score-bar-fill ${tonoNota(calificacion.nota)}`}
                            style={{ width: `${(calificacion.nota / 20) * 100}%` }}
                          />
                        </div>
                        {calificacion.observacion && (
                          <p className="grade-observation">“{calificacion.observacion}”</p>
                        )}
                      </div>

                      <div className="grade-item-score">
                        <span className={`score-pill ${tonoNota(calificacion.nota)}`}>
                          {calificacion.nota.toFixed(1)}
                        </span>
                        <span className={`score-status ${tonoNota(calificacion.nota)}`}>
                          {calificacion.nota >= 11 ? 'Aprobado' : 'Desaprobado'}
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <aside className="student-aside">
              <section className="card">
                <div className="card-header">
                  <div>
                    <h2 className="card-title">Escala vigesimal</h2>
                    <p className="card-subtitle">Referencia de rendimiento</p>
                  </div>
                </div>
                <div className="card-body scale-list">
                  {ESCALA.map((nivel) => (
                    <div className="scale-item" key={nivel.rango}>
                      <span className={`scale-dot ${nivel.tono}`} />
                      <span className="scale-range">{nivel.rango}</span>
                      <span className="scale-label">{nivel.etiqueta}</span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="card tip-card">
                <h3>Privacidad de tus datos</h3>
                <p>
                  La API filtra las calificaciones por tu usuario autenticado. Aunque
                  intentes consultar otro expediente, Spring Security responderá{' '}
                  <code>403</code>.
                </p>
                <p className="tip-footer">
                  <ShieldCheck size={14} />
                  Sesión vinculada a tu cuenta
                </p>
              </section>
            </aside>
          </div>
        </>
      )}
    </>
  );
}
