export const padChullaNumber = (chullaNumber: number) => String(chullaNumber).padStart(3, '0');
export const toSlotId = (slotNumber: number) => `slot_${slotNumber}`;

export const percentage = (part: number, total: number) =>
  total === 0 ? 0 : Math.round((part / total) * 1000) / 10;
