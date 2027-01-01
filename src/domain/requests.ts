import type { RegistrationInput, Ticket } from '@/types/registration.types';
import type { SlotInput } from '@/types/slot.types';
import { AppError } from './errors';
import { deleteRegistration, moveRegistration, register, setAttendance, updateRegistration } from './registrationActions';
import { createSlot, deleteSlot, setRegistrationOpen, setUpFestival, updateSlot } from './slotActions';
import type { Store } from './store';

/** Everything the site can ask the server to do. */
export interface Requests {
  register: { payload: { id: string; slotNumber: number; input: RegistrationInput }; result: Ticket };
  setUpFestival: { payload: Record<string, never>; result: null };
  updateRegistration: { payload: { id: string; input: RegistrationInput }; result: null };
  moveRegistration: { payload: { id: string; chullaNumber: number }; result: null };
  setAttendance: { payload: { id: string; attended: boolean }; result: null };
  deleteRegistration: { payload: { id: string }; result: null };
  setRegistrationOpen: { payload: { open: boolean }; result: null };
  createSlot: { payload: SlotInput; result: null };
  updateSlot: { payload: { slotNumber: number; changes: Partial<SlotInput> }; result: null };
  deleteSlot: { payload: { slotNumber: number }; result: null };
}
export type Action = keyof Requests;

/** Open to everyone. All other actions need an admin. Setting up does nothing once the festival exists. */
const PUBLIC_ACTIONS: readonly string[] = ['register', 'setUpFestival'] satisfies Action[];

/* Anybody can send anything to the server, so the shape of every value is checked here. */

const invalid = () => new AppError('validation', 'Some details are missing or not valid. Please check them and try again.');

function object(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw invalid();
  return value as Record<string, unknown>;
}
function text(value: unknown, maximum = 500): string {
  if (typeof value !== 'string' || value.length > maximum) throw invalid();
  return value;
}
function number(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value)) throw invalid();
  return value;
}
function flag(value: unknown): boolean {
  if (typeof value !== 'boolean') throw invalid();
  return value;
}
function id(value: unknown): string {
  if (typeof value !== 'string' || !/^[A-Za-z0-9]{20,64}$/.test(value)) throw invalid();
  return value;
}
function registrationInput(value: unknown): RegistrationInput {
  const { devoteeName, contactNumber, prasadamItem, additionalIngredients } = object(value);
  if (!Array.isArray(additionalIngredients) || additionalIngredients.length > 100) throw invalid();
  return {
    devoteeName: text(devoteeName),
    contactNumber: text(contactNumber),
    prasadamItem: text(prasadamItem),
    additionalIngredients: additionalIngredients.map((item) => text(item)),
  };
}

/** Runs one request. `isAdmin` must be decided by the server, never by what the browser sent. */
export async function handleRequest(store: Store, request: unknown, isAdmin: () => Promise<boolean>): Promise<Ticket | null> {
  const { action, payload } = object(request);
  const data = object(payload ?? {});
  if (!PUBLIC_ACTIONS.includes(String(action)) && !(await isAdmin()))
    throw new AppError('not_allowed', 'Please sign in with an admin account.');

  switch (action as Action) {
    case 'register':
      return register(store, { id: id(data.id), slotNumber: number(data.slotNumber), input: registrationInput(data.input) });
    case 'setUpFestival':
      await setUpFestival(store);
      return null;
    case 'updateRegistration':
      await updateRegistration(store, id(data.id), registrationInput(data.input));
      return null;
    case 'moveRegistration':
      await moveRegistration(store, id(data.id), number(data.chullaNumber));
      return null;
    case 'setAttendance':
      await setAttendance(store, id(data.id), flag(data.attended));
      return null;
    case 'deleteRegistration':
      await deleteRegistration(store, id(data.id));
      return null;
    case 'setRegistrationOpen':
      await setRegistrationOpen(store, flag(data.open));
      return null;
    case 'createSlot':
      await createSlot(store, { startTime: text(data.startTime), endTime: text(data.endTime), capacity: number(data.capacity) });
      return null;
    case 'updateSlot': {
      const { startTime, endTime, capacity } = object(data.changes);
      await updateSlot(store, number(data.slotNumber), {
        ...(startTime !== undefined && { startTime: text(startTime) }),
        ...(endTime !== undefined && { endTime: text(endTime) }),
        ...(capacity !== undefined && { capacity: number(capacity) }),
      });
      return null;
    }
    case 'deleteSlot':
      await deleteSlot(store, number(data.slotNumber));
      return null;
    default:
      throw invalid();
  }
}
