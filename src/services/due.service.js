import { request } from '../api.js';

export function deleteMemberDue(memberId, period) {
  return request('/api/members/deleteMemberDue/' + Number(memberId) + '/' + encodeURIComponent(period), {
    method: 'DELETE'
  });
}
