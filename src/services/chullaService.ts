import type { Chulla, ChullaAvailability } from '@/types/chulla.types';
import { chullaRepository } from './repositories/chullaRepository';
import { shiftRepository } from './repositories/shiftRepository';

export interface ChullaWithAvailability extends Chulla {
  availability: ChullaAvailability;
}

export const getChullaByNumber = (chullaNumber: number) => chullaRepository.getByNumber(chullaNumber);

/** Chullas are allotted lowest first, so the open ones are the lowest free numbers in each shift. */
export async function getAllChullas(): Promise<ChullaWithAvailability[]> {
  const [chullas, shifts] = await Promise.all([chullaRepository.getAll(), shiftRepository.getAll()]);
  const placesLeft = new Map(shifts.map((shift) => [shift.shiftNumber, shift.capacity - shift.registeredCount]));
  return chullas.map((chulla) => {
    if (chulla.status === 'registered') return { ...chulla, availability: 'registered' };
    const left = placesLeft.get(chulla.shiftNumber) ?? 0;
    placesLeft.set(chulla.shiftNumber, left - 1);
    return { ...chulla, availability: left > 0 ? 'available' : 'closed' };
  });
}

export async function getChullasByShift(shiftNumber: number) {
  return (await getAllChullas()).filter((chulla) => chulla.shiftNumber === shiftNumber);
}

export async function getAvailableChullas() {
  return (await getAllChullas()).filter((chulla) => chulla.availability === 'available');
}

/** Preview only: the number is not reserved until a registration commits. */
export async function getNextAvailableChulla(shiftNumber: number): Promise<number | null> {
  return (await getChullasByShift(shiftNumber)).find((chulla) => chulla.availability === 'available')?.chullaNumber ?? null;
}
