import type { RegistrationErrors } from '@/types/registration.types';

export type AppErrorCode =
  | 'validation'
  | 'duplicate_contact'
  | 'shift_full'
  | 'capacity_invalid'
  | 'slot_invalid'
  | 'registration_closed'
  | 'chulla_unavailable'
  | 'not_found'
  | 'inconsistent_data'
  | 'invalid_credentials';

/** An expected failure whose message is safe to show to the user. */
export class AppError extends Error {
  constructor(
    readonly code: AppErrorCode,
    message: string,
    readonly fieldErrors: RegistrationErrors = {},
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const getErrorMessage = (error: unknown) =>
  error instanceof AppError ? error.message : 'Something went wrong. Please check your connection and try again.';
