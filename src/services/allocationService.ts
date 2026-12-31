import type { Chulla } from '@/types/chulla.types';
import type { Registration } from '@/types/registration.types';
import type { Shift } from '@/types/shift.types';
import type { AllocationState } from '@/types/common.types';
import { toChullaId, toShiftId } from '@/utils/chullaUtils';
import { database } from './database';
import type { Transaction } from './database/database.types';
import { AppError } from './errors';
import { ALLOCATION_STATE_ID, FESTIVAL_CONFIG_ID } from './repositories/configRepository';

/*
 * Each function below reads everything it needs, then writes, because Firestore
 * transactions reject a read after a write. Callers may add writes afterwards.
 */

export type ChullaAllocation = Pick<
  Registration,
  'chullaNumber' | 'chullaCode' | 'shiftId' | 'shiftNumber' | 'shiftTiming'
>;

const toAllocation = (chulla: Chulla, shift: Shift): ChullaAllocation => ({
  chullaNumber: chulla.chullaNumber,
  chullaCode: chulla.chullaCode,
  shiftId: chulla.shiftId,
  shiftNumber: chulla.shiftNumber,
  shiftTiming: { startTime: shift.startTime, endTime: shift.endTime },
});

export const required = <T>(document: T | null, name: string): T => {
  if (!document) throw new AppError('inconsistent_data', `The ${name} record is missing. Please contact the Yatra team.`);
  return document;
};

export const readAllocationState = async (transaction: Transaction) =>
  required(await transaction.get('systemState', ALLOCATION_STATE_ID), 'allocation');

const readChullaAndShift = async (transaction: Transaction, chullaNumber: number) => {
  const chulla = required(await transaction.get('chullas', toChullaId(chullaNumber)), 'Chulla');
  const shift = required(await transaction.get('shifts', chulla.shiftId), 'shift');
  return { chulla, shift };
};

const writeChulla = (transaction: Transaction, chulla: Chulla, registrationId: string | null) =>
  transaction.update('chullas', toChullaId(chulla.chullaNumber), {
    status: registrationId ? 'registered' : 'available',
    registrationId,
    updatedAt: database.now(),
  });

const writeShiftCount = (transaction: Transaction, shiftId: string, shift: Shift, registeredCount: number) =>
  transaction.update('shifts', shiftId, {
    registeredCount,
    status: registeredCount >= shift.capacity ? 'full' : 'available',
  });

/** Moves Chulla numbers in or out of the free lists of their shifts. */
function writeFreeNumbers(transaction: Transaction, state: AllocationState, change: { take?: Chulla; release?: Chulla }) {
  const free = { ...state.freeChullaNumbers };
  const { take, release } = change;
  if (take) free[take.shiftNumber] = free[take.shiftNumber].filter((number) => number !== take.chullaNumber);
  if (release) free[release.shiftNumber] = [...free[release.shiftNumber], release.chullaNumber].sort((a, b) => a - b);
  transaction.update('systemState', ALLOCATION_STATE_ID, { freeChullaNumbers: free, updatedAt: database.now() });
}

function assertAssignable(chulla: Chulla, shift: Shift) {
  if (chulla.status !== 'available')
    throw new AppError('chulla_unavailable', `Chulla ${chulla.chullaCode} is already registered. Please choose another.`);
  if (shift.registeredCount >= shift.capacity)
    throw new AppError('chulla_unavailable', 'That slot is already full.');
}

function assertOwnedBy(chulla: Chulla, registration: Registration) {
  if (chulla.registrationId !== registration.id)
    throw new AppError('inconsistent_data', `Chulla ${chulla.chullaCode} is not linked to this registration.`);
}

const SLOT_FILLED =
  'Sorry for the inconvenience. The slot you selected has already been filled. Kindly choose another slot.';

/**
 * Allots the lowest free Chulla in the slot the devotee chose. Enforces the
 * open/closed switch and the number of places the admin opened for that slot.
 */
export async function allocateChulla(
  transaction: Transaction,
  registrationId: string,
  shiftNumber: number,
): Promise<ChullaAllocation> {
  const config = required(await transaction.get('appConfig', FESTIVAL_CONFIG_ID), 'festival configuration');
  const shift = required(await transaction.get('shifts', toShiftId(shiftNumber)), 'shift');
  const state = await readAllocationState(transaction);

  if (!config.registrationOpen)
    throw new AppError('registration_closed', 'Registration is currently closed by the Yatra team.');

  const next = state.freeChullaNumbers[shiftNumber]?.[0];
  if (next === undefined || shift.registeredCount >= shift.capacity)
    throw new AppError('shift_full', SLOT_FILLED, { shiftNumber: SLOT_FILLED });

  const chulla = required(await transaction.get('chullas', toChullaId(next)), 'Chulla');
  assertAssignable(chulla, shift);

  writeChulla(transaction, chulla, registrationId);
  writeShiftCount(transaction, chulla.shiftId, shift, shift.registeredCount + 1);
  writeFreeNumbers(transaction, state, { take: chulla });
  return toAllocation(chulla, shift);
}

/** Frees the Chulla held by `registration`. */
export async function releaseChulla(transaction: Transaction, registration: Registration): Promise<void> {
  const state = await readAllocationState(transaction);
  const { chulla, shift } = await readChullaAndShift(transaction, registration.chullaNumber);
  assertOwnedBy(chulla, registration);

  writeChulla(transaction, chulla, null);
  writeShiftCount(transaction, chulla.shiftId, shift, shift.registeredCount - 1);
  writeFreeNumbers(transaction, state, { release: chulla });
}

/** Moves `registration` to a specific free Chulla and frees the old one. */
export async function moveToChulla(
  transaction: Transaction,
  registration: Registration,
  chullaNumber: number,
): Promise<ChullaAllocation> {
  const state = await readAllocationState(transaction);
  const from = await readChullaAndShift(transaction, registration.chullaNumber);
  const to = await readChullaAndShift(transaction, chullaNumber);
  assertOwnedBy(from.chulla, registration);

  const changesShift = from.chulla.shiftId !== to.chulla.shiftId;
  // Within one shift the head count does not change, so capacity cannot be exceeded.
  assertAssignable(to.chulla, changesShift ? to.shift : { ...to.shift, registeredCount: to.shift.registeredCount - 1 });

  writeChulla(transaction, from.chulla, null);
  writeChulla(transaction, to.chulla, registration.id);
  if (changesShift) {
    writeShiftCount(transaction, from.chulla.shiftId, from.shift, from.shift.registeredCount - 1);
    writeShiftCount(transaction, to.chulla.shiftId, to.shift, to.shift.registeredCount + 1);
  }
  writeFreeNumbers(transaction, state, { take: to.chulla, release: from.chulla });
  return toAllocation(to.chulla, to.shift);
}
