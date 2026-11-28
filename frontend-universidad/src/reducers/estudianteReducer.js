export const estadoInicial = {
  estudiantes: [],
  loading: false,
  error: null,
  estudianteEditando: null,
};

/**
 * Reducer central del modulo de estudiantes.
 * Concentra las transiciones de estado para que el componente
 * DashboardAdmin solo se encargue de disparar acciones.
 */
export function estudianteReducer(state, action) {
  switch (action.type) {
    case 'FETCH_START':
      return { ...state, loading: true, error: null };

    case 'FETCH_SUCCESS':
      return { ...state, loading: false, error: null, estudiantes: action.payload };

    case 'FETCH_ERROR':
      return { ...state, loading: false, error: action.payload };

    case 'ADD_ESTUDIANTE':
      return {
        ...state,
        estudiantes: ordenar([...state.estudiantes, action.payload]),
        estudianteEditando: null,
      };

    case 'UPDATE_ESTUDIANTE':
      return {
        ...state,
        estudiantes: ordenar(
          state.estudiantes.map((estudiante) =>
            estudiante.id === action.payload.id ? action.payload : estudiante,
          ),
        ),
        estudianteEditando: null,
      };

    case 'DELETE_ESTUDIANTE':
      return {
        ...state,
        estudiantes: state.estudiantes.filter(
          (estudiante) => estudiante.id !== action.payload,
        ),
        estudianteEditando:
          state.estudianteEditando?.id === action.payload
            ? null
            : state.estudianteEditando,
      };

    case 'SET_EDITANDO':
      return { ...state, estudianteEditando: action.payload };

    case 'CLEAR_EDITANDO':
      return { ...state, estudianteEditando: null };

    default:
      return state;
  }
}

function ordenar(lista) {
  return [...lista].sort((a, b) =>
    `${a.apellido} ${a.nombre}`.localeCompare(`${b.apellido} ${b.nombre}`, 'es'),
  );
}
