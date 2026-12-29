// Salon ve ders türlerini okuyan istekleri bir araya getirir.
import { request } from '../api.js';

export function getRooms(options) {
  return request('/api/rooms/getRooms', options);
}

export function getLessonTypes(options) {
  return request('/api/lesson-types/getLessonTypes', options);
}

export function saveCatalog(kind, form) {
  return request('/api/catalog/' + kind + (form.id ? '/' + form.id : ''), {
    method: form.id ? 'PUT' : 'POST',
    body: { ...form, name: form.name.trim(), capacity: Number(form.capacity) },
  });
}

export function removeCatalog(kind, id) {
  return request('/api/catalog/' + kind + '/' + id, { method: 'DELETE' });
}
