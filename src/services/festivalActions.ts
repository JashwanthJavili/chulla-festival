import type { Action, Requests } from '@/domain/requests';
import type { RegistrationInput } from '@/types/registration.types';
import type { SlotInput } from '@/types/slot.types';

/* Every change is made by the server function, which checks it again before saving. */

/** Fetches the code for sending requests ahead of time, so pressing Submit needs only the request itself. */
export const prepareRequests = () => void import('./firebase/server').catch(() => undefined);

async function request<A extends Action>(action: A, payload: Requests[A]['payload']) {
  const server = await import('./firebase/server');
  return server.request(action, payload);
}

/** One per opened form. Sending the same ID again can never book a second Chulla. */
export const newRegistrationId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('');

export const registerDevotee = (id: string, slotNumber: number, input: RegistrationInput) => request('register', { id, slotNumber, input });

export const updateRegistration = (id: string, input: RegistrationInput) => request('updateRegistration', { id, input });
export const moveRegistration = (id: string, chullaNumber: number) => request('moveRegistration', { id, chullaNumber });
export const setAttendance = (id: string, attended: boolean) => request('setAttendance', { id, attended });
export const deleteRegistration = (id: string) => request('deleteRegistration', { id });

export const setRegistrationOpen = (open: boolean) => request('setRegistrationOpen', { open });
export const createSlot = (input: SlotInput) => request('createSlot', input);
export const updateSlot = (slotNumber: number, changes: Partial<SlotInput>) => request('updateSlot', { slotNumber, changes });
export const deleteSlot = (slotNumber: number) => request('deleteSlot', { slotNumber });
