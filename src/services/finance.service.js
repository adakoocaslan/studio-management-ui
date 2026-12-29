import { request } from '../api.js';

export function getReport(type, date) {
  return request('/api/finance/report?' + new URLSearchParams({ type, date }));
}
export function getPayments() {
  return request('/api/trainer-payments');
}
export function savePayment(p) {
  return request('/api/trainer-payments/' + p.sessionId, {
    method: 'PUT', body: { amount: Number(p.amount), isPaid: p.isPaid }
  });
}
