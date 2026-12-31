import { CHULLAS_PER_SHIFT, SHIFT_CONFIG } from '@/constants/shiftConfig';
import type { Shift } from '@/types/shift.types';

/** `takenChullas` is the set of registered Chulla numbers. */
export const createMockShifts = (takenChullas: ReadonlySet<number>): Shift[] =>
  SHIFT_CONFIG.map((config) => {
    const first = (config.shiftNumber - 1) * CHULLAS_PER_SHIFT + 1;
    let registeredCount = 0;
    for (let number = first; number < first + CHULLAS_PER_SHIFT; number++) {
      if (takenChullas.has(number)) registeredCount++;
    }
    return {
      ...config,
      capacity: CHULLAS_PER_SHIFT,
      registeredCount,
      status: registeredCount >= CHULLAS_PER_SHIFT ? 'full' : 'available',
    };
  });
