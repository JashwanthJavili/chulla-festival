import { database } from '@/services/database';

export const shiftRepository = {
  async getAll() {
    const shifts = await database.list('shifts');
    return shifts.sort((a, b) => `${a.startTime}${a.endTime}`.localeCompare(`${b.startTime}${b.endTime}`));
  },
};
