/** The slots a new festival starts with. Admins add, change and remove slots on the Home page. */
export const CHULLAS_PER_SLOT = 30;

export const STARTING_SLOTS = [
  { startTime: '08:00', endTime: '08:30' },
  { startTime: '08:30', endTime: '09:00' },
  { startTime: '09:00', endTime: '09:30' },
  { startTime: '09:30', endTime: '10:00' },
] as const;

/** Most Chullas one slot can have. */
export const MAX_SLOT_CAPACITY = 200;
