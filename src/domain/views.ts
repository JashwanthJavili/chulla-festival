import type { DashboardStatistics } from '@/types/dashboard.types';
import type { Festival } from '@/types/festival.types';
import type { Registration, RegistrationRecord, RegistrationStatus } from '@/types/registration.types';
import type { Slot, SlotStatistics } from '@/types/slot.types';
import { percentage, toSlotId } from '@/utils/chullaUtils';
import type { Saved } from './store';

/* What the pages show, worked out from the stored documents. */

/** In order of time. */
export const toSlotStatistics = (slots: Slot[]): SlotStatistics[] =>
  [...slots]
    .sort((a, b) => `${a.startTime}${a.endTime}`.localeCompare(`${b.startTime}${b.endTime}`))
    .map(({ slotNumber, startTime, endTime, capacity, registeredCount }) => ({
      slotId: toSlotId(slotNumber),
      slotNumber,
      startTime,
      endTime,
      capacity,
      registered: registeredCount,
      available: Math.max(0, capacity - registeredCount),
      occupancyPercentage: percentage(registeredCount, capacity),
      status: registeredCount >= capacity ? 'full' : 'available',
    }));

export function toRegistrationStatus(festival: Festival, slots: Slot[]): RegistrationStatus {
  const statistics = toSlotStatistics(slots);
  const closedReason = !festival.registrationOpen ? 'closed_by_admin' : statistics.every((slot) => slot.status === 'full') ? 'full' : null;
  return { isOpen: closedReason === null, closedReason, slots: statistics };
}

export function toRegistrations(records: Saved<RegistrationRecord>[], slots: Slot[]): Registration[] {
  const timing = new Map(slots.map(({ slotNumber, startTime, endTime }) => [slotNumber, { startTime, endTime }]));
  // A slot and its registrations can arrive a moment apart; leave a registration out until its slot is here.
  return records.flatMap((record) => {
    const slotTiming = timing.get(record.slotNumber);
    return slotTiming ? [{ ...record, slotTiming }] : [];
  });
}

export function toDashboardStatistics(slots: Slot[], records: RegistrationRecord[]): DashboardStatistics {
  const arrived = records.filter((record) => record.attendedAt);
  const statistics = toSlotStatistics(slots).map((slot) => ({
    ...slot,
    attended: arrived.filter((record) => record.slotNumber === slot.slotNumber).length,
  }));
  return {
    registeredChullas: statistics.reduce((sum, slot) => sum + slot.registered, 0),
    availableChullas: statistics.reduce((sum, slot) => sum + slot.available, 0),
    attended: arrived.length,
    slots: statistics,
  };
}

/** Chullas a devotee could be moved to: the lowest free ones of each slot that still has room. */
export const toFreeChullas = (slots: Slot[], records: RegistrationRecord[]) => {
  const taken = new Set(records.map((record) => record.chullaNumber));
  return toSlotStatistics(slots).map((statistics) => {
    const slot = slots.find(({ slotNumber }) => slotNumber === statistics.slotNumber)!;
    return { slot: statistics, numbers: slot.chullaNumbers.filter((number) => !taken.has(number)).slice(0, statistics.available) };
  });
};
