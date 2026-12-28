import { request } from '../api.js';

export async function getDashboardSummary(options) {
  const data = await request('/api/Studio/summary', options);

  return {
    rooms: data.totalRooms,
    members: data.totalMembers,
    trainers: data.totalTrainers
  };
}
