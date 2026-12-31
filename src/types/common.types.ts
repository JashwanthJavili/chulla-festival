/** `appConfig/festival_config` */
export interface FestivalConfig {
  festivalName: string;
  eventName: string;
  /** Manual switch. Registration also closes by itself when every Chulla is taken. */
  registrationOpen: boolean;
  updatedAt: Date;
}

/**
 * `systemState/allocation`
 *
 * Firestore client transactions can only read documents by ID, not run queries,
 * so the free Chullas are kept in one document. It is only ever written in the
 * same transaction as the matching `chullas` document.
 */
export interface AllocationState {
  /** Free Chulla numbers of each shift, in ascending order; the first one is allotted next. */
  freeChullaNumbers: Record<string, number[]>;
  /** Numbers left behind by a removed shift. A new shift takes these first. */
  unusedChullaNumbers: number[];
  nextChullaNumber: number;
  nextShiftNumber: number;
  updatedAt: Date;
}
