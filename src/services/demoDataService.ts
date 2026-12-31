import { TOTAL_CHULLAS } from '@/constants/shiftConfig';
import { createSampleSnapshot, createSnapshot } from '@/data/mockSnapshot';
import { mockDatabase } from './database';

/** Development only. Remove together with the mock database. */
export const loadSampleData = () => mockDatabase.replaceAll(createSampleSnapshot());
export const fillEveryChulla = () => mockDatabase.replaceAll(createSnapshot(TOTAL_CHULLAS));

/** Keeps the slots as the admin set them. */
export const clearAllRegistrations = () =>
  mockDatabase.transform((snapshot) => {
    const chullas = Object.values(snapshot.chullas);
    for (const chulla of chullas) Object.assign(chulla, { status: 'available', registrationId: null });
    for (const shift of Object.values(snapshot.shifts))
      Object.assign(shift, { registeredCount: 0, status: shift.capacity > 0 ? 'available' : 'full' });
    const { allocation } = snapshot.systemState;
    for (const shiftNumber of Object.keys(allocation.freeChullaNumbers))
      allocation.freeChullaNumbers[shiftNumber] = chullas
        .filter((chulla) => chulla.shiftNumber === Number(shiftNumber))
        .map((chulla) => chulla.chullaNumber)
        .sort((a, b) => a - b);
    return { ...snapshot, registrations: {}, contactNumbers: {} };
  });
