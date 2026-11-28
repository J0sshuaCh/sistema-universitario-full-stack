import { request } from './api';

export function getEstudiantes() {
  return request('/estudiantes');
}

export function getMiPerfil() {
  return request('/estudiantes/mi-perfil');
}

export function createEstudiante(data) {
  return request('/estudiantes', { method: 'POST', body: data });
}

export function updateEstudiante(id, data) {
  return request(`/estudiantes/${id}`, { method: 'PUT', body: data });
}

export function deleteEstudiante(id) {
  return request(`/estudiantes/${id}`, { method: 'DELETE' });
}
