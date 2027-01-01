import type { Ticket } from '@/types/registration.types';

const KEY = 'chulla-my-registration';
// Used when the browser does not allow storage, as in some private windows.
let memory: Ticket | null = null;

/** Remembers, on this device, that the devotee has registered, so the site link opens their Chulla number. */
export function saveMyRegistration({ id, devoteeName, prasadamItem, chullaNumber, slotTiming }: Ticket) {
  memory = { id, devoteeName, prasadamItem, chullaNumber, slotTiming };
  try {
    localStorage.setItem(KEY, JSON.stringify(memory));
  } catch {
    // Kept in memory only.
  }
}

export function getMyRegistration(): Ticket | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Ticket | null;
    return saved?.id && saved.slotTiming ? saved : null;
  } catch {
    return memory;
  }
}

export function forgetMyRegistration() {
  memory = null;
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing was stored.
  }
}

/** Earlier versions of the site kept sample data in the browser. */
export function removeOldSampleData() {
  try {
    localStorage.removeItem('chulla-festival-db');
  } catch {
    // Nothing was stored.
  }
}
