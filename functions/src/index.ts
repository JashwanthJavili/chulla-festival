import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { DATABASE_ID, EVENT, SERVER_REGION, YATRA } from '@/constants/databasePath';
import { AppError } from '@/domain/errors';
import { handleRequest } from '@/domain/requests';
import { createFirestoreStore } from './firestoreStore';

const firestore = getFirestore(initializeApp(), DATABASE_ID);
const festival = firestore.collection(YATRA).doc(EVENT);
const store = createFirestoreStore(firestore, festival);

const isAdmin = async (uid: string | undefined) => uid !== undefined && (await festival.collection('admins').doc(uid).get()).exists;

/**
 * The only way anything is written to the database. A single instance serves everybody,
 * so submissions that arrive together are handled in turn (see firestoreStore).
 */
export const chullaFestival = onCall(
  // Public because devotees do not sign in; `handleRequest` decides who may do what.
  { region: SERVER_REGION, invoker: 'public', maxInstances: 1, concurrency: 500, cpu: 1, memory: '512MiB', timeoutSeconds: 60 },
  async ({ data, auth }) => {
    try {
      return await handleRequest(store, data, () => isAdmin(auth?.uid));
    } catch (error) {
      if (error instanceof AppError)
        throw new HttpsError('failed-precondition', error.message, { code: error.code, fieldErrors: error.fieldErrors });
      logger.error('Request failed', error);
      throw new HttpsError('internal', 'The request could not be completed.');
    }
  },
);
