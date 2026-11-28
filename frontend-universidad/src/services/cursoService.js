import { request } from './api';

export function getCursos() {
  return request('/cursos');
}
