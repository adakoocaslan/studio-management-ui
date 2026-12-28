
import { request } from '../api.js';

function normalizeMember(member) {
  return {
    ...member,
    name: member.fullName
  };
}

export async function getMembers(options) {
  const members = await request('/api/Studio/members', options);
  return members.map(normalizeMember);
}

export async function getMemberById(memberId, options) {
  const member = await request(
    `/api/Studio/members/${memberId}`, options
  );
  return normalizeMember(member);
}

export async function createMember(name) {
  const member = await request('/api/Studio/members', {
    method: 'POST',
    body: {
      fullName: name.trim(),
      membershipType: 'Standart',
      monthlyFee: 0
    }
  });

  return normalizeMember(member);
}

export async function updateMember(memberId, name) {
  const current = await getMemberById(memberId);

  await request(`/api/Studio/members/${memberId}`, {
    method: 'PUT',
    body: {
      id: memberId,
      fullName: name.trim(),
      membershipType: current.membershipType,
      monthlyFee: current.monthlyFee
    }
  });

  return getMemberById(memberId);
}

export function deleteMember(memberId) {
  return request(`/api/Studio/members/${memberId}`, {
    method: 'DELETE'
  });
}

export function getMemberLessons(memberId, options) {
  return request(`/api/members/getMemberLessons/${memberId}`, options);
}

export function updateMemberLessons(memberId, lessonTypeIds) {
  return request(`/api/members/updateMemberLessons/${memberId}`, {
    method: 'PUT',
    body: { lessonTypeIds }
  });
}

export function getMemberMonthlyFee(memberId, options) {
  return request(`/api/members/getMemberMonthlyFee/${memberId}`, options);
}

export function updateMemberMonthlyFee(memberId, monthlyFee) {
  return request(`/api/members/updateMemberMonthlyFee/${memberId}`, {
    method: 'PUT',
    body: { monthlyFee: Number(monthlyFee) }
  });
}

export function getMemberDue(memberId, period, options) {
  return request(`/api/members/getMemberDue/${memberId}/${period}`, options);
}

export function updateMemberDue(memberId, period, { amount, isPaid }) {
  return request(`/api/members/updateMemberDue/${memberId}/${period}`, {
    method: 'PUT',
    body: { amount: Number(amount), isPaid }
  });
}
