import { Timestamp, type DocumentData, type DocumentReference, type DocumentSnapshot, type Firestore, type UpdateData } from 'firebase-admin/firestore';
import type { CollectionName, Store, Transaction } from '@/domain/store';

/** Firestore Timestamps become Dates. Dates are stored as Timestamps by the SDK itself. */
const read = (document: DocumentSnapshot) =>
  Object.fromEntries(Object.entries(document.data() ?? {}).map(([key, value]) => [key, value instanceof Timestamp ? value.toDate() : value]));
const withId = (document: DocumentSnapshot) => ({ ...read(document), id: document.id }) as never;

export function createFirestoreStore(firestore: Firestore, festival: DocumentReference): Store {
  let queue: Promise<unknown> = Promise.resolve();

  const run: Store['runTransaction'] = (work) =>
    firestore.runTransaction(
      (firestoreTransaction) => {
        const at = (collection: CollectionName, id: string) => festival.collection(collection).doc(id);
        const transaction: Transaction = {
          async getFestival() {
            const document = await firestoreTransaction.get(festival);
            return document.exists ? (read(document) as never) : null;
          },
          setFestival: (data) => void firestoreTransaction.set(festival, data),
          updateFestival: (changes) => void firestoreTransaction.update(festival, { ...changes }),
          async get(collection, id) {
            const document = await firestoreTransaction.get(at(collection, id));
            return document.exists ? withId(document) : null;
          },
          list: async (collection) => (await firestoreTransaction.get(festival.collection(collection))).docs.map(withId),
          find: async (collection, field, value) =>
            (await firestoreTransaction.get(festival.collection(collection).where(field, '==', value))).docs.map(withId),
          set: (collection, id, data) => void firestoreTransaction.set(at(collection, id), data),
          update: (collection, id, changes) => void firestoreTransaction.update(at(collection, id), changes as UpdateData<DocumentData>),
          delete: (collection, id) => void firestoreTransaction.delete(at(collection, id)),
        };
        return work(transaction);
      },
      { maxAttempts: 15 },
    );

  return {
    /*
     * One at a time. Firestore transactions alone keep the data correct; taking turns here also
     * spares a crowd submitting together from colliding and retrying, so nobody is turned away.
     */
    runTransaction(work) {
      const result = queue.then(() => run(work));
      queue = result.catch(() => undefined);
      return result;
    },
  };
}
