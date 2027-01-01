import type { Collections, CollectionName, Store, Transaction } from '@/domain/store';
import type { Festival } from '@/types/festival.types';

interface Data {
  festival: Festival | null;
  slots: Record<string, Collections['slots']>;
  registrations: Record<string, Collections['registrations']>;
}

/** Firestore's transaction rules in memory: one at a time, reads before writes, all or nothing. */
export function createMemoryStore() {
  let data: Data = { festival: null, slots: {}, registrations: {} };
  let queue: Promise<unknown> = Promise.resolve();

  const store: Store = {
    runTransaction(work) {
      const result = queue.then(async () => {
        const draft = structuredClone(data);
        let written = false;
        const reading = <T>(value: T): T => {
          if (written) throw new Error('Firestore transactions must finish reading before the first write.');
          return structuredClone(value);
        };
        const writing = (change: () => void) => {
          written = true;
          change();
        };
        const rows = (collection: CollectionName) => Object.entries(draft[collection]).map(([id, value]) => ({ ...value, id })) as never[];
        const transaction: Transaction = {
          getFestival: async () => reading(draft.festival),
          setFestival: (festival) => writing(() => (draft.festival = festival)),
          updateFestival: (changes) => writing(() => (draft.festival = { ...draft.festival!, ...changes })),
          get: async (collection, id) => reading(id in draft[collection] ? ({ ...draft[collection][id], id } as never) : null),
          list: async (collection) => reading(rows(collection)),
          find: async (collection, field, value) => reading(rows(collection).filter((row) => row[field] === value)),
          set: (collection, id, value) => writing(() => ((draft[collection] as Record<string, unknown>)[id] = value)),
          update: (collection, id, changes) =>
            writing(() => {
              if (!(id in draft[collection])) throw new Error(`Cannot update missing ${collection}/${id}.`);
              Object.assign(draft[collection][id], changes);
            }),
          delete: (collection, id) => writing(() => delete draft[collection][id]),
        };
        const value = await work(transaction);
        data = draft;
        return value;
      });
      queue = result.catch(() => undefined);
      return result;
    },
  };
  return { store, read: () => structuredClone(data) };
}
