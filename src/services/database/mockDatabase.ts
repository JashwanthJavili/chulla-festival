import type { Database, DatabaseSnapshot, Transaction } from './database.types';

interface MockDatabaseOptions {
  seed: () => DatabaseSnapshot;
  /** Omit to keep data in memory only. */
  storage?: Storage;
  storageKey?: string;
  latencyMs?: number;
}

type Draft = { [collection: string]: Record<string, object> };

export interface MockDatabase extends Database {
  /** Development only: replaces every document. */
  replaceAll(snapshot: DatabaseSnapshot): Promise<void>;
  /** Development only: rewrites every document from the current ones. */
  transform(change: (snapshot: DatabaseSnapshot) => DatabaseSnapshot): Promise<void>;
}

const reviveDates = (key: string, value: unknown) =>
  (key === 'createdAt' || key === 'updatedAt' || key === 'attendedAt') && typeof value === 'string' ? new Date(value) : value;

/** Brings data saved by an earlier version of the app up to date. */
function upgrade(snapshot: DatabaseSnapshot): DatabaseSnapshot {
  const { allocation } = snapshot.systemState;
  if (allocation.freeChullaNumbers) return snapshot;
  const chullas = Object.values(snapshot.chullas);
  const shiftNumbers = Object.values(snapshot.shifts).map((shift) => shift.shiftNumber);
  const registrations = Object.values(snapshot.registrations).map((item) => ({ ...item, attendedAt: item.attendedAt ?? null }));
  return {
    ...snapshot,
    registrations: Object.fromEntries(registrations.map((item) => [item.id, item])),
    contactNumbers: Object.fromEntries(registrations.map(({ contactNumber, id }) => [contactNumber, { registrationId: id }])),
    systemState: {
      allocation: {
        freeChullaNumbers: Object.fromEntries(
          shiftNumbers.map((number) => [
            number,
            chullas
              .filter((chulla) => chulla.shiftNumber === number && chulla.status === 'available')
              .map((chulla) => chulla.chullaNumber)
              .sort((a, b) => a - b),
          ]),
        ),
        unusedChullaNumbers: [],
        nextChullaNumber: Math.max(...chullas.map((chulla) => chulla.chullaNumber)) + 1,
        nextShiftNumber: Math.max(...shiftNumbers) + 1,
        updatedAt: allocation.updatedAt,
      },
    },
  };
}

/** Development stand-in for Firestore, shared between tabs through localStorage. */
export function createMockDatabase({
  seed,
  storage,
  storageKey = 'chulla-festival-db',
  latencyMs = 0,
}: MockDatabaseOptions): MockDatabase {
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((listener) => listener());
  let memory: DatabaseSnapshot | null = null;
  let queue: Promise<unknown> = Promise.resolve();

  function save(snapshot: DatabaseSnapshot) {
    storage?.setItem(storageKey, JSON.stringify(snapshot));
    memory = snapshot;
  }

  function load(): DatabaseSnapshot {
    if (storage) {
      try {
        const stored = storage.getItem(storageKey);
        if (stored) return upgrade(JSON.parse(stored, reviveDates) as DatabaseSnapshot);
      } catch {
        // Unreadable mock data: fall through and seed again.
      }
      save(seed());
    }
    return (memory ??= seed());
  }

  const delay = () => (latencyMs ? new Promise((resolve) => setTimeout(resolve, latencyMs)) : Promise.resolve());

  /** Runs one writer at a time, across tabs where the browser supports Web Locks. */
  function exclusive<T>(work: () => Promise<T>): Promise<T> {
    const locks = storage && typeof navigator !== 'undefined' ? navigator.locks : undefined;
    const run = async (): Promise<T> => (locks ? await locks.request(storageKey, work) : await work());
    const result = queue.then(run);
    queue = result.catch(() => undefined);
    return result;
  }

  const transform = (change: (snapshot: DatabaseSnapshot) => DatabaseSnapshot) =>
    exclusive(async () => {
      save(change(structuredClone(load())));
      notify();
    });

  if (storage && typeof window !== 'undefined') {
    window.addEventListener('storage', (event) => {
      if (event.key === storageKey) notify();
    });
  }

  return {
    createId: () => crypto.randomUUID().replaceAll('-', '').slice(0, 20),
    now: () => new Date(),

    async get(collection, id) {
      await delay();
      return structuredClone(load()[collection][id] ?? null);
    },

    async list(collection) {
      await delay();
      return structuredClone(Object.values(load()[collection]));
    },

    runTransaction(work) {
      return exclusive(async () => {
        await delay();
        const draft = structuredClone(load()) as Draft;
        let hasWritten = false;

        const transaction: Transaction = {
          async get(collection, id) {
            if (hasWritten) throw new Error('Transactions must finish all reads before the first write.');
            return structuredClone(draft[collection][id] ?? null) as never;
          },
          set(collection, id, data) {
            hasWritten = true;
            draft[collection][id] = structuredClone(data);
          },
          update(collection, id, data) {
            hasWritten = true;
            const current = draft[collection][id];
            if (!current) throw new Error(`Cannot update missing document ${collection}/${id}.`);
            draft[collection][id] = { ...current, ...structuredClone(data) };
          },
          delete(collection, id) {
            hasWritten = true;
            delete draft[collection][id];
          },
        };

        const result = await work(transaction);
        if (hasWritten) {
          save(draft as unknown as DatabaseSnapshot);
          notify();
        }
        return result;
      });
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },

    replaceAll: (snapshot) => transform(() => snapshot),
    transform,
  };
}
