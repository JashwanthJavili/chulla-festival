import { EVENT_NAME, FESTIVAL_NAME } from '@/constants/appConstants';
import { SHIFT_CONFIG, TOTAL_CHULLAS } from '@/constants/shiftConfig';
import type { DatabaseSnapshot } from '@/services/database/database.types';
import { toChullaId, toShiftId } from '@/utils/chullaUtils';
import { createMockChullas } from './mockChullas';
import { createMockRegistrations } from './mockRegistrations';
import { createMockShifts } from './mockShifts';

const SAMPLE_REGISTRATION_COUNT = 44;

/** Builds every collection from one registration list, so they always agree. */
export function createSnapshot(registrationCount: number): DatabaseSnapshot {
  const now = new Date();
  const registrations = createMockRegistrations(registrationCount);
  const chullas = createMockChullas(registrations, now);
  const shifts = createMockShifts(new Set(registrations.map((registration) => registration.chullaNumber)));

  return {
    registrations: Object.fromEntries(registrations.map((registration) => [registration.id, registration])),
    contactNumbers: Object.fromEntries(registrations.map(({ contactNumber, id }) => [contactNumber, { registrationId: id }])),
    chullas: Object.fromEntries(chullas.map((chulla) => [toChullaId(chulla.chullaNumber), chulla])),
    shifts: Object.fromEntries(shifts.map((shift) => [toShiftId(shift.shiftNumber), shift])),
    appConfig: {
      festival_config: {
        festivalName: FESTIVAL_NAME,
        eventName: EVENT_NAME,
        registrationOpen: true,
        updatedAt: now,
      },
    },
    systemState: {
      allocation: {
        freeChullaNumbers: Object.fromEntries(
          SHIFT_CONFIG.map(({ shiftNumber }) => [
            shiftNumber,
            chullas
              .filter((chulla) => chulla.shiftNumber === shiftNumber && chulla.status === 'available')
              .map((chulla) => chulla.chullaNumber),
          ]),
        ),
        unusedChullaNumbers: [],
        nextChullaNumber: TOTAL_CHULLAS + 1,
        nextShiftNumber: SHIFT_CONFIG.length + 1,
        updatedAt: now,
      },
    },
  };
}

export const createSampleSnapshot = () => createSnapshot(SAMPLE_REGISTRATION_COUNT);
