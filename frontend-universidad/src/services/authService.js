import { request } from './api';

export function login(credentials) {
  return request('/auth/login', { method: 'POST', body: credentials });
}

export function logout() {
  return request('/auth/logout', { method: 'POST' });
}

/**
 * Recupera la sesion activa. Devuelve null si el backend responde 401,
 * lo que permite restaurar el estado al recargar la pagina.
 */
export async function checkSession() {
  try {
    return await request('/auth/me');
  } catch (error) {
    if (error.status === 401) return null;
    throw error;
  }
}
