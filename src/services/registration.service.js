import { request } from '../api.js';

const base = '/api/members/registrations/';
export function getRegistrations(id) {
  return request(base + id);
}
export function addRegistration(id, sessionId) {
  return request(base + id, { method: 'POST', body: { sessionId: Number(sessionId) } });
}
export function removeRegistration(id, registrationId) {
  return request(base + id + '/' + registrationId, { method: 'DELETE' });
}
