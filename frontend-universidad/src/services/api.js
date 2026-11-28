const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8081/api';

/**
 * Cliente HTTP centralizado.
 * - credentials: 'include' -> envia la cookie JSESSIONID en cada peticion.
 * - Normaliza los errores del backend a instancias de Error con status.
 */
export async function request(path, { method = 'GET', body } = {}) {
  let response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    const error = new Error(
      'No se pudo conectar con el servidor. Verifica que Spring Boot esté en ejecución.',
    );
    error.status = 0;
    throw error;
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    // Si la sesión expiró, se notifica al AuthContext para cerrar la sesión local.
    if (response.status === 401 && !path.startsWith('/auth/')) {
      window.dispatchEvent(new Event('auth:unauthorized'));
    }

    const error = new Error(
      (data && data.message) || 'No fue posible comunicarse con el servidor.',
    );
    error.status = response.status;
    error.details = data;
    throw error;
  }

  return data;
}

export { API_URL };
