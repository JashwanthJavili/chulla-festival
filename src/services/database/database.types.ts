import type { Chulla } from '@/types/chulla.types';
import type { AllocationState, FestivalConfig } from '@/types/common.types';
import type { ContactNumberClaim, Registration } from '@/types/registration.types';
import type { Shift } from '@/types/shift.types';

export interface Collections {
  registrations: Registration;
  contactNumbers: ContactNumberClaim;
  shifts: Shift;
  chullas: Chulla;
  appConfig: FestivalConfig;
  systemState: AllocationState;
}

export type CollectionName = keyof Collections;
export type DatabaseSnapshot = { [C in CollectionName]: Record<string, Collections[C]> };

/** Same rules as a Firestore transaction: reads by ID only, and all reads before any write. */
export interface Transaction {
  get<C extends CollectionName>(collection: C, id: string): Promise<Collections[C] | null>;
  set<C extends CollectionName>(collection: C, id: string, data: Collections[C]): void;
  update<C extends CollectionName>(collection: C, id: string, data: Partial<Collections[C]>): void;
  delete(collection: CollectionName, id: string): void;
}

/**
 * The boundary between the app and its storage. To move to Firebase, implement
 * this interface with the Firestore SDK and change the export in `./index.ts`.
 */
export interface Database {
  createId(collection: CollectionName): string;
  /** Value for audit fields. A Firestore implementation writes `serverTimestamp()` for these. */
  now(): Date;
  get<C extends CollectionName>(collection: C, id: string): Promise<Collections[C] | null>;
  list<C extends CollectionName>(collection: C): Promise<Collections[C][]>;
  /** All writes are applied together, or none if `work` throws. */
  runTransaction<T>(work: (transaction: Transaction) => Promise<T>): Promise<T>;
  /** Calls `listener` after data changes, in this tab or another. */
  subscribe(listener: () => void): () => void;
}
