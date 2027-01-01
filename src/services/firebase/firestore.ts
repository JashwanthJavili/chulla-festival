import { collection, connectFirestoreEmulator, doc, getDoc, getFirestore, onSnapshot, Timestamp, type DocumentSnapshot } from 'firebase/firestore';
import { DATABASE_ID, EVENT, YATRA } from '@/constants/databasePath';
import type { Collections, Saved } from '@/domain/store';
import type { Festival } from '@/types/festival.types';
import { firebaseApp, usesEmulators } from './app';

const firestore = getFirestore(firebaseApp, DATABASE_ID);
if (usesEmulators) connectFirestoreEmulator(firestore, '127.0.0.1', 8080);
const festival = doc(firestore, YATRA, EVENT);

const read = (document: DocumentSnapshot) =>
  Object.fromEntries(Object.entries(document.data() ?? {}).map(([key, value]) => [key, value instanceof Timestamp ? value.toDate() : value]));
const withId = (document: DocumentSnapshot) => ({ ...read(document), id: document.id });

type Next<T> = (value: T) => void;
type Fail = (error: unknown) => void;
const options = { includeMetadataChanges: true };

/*
 * Each `watch` calls `next` with the server's current data and again after every change.
 * Until the server has answered, Firestore may offer an empty result from its own cache
 * (when offline, for example). That is not an answer, so it is ignored.
 */

export function watchFestival(next: Next<Festival | null>, fail: Fail) {
  let answered = false;
  return onSnapshot(festival, options, (document) => {
    if (!answered && document.metadata.fromCache) return;
    answered = true;
    next(document.exists() ? (read(document) as unknown as Festival) : null);
  }, fail);
}

export function watchCollection<C extends keyof Collections>(name: C, next: Next<Saved<Collections[C]>[]>, fail: Fail) {
  let answered = false;
  return onSnapshot(collection(festival, name), options, (documents) => {
    if (!answered && documents.metadata.fromCache) return;
    if (answered && documents.docChanges().length === 0) return;
    answered = true;
    next(documents.docs.map(withId) as never);
  }, fail);
}

export function watchRegistration(id: string, next: Next<Saved<Collections['registrations']> | null>, fail: Fail) {
  let answered = false;
  return onSnapshot(doc(festival, 'registrations', id), options, (document) => {
    if (!answered && document.metadata.fromCache) return;
    answered = true;
    next(document.exists() ? (withId(document) as never) : null);
  }, fail);
}

export const isFestivalAdmin = async (uid: string) => (await getDoc(doc(festival, 'admins', uid))).exists();
