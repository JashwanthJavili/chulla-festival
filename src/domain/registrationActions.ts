import type { Festival } from '@/types/festival.types';
import type { RegistrationInput, RegistrationRecord, Ticket } from '@/types/registration.types';
import type { Slot, SlotTiming } from '@/types/slot.types';
import { padChullaNumber, toSlotId } from '@/utils/chullaUtils';
import { normalizeRegistrationInput, validateRegistrationInput } from '@/utils/validationUtils';
import { AppError } from './errors';
import type { Saved, Store, Transaction } from './store';

/*
 * These run on the server only, each in one transaction that reads everything first and
 * then writes. Which Chullas are taken is always worked out from the registrations
 * themselves, so there is no second record that could disagree with them.
 */

export async function readFestival(transaction: Transaction): Promise<Festival> {
  const festival = await transaction.getFestival();
  // An empty document made by hand in the console does not count as set up.
  if (!festival?.nextSlotNumber) throw new AppError('not_ready', 'Registration has not been set up yet. Please contact the Yatra team.');
  return festival;
}

export const readSlotRegistrations = (transaction: Transaction, slotNumber: number) =>
  transaction.find('registrations', 'slotNumber', slotNumber);

async function readRegistration(transaction: Transaction, id: string) {
  const registration = await transaction.get('registrations', id);
  if (!registration) throw new AppError('not_found', 'This registration no longer exists.');
  return registration;
}

async function readSlot(transaction: Transaction, slotNumber: number) {
  const slot = await transaction.get('slots', toSlotId(slotNumber));
  if (!slot) throw new AppError('not_found', 'This slot no longer exists.');
  return slot;
}

function parseInput(input: RegistrationInput): RegistrationInput {
  const normalized = normalizeRegistrationInput(input);
  const errors = validateRegistrationInput(normalized);
  if (Object.keys(errors).length > 0)
    throw new AppError('validation', 'Please correct the highlighted details and try again.', errors);
  return normalized;
}

const toTicket = (registration: Saved<RegistrationRecord>, { startTime, endTime }: SlotTiming): Ticket => ({
  id: registration.id,
  devoteeName: registration.devoteeName,
  prasadamItem: registration.prasadamItem,
  chullaNumber: registration.chullaNumber,
  slotTiming: { startTime, endTime },
});

/** One registration per mobile number. */
async function assertContactNumberFree(transaction: Transaction, contactNumber: string, registrationId: string) {
  const holders = await transaction.find('registrations', 'contactNumber', contactNumber);
  if (holders.some((holder) => holder.id !== registrationId)) {
    const message = 'This mobile number is already registered.';
    throw new AppError('duplicate_contact', message, { contactNumber: message });
  }
}

const setCount = (transaction: Transaction, slot: Slot, registeredCount: number) =>
  transaction.update('slots', toSlotId(slot.slotNumber), { registeredCount });

const slotUnavailable = (message: string) => new AppError('slot_full', message, { slotNumber: message });

/** Gives the devotee the lowest free Chulla in the chosen slot. Sending the same `id` again returns the same Chulla. */
export async function register(
  store: Store,
  { id, slotNumber, input }: { id: string; slotNumber: number; input: RegistrationInput },
): Promise<Ticket> {
  const details = parseInput(input);

  return store.runTransaction(async (transaction) => {
    // Already saved, but the reply was lost on the way back: show the same Chulla again.
    const saved = await transaction.get('registrations', id);
    if (saved) return toTicket(saved, await readSlot(transaction, saved.slotNumber));

    const [festival, slot, others] = await Promise.all([
      readFestival(transaction),
      transaction.get('slots', toSlotId(slotNumber)),
      readSlotRegistrations(transaction, slotNumber),
      assertContactNumberFree(transaction, details.contactNumber, id),
    ]);
    if (!festival.registrationOpen)
      throw new AppError('registration_closed', 'Registration is currently closed by the Yatra team.');
    if (!slot)
      throw slotUnavailable('Sorry for the inconvenience. The slot you selected is no longer available. Kindly choose another slot.');

    const taken = new Set(others.map((other) => other.chullaNumber));
    const chullaNumber = slot.chullaNumbers.find((number) => !taken.has(number));
    if (chullaNumber === undefined || others.length >= slot.capacity)
      throw slotUnavailable('Sorry for the inconvenience. The slot you selected has already been filled. Kindly choose another slot.');

    const now = new Date();
    const record: RegistrationRecord = { ...details, slotNumber, chullaNumber, attendedAt: null, createdAt: now, updatedAt: now };
    transaction.set('registrations', id, record);
    setCount(transaction, slot, others.length + 1);
    return toTicket({ id, ...record }, slot);
  });
}

/** Changes the devotee's details only. The Chulla never changes here; see `moveRegistration`. */
export async function updateRegistration(store: Store, id: string, input: RegistrationInput): Promise<void> {
  const details = parseInput(input);
  await store.runTransaction(async (transaction) => {
    await readRegistration(transaction, id);
    await assertContactNumberFree(transaction, details.contactNumber, id);
    transaction.update('registrations', id, { ...details, updatedAt: new Date() });
  });
}

/** Moves a devotee to a particular free Chulla, in the same slot or another one. */
export async function moveRegistration(store: Store, id: string, chullaNumber: number): Promise<void> {
  await store.runTransaction(async (transaction) => {
    const registration = await readRegistration(transaction, id);
    if (registration.chullaNumber === chullaNumber) return;

    const slots = await transaction.list('slots');
    const from = slots.find((slot) => slot.slotNumber === registration.slotNumber);
    const to = slots.find((slot) => slot.chullaNumbers.includes(chullaNumber));
    if (!to) throw new AppError('not_found', 'This Chulla no longer exists.');

    const inTarget = await readSlotRegistrations(transaction, to.slotNumber);
    if (inTarget.some((other) => other.chullaNumber === chullaNumber))
      throw new AppError('chulla_unavailable', `Chulla ${padChullaNumber(chullaNumber)} is already registered. Please choose another.`);

    const changesSlot = to.slotNumber !== registration.slotNumber;
    if (changesSlot) {
      if (inTarget.length >= to.capacity) throw new AppError('chulla_unavailable', 'That slot is already full.');
      const inOld = await readSlotRegistrations(transaction, registration.slotNumber);
      if (from) setCount(transaction, from, inOld.length - 1);
      setCount(transaction, to, inTarget.length + 1);
    }
    transaction.update('registrations', id, { slotNumber: to.slotNumber, chullaNumber, updatedAt: new Date() });
  });
}

/** Marks whether the devotee has arrived. */
export async function setAttendance(store: Store, id: string, attended: boolean): Promise<void> {
  await store.runTransaction(async (transaction) => {
    const registration = await readRegistration(transaction, id);
    if (Boolean(registration.attendedAt) === attended) return;
    transaction.update('registrations', id, { attendedAt: attended ? new Date() : null });
  });
}

/** Deletes the registration, which frees its Chulla and mobile number. */
export async function deleteRegistration(store: Store, id: string): Promise<void> {
  await store.runTransaction(async (transaction) => {
    const registration = await readRegistration(transaction, id);
    const [slot, inSlot] = await Promise.all([
      readSlot(transaction, registration.slotNumber),
      readSlotRegistrations(transaction, registration.slotNumber),
    ]);
    transaction.delete('registrations', id);
    setCount(transaction, slot, inSlot.length - 1);
  });
}
