import { CHULLAS_PER_SHIFT } from '@/constants/shiftConfig';

export const padChullaNumber = (chullaNumber: number) => String(chullaNumber).padStart(3, '0');
export const toChullaId = (chullaNumber: number) => `chulla_${padChullaNumber(chullaNumber)}`;
export const toChullaCode = (chullaNumber: number) => `CH-${padChullaNumber(chullaNumber)}`;
export const toShiftId = (shiftNumber: number) => `shift_${shiftNumber}`;
/** For the starting data only. Later slots can own any numbers; read `chulla.shiftNumber` instead. */
export const shiftNumberForChulla = (chullaNumber: number) => Math.ceil(chullaNumber / CHULLAS_PER_SHIFT);

export const percentage = (part: number, total: number) =>
  total === 0 ? 0 : Math.round((part / total) * 1000) / 10;
