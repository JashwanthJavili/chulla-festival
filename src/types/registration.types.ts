import type { SlotStatistics, SlotTiming } from './slot.types';

/** `registrations/{id}`. The slot's time is not repeated here; it is read from the slot. */
export interface RegistrationRecord {
  devoteeName: string;
  /** Ten digits. No two registrations share one. */
  contactNumber: string;
  prasadamItem: string;
  additionalIngredients: string[];
  slotNumber: number;
  chullaNumber: number;
  /** When a volunteer marked the devotee as arrived. */
  attendedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Registration extends RegistrationRecord {
  id: string;
  slotTiming: SlotTiming;
}

/** What the devotee sees after registering. Never includes the mobile number. */
export type Ticket = Pick<Registration, 'id' | 'devoteeName' | 'prasadamItem' | 'chullaNumber' | 'slotTiming'>;

/** The only fields a person can type. Slot and Chulla are never accepted as part of these. */
export type RegistrationInput = Pick<
  Registration,
  'devoteeName' | 'contactNumber' | 'prasadamItem' | 'additionalIngredients'
>;

export type RegistrationErrors = Partial<Record<keyof RegistrationInput | 'slotNumber', string>>;

/** What the public page may know: availability only, no devotee details. */
export interface RegistrationStatus {
  isOpen: boolean;
  closedReason: 'full' | 'closed_by_admin' | null;
  slots: SlotStatistics[];
}
