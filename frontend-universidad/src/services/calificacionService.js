import { request } from './api';

export function getCalificaciones() {
  return request('/calificaciones');
}

export function createCalificacion(data) {
  return request('/calificaciones', { method: 'POST', body: data });
}

export function updateCalificacion(id, data) {
  return request(`/calificaciones/${id}`, { method: 'PUT', body: data });
}

export function deleteCalificacion(id) {
  return request(`/calificaciones/${id}`, { method: 'DELETE' });
}
