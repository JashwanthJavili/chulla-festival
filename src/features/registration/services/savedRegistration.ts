import type { Registration } from '@/types/registration.types';

/** What the success page shows. The mobile number is left out on purpose. */
export type SavedRegistration = Pick<Registration, 'id' | 'devoteeName' | 'prasadamItem' | 'chullaNumber' | 'shiftTiming'>;

const KEY = 'chulla-my-registration';
// Used when the browser does not allow storage, as in some private windows.
let memory: SavedRegistration | null = null;

/** Remembers, on this device, that the devotee has registered, so the site link opens their Chulla number. */
export function saveMyRegistration({ id, devoteeName, prasadamItem, chullaNumber, shiftTiming }: Registration) {
  memory = { id, devoteeName, prasadamItem, chullaNumber, shiftTiming };
  try {
    localStorage.setItem(KEY, JSON.stringify(memory));
  } catch {
    // Kept in memory only.
  }
}

export function getMyRegistration(): SavedRegistration | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as SavedRegistration | null;
    return saved?.id && saved.shiftTiming ? saved : null;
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
