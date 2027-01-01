import type { Festival } from '@/types/festival.types';
import type { RegistrationRecord } from '@/types/registration.types';
import type { Slot } from '@/types/slot.types';

export interface Collections {
  slots: Slot;
  registrations: RegistrationRecord;
}
export type CollectionName = keyof Collections;
export type Saved<T> = T & { id: string };

/** Same rules as a Firestore transaction: every read comes before the first write. */
export interface Transaction {
  getFestival(): Promise<Festival | null>;
  setFestival(festival: Festival): void;
  updateFestival(changes: Partial<Festival>): void;

  get<C extends CollectionName>(collection: C, id: string): Promise<Saved<Collections[C]> | null>;
  list<C extends CollectionName>(collection: C): Promise<Saved<Collections[C]>[]>;
  find<C extends CollectionName, F extends keyof Collections[C] & string>(
    collection: C,
    field: F,
    value: Collections[C][F],
  ): Promise<Saved<Collections[C]>[]>;
  set<C extends CollectionName>(collection: C, id: string, data: Collections[C]): void;
  update<C extends CollectionName>(collection: C, id: string, changes: Partial<Collections[C]>): void;
  delete(collection: CollectionName, id: string): void;
}

/** Implemented with Firestore on the server and in memory for tests. */
export interface Store {
  /** All writes are applied together, or none if `work` throws. `work` may run more than once. */
  runTransaction<T>(work: (transaction: Transaction) => Promise<T>): Promise<T>;
}
