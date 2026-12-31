/** The slots a new festival starts with. Admins add, change and remove slots from the Slots page. */
export const CHULLAS_PER_SHIFT = 30;

export const SHIFT_CONFIG = [
  { shiftNumber: 1, startTime: '08:00', endTime: '08:30' },
  { shiftNumber: 2, startTime: '08:30', endTime: '09:00' },
  { shiftNumber: 3, startTime: '09:00', endTime: '09:30' },
  { shiftNumber: 4, startTime: '09:30', endTime: '10:00' },
] as const;

export const TOTAL_CHULLAS = SHIFT_CONFIG.length * CHULLAS_PER_SHIFT;

/** Most Chullas one slot can have. */
export const MAX_SHIFT_CAPACITY = 200;
