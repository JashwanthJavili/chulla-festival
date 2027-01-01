/**
 * Where everything lives in Firestore:
 *
 *   database `govinda-yatra`
 *     Puri Yatra 2027            one collection per yatra
 *       Chulla Festival          one document per event of that yatra
 *         slots/slot_1 …
 *         registrations/{id} …
 *         admins/{uid} …
 *
 * For a new yatra, change YATRA; earlier years stay untouched.
 */
export const DATABASE_ID = 'govinda-yatra';
export const YATRA = 'Puri Yatra 2027';
export const EVENT = 'Chulla Festival';

export const SERVER_REGION = 'asia-south1';
export const SERVER_FUNCTION = 'chullaFestival';
