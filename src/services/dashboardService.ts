import type { DashboardStatistics } from '@/types/dashboard.types';
import { registrationRepository } from './repositories/registrationRepository';
import { getShiftStatistics } from './shiftService';

export async function getDashboardStatistics(): Promise<DashboardStatistics> {
  const [statistics, registrations] = await Promise.all([getShiftStatistics(), registrationRepository.getAll()]);
  const arrived = registrations.filter((registration) => registration.attendedAt);
  const shifts = statistics.map((shift) => ({
    ...shift,
    attended: arrived.filter((registration) => registration.shiftNumber === shift.shiftNumber).length,
  }));
  const totalChullas = shifts.reduce((sum, shift) => sum + shift.capacity, 0);
  const registeredChullas = shifts.reduce((sum, shift) => sum + shift.registered, 0);
  return { totalChullas, registeredChullas, availableChullas: totalChullas - registeredChullas, attended: arrived.length, shifts };
}
