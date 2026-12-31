export type ChullaStatus = 'available' | 'registered';

/** `closed` means free, but beyond the number of places the admin opened for the shift. */
export type ChullaAvailability = ChullaStatus | 'closed';

/** `chullas/chulla_{nnn}` */
export interface Chulla {
  chullaNumber: number;
  chullaCode: string;
  shiftId: string;
  shiftNumber: number;
  status: ChullaStatus;
  registrationId: string | null;
  createdAt: Date;
  updatedAt: Date;
}
