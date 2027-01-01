import type { SlotStatistics } from './slot.types';

export interface SlotAttendance extends SlotStatistics {
  attended: number;
}

export interface DashboardStatistics {
  registeredChullas: number;
  availableChullas: number;
  attended: number;
  slots: SlotAttendance[];
}
