import { MAX_SHIFT_CAPACITY } from '@/constants/shiftConfig';
import type { Chulla } from '@/types/chulla.types';
import type { AllocationState } from '@/types/common.types';
import type { Shift, ShiftInput, ShiftStatistics } from '@/types/shift.types';
import { percentage, toChullaCode, toChullaId, toShiftId } from '@/utils/chullaUtils';
import { readAllocationState, required } from './allocationService';
import { database } from './database';
import type { Transaction } from './database/database.types';
import { AppError } from './errors';
import { chullaRepository } from './repositories/chullaRepository';
import { ALLOCATION_STATE_ID } from './repositories/configRepository';
import { shiftRepository } from './repositories/shiftRepository';

const toStatistics = (shift: Shift, registered: number): ShiftStatistics => ({
  shiftId: toShiftId(shift.shiftNumber),
  shiftNumber: shift.shiftNumber,
  startTime: shift.startTime,
  endTime: shift.endTime,
  capacity: shift.capacity,
  registered,
  available: shift.capacity - registered,
  occupancyPercentage: percentage(registered, shift.capacity),
  status: registered >= shift.capacity ? 'full' : 'available',
});

export const getAllShifts = () => shiftRepository.getAll();

/** From the shift documents alone, so the public page never reads Chullas. */
export async function getShiftAvailability(): Promise<ShiftStatistics[]> {
  const shifts = await shiftRepository.getAll();
  return shifts.map((shift) => toStatistics(shift, shift.registeredCount));
}

/** Counted from the actual Chulla records, for the admin area. */
export async function getShiftStatistics(): Promise<ShiftStatistics[]> {
  const [shifts, chullas] = await Promise.all([shiftRepository.getAll(), chullaRepository.getAll()]);
  return shifts.map((shift) =>
    toStatistics(
      shift,
      chullas.filter((chulla) => chulla.shiftNumber === shift.shiftNumber && chulla.status === 'registered').length,
    ),
  );
}

function assertValidShift({ startTime, endTime, capacity }: ShiftInput, minimumCapacity: number) {
  if (!/^\d{2}:\d{2}$/.test(startTime) || !/^\d{2}:\d{2}$/.test(endTime))
    throw new AppError('slot_invalid', 'Please choose a start time and an end time.');
  if (endTime <= startTime) throw new AppError('slot_invalid', 'The end time must be after the start time.');
  if (!Number.isInteger(capacity) || capacity < 0 || capacity > MAX_SHIFT_CAPACITY)
    throw new AppError('capacity_invalid', `Enter a whole number of Chullas, up to ${MAX_SHIFT_CAPACITY}.`);
  if (capacity < minimumCapacity)
    throw new AppError(
      'capacity_invalid',
      minimumCapacity === 1
        ? 'Enter at least 1 Chulla.'
        : `${minimumCapacity} devotees are already registered, so the number cannot be lower than that.`,
    );
}

/** The free lists have one entry per shift, so they also tell a transaction which shifts exist. */
async function assertTimeIsFree(transaction: Transaction, state: AllocationState, input: ShiftInput, exceptShift?: number) {
  for (const number of Object.keys(state.freeChullaNumbers).map(Number)) {
    if (number === exceptShift) continue;
    const other = await transaction.get('shifts', toShiftId(number));
    if (other?.startTime === input.startTime && other.endTime === input.endTime)
      throw new AppError('slot_invalid', 'There is already a slot at this time.');
  }
}

