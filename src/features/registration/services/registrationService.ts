import { allocateChulla, moveToChulla, releaseChulla } from '@/services/allocationService';
import { database } from '@/services/database';
import type { Transaction } from '@/services/database/database.types';
import { AppError } from '@/services/errors';
import { configRepository } from '@/services/repositories/configRepository';
import { registrationRepository } from '@/services/repositories/registrationRepository';
import { getShiftAvailability } from '@/services/shiftService';
import type { Registration, RegistrationInput, RegistrationStatus } from '@/types/registration.types';
import { normalizeRegistrationInput, validateRegistrationInput } from '@/utils/validationUtils';

function parseInput(input: RegistrationInput): RegistrationInput {
  const normalized = normalizeRegistrationInput(input);
  const errors = validateRegistrationInput(normalized);
  if (Object.keys(errors).length > 0)
    throw new AppError('validation', 'Please correct the highlighted details and try again.', errors);
  return normalized;
}

async function readRegistration(transaction: Transaction, id: string): Promise<Registration> {
  const registration = await transaction.get('registrations', id);
  if (!registration) throw new AppError('not_found', 'This registration no longer exists.');
  return registration;
}

/** Rejects a mobile number that already belongs to another registration. */
async function assertContactNumberFree(transaction: Transaction, contactNumber: string, registrationId: string) {
  const claim = await transaction.get('contactNumbers', contactNumber);
  if (claim && claim.registrationId !== registrationId) {
    const message = 'This mobile number is already registered.';
    throw new AppError('duplicate_contact', message, { contactNumber: message });
  }
}

export const getRegistrations = () => registrationRepository.getAll();
export const getRegistrationById = (id: string) => registrationRepository.getById(id);

/** Safe for the public page: contains no devotee details. */
export async function getRegistrationStatus(): Promise<RegistrationStatus> {
  const [config, shifts] = await Promise.all([configRepository.getFestivalConfig(), getShiftAvailability()]);
  if (!config) throw new AppError('inconsistent_data', 'The festival configuration is missing.');

  const totalChullas = shifts.reduce((sum, shift) => sum + shift.capacity, 0);
  const availableChullas = shifts.reduce((sum, shift) => sum + shift.available, 0);
  const closedReason = !config.registrationOpen ? 'closed_by_admin' : availableChullas === 0 ? 'full' : null;
  return { isOpen: closedReason === null, closedReason, totalChullas, availableChullas, shifts };
}

/** One per opened form. Sending the same ID again can never book a second Chulla. */
export const newRegistrationId = () => database.createId('registrations');

export async function createRegistration(input: RegistrationInput, shiftNumber: number, id = newRegistrationId()): Promise<Registration> {
  const details = parseInput(input);

  return database.runTransaction(async (transaction) => {
    // Already saved, but the reply was lost on the way back: show the same Chulla again.
    const saved = await transaction.get('registrations', id);
    if (saved) return saved;
    await assertContactNumberFree(transaction, details.contactNumber, id);
    const allocation = await allocateChulla(transaction, id, shiftNumber);
    const now = database.now();
    const registration: Registration = { id, ...details, ...allocation, status: 'active', attendedAt: null, createdAt: now, updatedAt: now };
    transaction.set('registrations', id, registration);
    transaction.set('contactNumbers', details.contactNumber, { registrationId: id });
    return registration;
  });
}

/** Updates the devotee's details only. The Chulla never changes here; see `reassignRegistration`. */
export async function updateRegistration(id: string, input: RegistrationInput): Promise<Registration> {
  const details = parseInput(input);
  return database.runTransaction(async (transaction) => {
    const current = await readRegistration(transaction, id);
    await assertContactNumberFree(transaction, details.contactNumber, id);
    const changes = { ...details, updatedAt: database.now() };
    if (details.contactNumber !== current.contactNumber) {
      transaction.delete('contactNumbers', current.contactNumber);
      transaction.set('contactNumbers', details.contactNumber, { registrationId: id });
    }
    transaction.update('registrations', id, changes);
    return { ...current, ...changes };
  });
}

export async function reassignRegistration(id: string, chullaNumber: number): Promise<Registration> {
  return database.runTransaction(async (transaction) => {
    const current = await readRegistration(transaction, id);
    if (current.chullaNumber === chullaNumber) return current;
    const changes = { ...(await moveToChulla(transaction, current, chullaNumber)), updatedAt: database.now() };
    transaction.update('registrations', id, changes);
    return { ...current, ...changes };
  });
}

/** Marks whether the devotee has arrived. */
export async function setAttendance(id: string, attended: boolean): Promise<void> {
  await database.runTransaction(async (transaction) => {
    const current = await readRegistration(transaction, id);
    if (Boolean(current.attendedAt) === attended) return;
    transaction.update('registrations', id, { attendedAt: attended ? database.now() : null });
  });
}

/** Deletes the registration and frees its Chulla and mobile number. */
export async function deleteRegistration(id: string): Promise<void> {
  await database.runTransaction(async (transaction) => {
    const current = await readRegistration(transaction, id);
    await releaseChulla(transaction, current);
    transaction.delete('registrations', id);
    transaction.delete('contactNumbers', current.contactNumber);
  });
}
