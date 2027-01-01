/** `slots/slot_{n}` */
export interface Slot {
  /** Permanent identifier. Slots are ordered by time, not by this number. */
  slotNumber: number;
  /** 24-hour `HH:mm`. Fixed once somebody has registered. */
  startTime: string;
  endTime: string;
  /** How many of its Chullas devotees can book. */
  capacity: number;
  /** The Chullas that belong to this slot, in ascending order. Unique across the festival. */
  chullaNumbers: number[];
  /** Lets the public page show availability without reading any devotee's details. */
  registeredCount: number;
}

export type SlotTiming = Pick<Slot, 'startTime' | 'endTime'>;
export type SlotInput = Pick<Slot, 'startTime' | 'endTime' | 'capacity'>;
export type AvailabilityStatus = 'available' | 'full';

export interface SlotStatistics extends SlotInput {
  slotId: string;
  slotNumber: number;
  registered: number;
  available: number;
  occupancyPercentage: number;
  status: AvailabilityStatus;
}
