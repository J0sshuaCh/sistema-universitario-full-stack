import { useEffect, useState } from 'react';
import { createEstudiante, updateEstudiante } from '../services/estudianteService';
import { AlertTriangle, CheckCircle, Pencil, Plus, X } from './Icons';
import { Spinner } from './Spinner';

const CAMPOS_VACIOS = {
  codigo: '',
  nombre: '',
  apellido: '',
  correo: '',
  carrera: '',
};

const CARRERAS = [
  'Ingeniería de Sistemas',
  'Ingeniería de Software',
  'Ciencias de la Computación',
  'Ingeniería Industrial',
  'Administración',
  'Derecho',
  'Medicina Humana',
];

function validar(form) {
  const errores = {};

  if (!form.codigo.trim()) {
    errores.codigo = 'El código es obligatorio.';
  } else if (!/^[A-Za-z0-9-]{4,20}$/.test(form.codigo.trim())) {
    errores.codigo = 'Usa entre 4 y 20 letras, números o guiones.';
  }

  if (!form.nombre.trim()) errores.nombre = 'El nombre es obligatorio.';
  if (!form.apellido.trim()) errores.apellido = 'El apellido es obligatorio.';

  if (!form.correo.trim()) {
    errores.correo = 'El correo es obligatorio.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.correo.trim())) {
    errores.correo = 'Ingresa un correo válido.';
  }

  if (!form.carrera.trim()) errores.carrera = 'La carrera es obligatoria.';

  return errores;
}

export function FormularioEstudiante({ estudianteEditando, onGuardado, onCancelar }) {
  const [form, setForm] = useState(CAMPOS_VACIOS);
  const [errores, setErrores] = useState({});
  const [erroresBackend, setErroresBackend] = useState({});
  const [mensaje, setMensaje] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const editando = Boolean(estudianteEditando);

  useEffect(() => {
    if (estudianteEditando) {
      setForm({
        codigo: estudianteEditando.codigo,
        nombre: estudianteEditando.nombre,
        apellido: estudianteEditando.apellido,
        correo: estudianteEditando.correo,
        carrera: estudianteEditando.carrera,
      });
    } else {
      setForm(CAMPOS_VACIOS);
    }
    setErrores({});
    setErroresBackend({});
    setMensaje(null);
  }, [estudianteEditando]);

  const cambiar = (campo) => (event) => {
    setForm((anterior) => ({ ...anterior, [campo]: event.target.value }));
    setErrores((anterior) => ({ ...anterior, [campo]: undefined }));
    setErroresBackend((anterior) => ({ ...anterior, [campo]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validacion = validar(form);
    setErrores(validacion);
    if (Object.keys(validacion).length > 0) return;

    setEnviando(true);
    setMensaje(null);
    setErroresBackend({});

    try {
      const payload = {
        codigo: form.codigo.trim(),
        nombre: form.nombre.trim(),
        apellido: form.apellido.trim(),
        correo: form.correo.trim().toLowerCase(),
        carrera: form.carrera.trim(),
      };

      const guardado = editando
        ? await updateEstudiante(estudianteEditando.id, payload)
        : await createEstudiante(payload);

      onGuardado(guardado, editando);
      if (!editando) {
        setMensaje({
          tipo: 'success',
          texto: 'Estudiante registrado correctamente.',
        });
        setForm(CAMPOS_VACIOS);
      }
    } catch (error) {
      if (error.details?.errores) {
        setErroresBackend(error.details.errores);
      }
      setMensaje({ tipo: 'error', texto: error.message });
    } finally {
      setEnviando(false);
    }
  };

  const errorDe = (campo) => errores[campo] || erroresBackend[campo];

  return (
    <section className={`card form-card${editando ? ' is-editing' : ''}`}>
      <div className="card-header">
        <div>
          <h2 className="card-title">
            {editando ? 'Editar estudiante' : 'Nuevo estudiante'}
          </h2>
          <p className="card-subtitle">
            {editando
              ? 'Modificando el registro seleccionado.'
              : 'Completa los datos del alumno.'}
          </p>
        </div>
        <span className={`form-mode${editando ? ' edit' : ''}`}>
          {editando ? <Pencil size={14} /> : <Plus size={14} />}
          {editando ? 'Edición' : 'Alta'}
        </span>
      </div>

      <form className="card-body" onSubmit={handleSubmit} noValidate>
        <div className="form-grid">
          <div className="field full">
            <label htmlFor="codigo">Código de matrícula</label>
            <input
              id="codigo"
              value={form.codigo}
              onChange={cambiar('codigo')}
              placeholder="20240006"
              className={errorDe('codigo') ? 'has-error' : ''}
              autoComplete="off"
            />
            {errorDe('codigo') && <span className="field-error">{errorDe('codigo')}</span>}
          </div>

          <div className="field">
            <label htmlFor="nombre">Nombres</label>
            <input
              id="nombre"
              value={form.nombre}
              onChange={cambiar('nombre')}
              placeholder="Ana Lucía"
              className={errorDe('nombre') ? 'has-error' : ''}
              autoComplete="off"
            />
            {errorDe('nombre') && <span className="field-error">{errorDe('nombre')}</span>}
          </div>

          <div className="field">
            <label htmlFor="apellido">Apellidos</label>
            <input
              id="apellido"
              value={form.apellido}
              onChange={cambiar('apellido')}
              placeholder="Mendoza Ríos"
              className={errorDe('apellido') ? 'has-error' : ''}
              autoComplete="off"
            />
            {errorDe('apellido') && <span className="field-error">{errorDe('apellido')}</span>}
          </div>

          <div className="field full">
            <label htmlFor="correo">Correo institucional</label>
            <input
              id="correo"
              type="email"
              value={form.correo}
              onChange={cambiar('correo')}
              placeholder="ana.mendoza@universidad.edu.pe"
              className={errorDe('correo') ? 'has-error' : ''}
              autoComplete="off"
            />
            {errorDe('correo') && <span className="field-error">{errorDe('correo')}</span>}
          </div>

          <div className="field full">
            <label htmlFor="carrera">Carrera profesional</label>
            <input
              id="carrera"
              list="lista-carreras"
              value={form.carrera}
              onChange={cambiar('carrera')}
              placeholder="Ingeniería de Sistemas"
              className={errorDe('carrera') ? 'has-error' : ''}
              autoComplete="off"
            />
            <datalist id="lista-carreras">
              {CARRERAS.map((carrera) => (
                <option key={carrera} value={carrera} />
              ))}
            </datalist>
            {errorDe('carrera') && <span className="field-error">{errorDe('carrera')}</span>}
          </div>
        </div>

        {mensaje && (
          <div className={`alert alert-${mensaje.tipo}`} role="alert">
            {mensaje.tipo === 'success' ? (
              <CheckCircle size={17} />
            ) : (
              <AlertTriangle size={17} />
            )}
            <span>{mensaje.texto}</span>
          </div>
        )}

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={enviando}>
            {enviando ? <Spinner size={16} /> : editando ? <CheckCircle size={17} /> : <Plus size={17} />}
            {enviando
              ? 'Guardando…'
              : editando
                ? 'Guardar cambios'
                : 'Registrar estudiante'}
          </button>

          {editando && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onCancelar}
              disabled={enviando}
            >
              <X size={16} />
              Cancelar
            </button>
          )}
        </div>

        <p className="form-footnote">
          Los campos se validan en el cliente y nuevamente en Spring Boot con
          Bean&nbsp;Validation.
        </p>
      </form>
    </section>
  );
}
