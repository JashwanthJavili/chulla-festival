import { CHULLAS_PER_SLOT, MAX_SLOT_CAPACITY, STARTING_SLOTS } from '@/constants/slotConfig';
import type { Festival } from '@/types/festival.types';
import type { Slot, SlotInput, SlotTiming } from '@/types/slot.types';
import { toSlotId } from '@/utils/chullaUtils';
import { AppError } from './errors';
import { readFestival, readSlotRegistrations } from './registrationActions';
import type { Store, Transaction } from './store';

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

function assertValidSlot({ startTime, endTime, capacity }: SlotInput, minimumCapacity: number) {
  if (!TIME.test(startTime) || !TIME.test(endTime))
    throw new AppError('slot_invalid', 'Please choose a start time and an end time.');
  if (endTime <= startTime) throw new AppError('slot_invalid', 'The end time must be after the start time.');
  if (!Number.isInteger(capacity) || capacity < 0 || capacity > MAX_SLOT_CAPACITY)
    throw new AppError('capacity_invalid', `Enter a whole number of Chullas, up to ${MAX_SLOT_CAPACITY}.`);
  if (capacity < minimumCapacity)
    throw new AppError(
      'capacity_invalid',
      minimumCapacity === 1
        ? 'Enter at least 1 Chulla.'
        : `${minimumCapacity} devotees are already registered, so the number cannot be lower than that.`,
    );
}

async function assertTimeIsFree(transaction: Transaction, { startTime, endTime }: SlotTiming, exceptSlot?: number) {
  const slots = await transaction.list('slots');
  if (slots.some((other) => other.slotNumber !== exceptSlot && other.startTime === startTime && other.endTime === endTime))
    throw new AppError('slot_invalid', 'There is already a slot at this time.');
}

/** Picks `count` Chulla numbers nobody uses, and what the festival document must remember afterwards. */
function takeNumbers(festival: Festival, count: number) {
  const reused = festival.unusedChullaNumbers.slice(0, count);
  const fresh = Array.from({ length: count - reused.length }, (_, index) => festival.nextChullaNumber + index);
  return {
    numbers: [...reused, ...fresh],
    changes: {
      unusedChullaNumbers: festival.unusedChullaNumbers.slice(reused.length),
      nextChullaNumber: festival.nextChullaNumber + fresh.length,
      updatedAt: new Date(),
    },
  };
}

/** Creates the festival with its starting slots. Does nothing if it already exists. */
export async function setUpFestival(store: Store): Promise<void> {
  await store.runTransaction(async (transaction) => {
    // A document made by hand in the console, without these fields, does not count as set up.
    if ((await transaction.getFestival())?.nextSlotNumber) return;
    STARTING_SLOTS.forEach(({ startTime, endTime }, index) => {
      const slotNumber = index + 1;
      const first = index * CHULLAS_PER_SLOT + 1;
      transaction.set('slots', toSlotId(slotNumber), {
        slotNumber,
        startTime,
        endTime,
        capacity: CHULLAS_PER_SLOT,
        chullaNumbers: Array.from({ length: CHULLAS_PER_SLOT }, (_, offset) => first + offset),
        registeredCount: 0,
      });
    });
    transaction.setFestival({
      registrationOpen: true,
      nextSlotNumber: STARTING_SLOTS.length + 1,
      nextChullaNumber: STARTING_SLOTS.length * CHULLAS_PER_SLOT + 1,
      unusedChullaNumbers: [],
      updatedAt: new Date(),
    });
  });
}

export async function setRegistrationOpen(store: Store, registrationOpen: boolean): Promise<void> {
  await store.runTransaction(async (transaction) => {
    await readFestival(transaction);
    transaction.updateFestival({ registrationOpen, updatedAt: new Date() });
  });
}

/** Returns the number of the new slot. */
export async function createSlot(store: Store, { startTime, endTime, capacity }: SlotInput): Promise<number> {
  assertValidSlot({ startTime, endTime, capacity }, 1);
  return store.runTransaction(async (transaction) => {
    const festival = await readFestival(transaction);
    await assertTimeIsFree(transaction, { startTime, endTime });
    const slotNumber = festival.nextSlotNumber;
    const { numbers, changes } = takeNumbers(festival, capacity);
    const slot: Slot = { slotNumber, startTime, endTime, capacity, chullaNumbers: numbers, registeredCount: 0 };
    transaction.set('slots', toSlotId(slotNumber), slot);
    transaction.updateFestival({ ...changes, nextSlotNumber: slotNumber + 1 });
    return slotNumber;
  });
}

/**
 * The capacity can never drop below the devotees already registered, and the time is fixed
 * once somebody has registered. A slot keeps its Chullas when it shrinks and gets more when it grows.
 */
export async function updateSlot(store: Store, slotNumber: number, changes: Partial<SlotInput>): Promise<void> {
  await store.runTransaction(async (transaction) => {
    const slot = await transaction.get('slots', toSlotId(slotNumber));
    if (!slot) throw new AppError('not_found', 'This slot no longer exists.');
    const startTime = changes.startTime ?? slot.startTime;
    const endTime = changes.endTime ?? slot.endTime;
    const capacity = changes.capacity ?? slot.capacity;
    const [festival, registrations] = await Promise.all([readFestival(transaction), readSlotRegistrations(transaction, slotNumber)]);
    assertValidSlot({ startTime, endTime, capacity }, registrations.length);

    if (startTime !== slot.startTime || endTime !== slot.endTime) {
      if (registrations.length > 0)
        throw new AppError('slot_invalid', 'Devotees are already registered for this time, so it cannot be changed.');
      await assertTimeIsFree(transaction, { startTime, endTime }, slotNumber);
    }

    let { chullaNumbers } = slot;
    if (capacity > chullaNumbers.length) {
      const taken = takeNumbers(festival, capacity - chullaNumbers.length);
      chullaNumbers = [...chullaNumbers, ...taken.numbers].sort((a, b) => a - b);
      transaction.updateFestival(taken.changes);
    }
    transaction.update('slots', toSlotId(slotNumber), { startTime, endTime, capacity, chullaNumbers, registeredCount: registrations.length });
  });
}

/** Removes a slot nobody has registered for. Its Chulla numbers go to the next new slot. */
export async function deleteSlot(store: Store, slotNumber: number): Promise<void> {
  await store.runTransaction(async (transaction) => {
    const slot = await transaction.get('slots', toSlotId(slotNumber));
    if (!slot) throw new AppError('not_found', 'This slot no longer exists.');
    const [festival, registrations] = await Promise.all([readFestival(transaction), readSlotRegistrations(transaction, slotNumber)]);
    if (registrations.length > 0)
      throw new AppError('slot_invalid', 'Devotees are already registered for this slot, so it cannot be removed.');
    transaction.delete('slots', toSlotId(slotNumber));
    transaction.updateFestival({
      unusedChullaNumbers: [...festival.unusedChullaNumbers, ...slot.chullaNumbers].sort((a, b) => a - b),
      updatedAt: new Date(),
    });
  });
}
