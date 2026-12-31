import type { ShiftStatistics } from './shift.types';

/** `registrations/{autoId}` */
export interface Registration {
  id: string;
  devoteeName: string;
  contactNumber: string;
  prasadamItem: string;
  additionalIngredients: string[];
  chullaNumber: number;
  chullaCode: string;
  shiftId: string;
  shiftNumber: number;
  shiftTiming: { startTime: string; endTime: string };
  status: 'active';
  /** When a volunteer marked the devotee as arrived; null until then. */
  attendedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * `contactNumbers/{number}`: which registration holds a mobile number. Looked up by ID
 * inside the transaction, so one number can never be registered twice.
 */
export interface ContactNumberClaim {
  registrationId: string;
}

/** The only fields a person can type. Allocation fields are never accepted as input. */
export type RegistrationInput = Pick<
  Registration,
  'devoteeName' | 'contactNumber' | 'prasadamItem' | 'additionalIngredients'
>;

export type RegistrationErrors = Partial<Record<keyof RegistrationInput | 'shiftNumber', string>>;

/** What the public page may know: availability only, no devotee details. */
export interface RegistrationStatus {
  isOpen: boolean;
  closedReason: 'full' | 'closed_by_admin' | null;
  totalChullas: number;
  availableChullas: number;
  shifts: ShiftStatistics[];
}