/** Creates `count` new Chullas for a shift and returns the changed allocation state. */
function addChullas(transaction: Transaction, state: AllocationState, shiftNumber: number, count: number): AllocationState {
  const now = database.now();
  const reused = state.unusedChullaNumbers.slice(0, count);
  const fresh = Array.from({ length: count - reused.length }, (_, index) => state.nextChullaNumber + index);
  const numbers = [...reused, ...fresh];
  for (const chullaNumber of numbers) {
    const chulla: Chulla = {
      chullaNumber,
      chullaCode: toChullaCode(chullaNumber),
      shiftId: toShiftId(shiftNumber),
      shiftNumber,
      status: 'available',
      registrationId: null,
      createdAt: now,
      updatedAt: now,
    };
    transaction.set('chullas', toChullaId(chullaNumber), chulla);
  }
  const free = [...(state.freeChullaNumbers[shiftNumber] ?? []), ...numbers].sort((a, b) => a - b);
  return {
    ...state,
    freeChullaNumbers: { ...state.freeChullaNumbers, [shiftNumber]: free },
    unusedChullaNumbers: state.unusedChullaNumbers.slice(reused.length),
    nextChullaNumber: state.nextChullaNumber + fresh.length,
    updatedAt: now,
  };
}

export async function createShift(input: ShiftInput): Promise<Shift> {
  assertValidShift(input, 1);
  return database.runTransaction(async (transaction) => {
    const state = await readAllocationState(transaction);
    await assertTimeIsFree(transaction, state, input);
    const { startTime, endTime, capacity } = input;
    const shift: Shift = { shiftNumber: state.nextShiftNumber, startTime, endTime, capacity, registeredCount: 0, status: 'available' };
    transaction.set('shifts', toShiftId(shift.shiftNumber), shift);
    transaction.set('systemState', ALLOCATION_STATE_ID, {
      ...addChullas(transaction, state, shift.shiftNumber, capacity),
      nextShiftNumber: state.nextShiftNumber + 1,
    });
    return shift;
  });
}

/**
 * Changes a shift. The capacity can never drop below the devotees already registered,
 * and the time is fixed once somebody has registered for it.
 */
export async function updateShift(shiftNumber: number, changes: Partial<ShiftInput>): Promise<void> {
  const id = toShiftId(shiftNumber);
  await database.runTransaction(async (transaction) => {
    const shift = await transaction.get('shifts', id);
    if (!shift) throw new AppError('not_found', 'This slot no longer exists.');
    const state = await readAllocationState(transaction);
    const { startTime, endTime, capacity } = { ...shift, ...changes };
    assertValidShift({ startTime, endTime, capacity }, shift.registeredCount);

    if (startTime !== shift.startTime || endTime !== shift.endTime) {
      if (shift.registeredCount > 0)
        throw new AppError('slot_invalid', 'Devotees are already registered for this time, so it cannot be changed.');
      await assertTimeIsFree(transaction, state, { startTime, endTime, capacity }, shiftNumber);
    }

    const existing = shift.registeredCount + required(state.freeChullaNumbers[shiftNumber] ?? null, 'allocation').length;
    if (capacity > existing)
      transaction.set('systemState', ALLOCATION_STATE_ID, addChullas(transaction, state, shiftNumber, capacity - existing));
    transaction.update('shifts', id, {
      startTime,
      endTime,
      capacity,
      status: shift.registeredCount >= capacity ? 'full' : 'available',
    });
  });
}

/** Removes a shift nobody has registered for. Its Chulla numbers go to the next new shift. */
export async function deleteShift(shiftNumber: number): Promise<void> {
  const id = toShiftId(shiftNumber);
  await database.runTransaction(async (transaction) => {
    const shift = await transaction.get('shifts', id);
    if (!shift) throw new AppError('not_found', 'This slot no longer exists.');
    const state = await readAllocationState(transaction);
    if (shift.registeredCount > 0)
      throw new AppError('slot_invalid', 'Devotees are already registered for this slot, so it cannot be removed.');

    const { [shiftNumber]: released, ...remaining } = state.freeChullaNumbers;
    for (const chullaNumber of released) transaction.delete('chullas', toChullaId(chullaNumber));
    transaction.delete('shifts', id);
    transaction.update('systemState', ALLOCATION_STATE_ID, {
      freeChullaNumbers: remaining,
      unusedChullaNumbers: [...state.unusedChullaNumbers, ...released].sort((a, b) => a - b),
      updatedAt: database.now(),
    });
  });
}
