export type AvailabilityStatus = 'available' | 'full';

/** `shifts/shift_{n}`. Shown to people as a "slot". */
export interface Shift {
  /** Permanent identifier. Shifts are ordered by time, not by this number. */
  shiftNumber: number;
  /** 24-hour `HH:mm` */
  startTime: string;
  endTime: string;
  /** How many Chullas devotees can book. */
  capacity: number;
  /** Written only in the same transaction as the Chulla it counts. */
  registeredCount: number;
  status: AvailabilityStatus;
}

export type ShiftInput = Pick<Shift, 'startTime' | 'endTime' | 'capacity'>;

export interface ShiftStatistics extends ShiftInput {
  shiftId: string;
  shiftNumber: number;
  registered: number;
  available: number;
  occupancyPercentage: number;
  status: AvailabilityStatus;
}
