import type { ShiftStatistics } from './shift.types';

export interface ShiftAttendance extends ShiftStatistics {
  attended: number;
}

export interface DashboardStatistics {
  totalChullas: number;
  registeredChullas: number;
  availableChullas: number;
  attended: number;
  shifts: ShiftAttendance[];
}
