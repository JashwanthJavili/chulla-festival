/*
 * Runs the real server function and security rules against a local Firestore.
 * Started by `npm run test:database`, which never touches the live database.
 */
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app';
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth } from 'firebase/auth';
import { collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, getFirestore, setDoc, updateDoc } from 'firebase/firestore';
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { DATABASE_ID, EVENT, SERVER_FUNCTION, SERVER_REGION, YATRA } from '@/constants/databasePath';
import type { RegistrationRecord } from '@/types/registration.types';
import type { Slot } from '@/types/slot.types';

const PROJECT = process.env.GCLOUD_PROJECT!;
const DOCUMENTS = `http://127.0.0.1:8080/v1/projects/${PROJECT}/databases/${DATABASE_ID}/documents`;
const FESTIVAL = `${DOCUMENTS}/${encodeURIComponent(YATRA)}/${encodeURIComponent(EVENT)}`;
const apps: FirebaseApp[] = [];
const serial = (() => { let n = 0; return () => `${Date.now()}x${++n}`; })();

/** A separate browser. */
function open(port = 5001) {
  const app = initializeApp({ projectId: PROJECT, apiKey: 'local' }, serial());
  apps.push(app);
  const firestore = getFirestore(app, DATABASE_ID);
  connectFirestoreEmulator(firestore, '127.0.0.1', 8080);
  const functions = getFunctions(app, SERVER_REGION);
  connectFunctionsEmulator(functions, '127.0.0.1', port);
  const auth = getAuth(app);
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const callable = httpsCallable(functions, SERVER_FUNCTION);
  return { firestore, auth, festival: doc(firestore, YATRA, EVENT), send: async (action: string, payload: object = {}) => (await callable({ action, payload })).data as { chullaNumber: number } };
}
type Browser = ReturnType<typeof open>;

/** Lists a person under `admins`, as is done by hand in the Firebase console. */
async function openAsAdmin() {
  const browser = open();
  const { user } = await createUserWithEmailAndPassword(browser.auth, `${serial()}@example.com`, 'secret-123');
  await fetch(`${FESTIVAL}/admins/${user.uid}`, { method: 'PATCH', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: '{"fields":{}}' });
  return browser;
}

let phone = 9_200_000_000;
const newId = () => crypto.randomUUID().replaceAll('-', '');
const booking = (slotNumber: number, changes: object = {}) => ({
  id: newId(), slotNumber, input: { devoteeName: 'Devotee', contactNumber: String(phone++), prasadamItem: 'Kheer', additionalIngredients: ['Cashews'], ...changes },
});
const code = (error: { details?: { code?: string }; code?: string }) => error.details?.code ?? error.code;
const refused = async (work: Promise<unknown>) => work.then(() => 'allowed', code);

async function everything(admin: Browser) {
  const [slots, registrations] = await Promise.all([getDocs(collection(admin.festival, 'slots')), getDocs(collection(admin.festival, 'registrations'))]);
  return { slots: slots.docs.map((d) => d.data() as Slot), registrations: registrations.docs.map((d) => d.data() as RegistrationRecord) };
}
async function expectConsistent(admin: Browser) {
  const { slots, registrations } = await everything(admin);
  expect(new Set(registrations.map((r) => r.chullaNumber)).size).toBe(registrations.length);
  expect(new Set(registrations.map((r) => r.contactNumber)).size).toBe(registrations.length);
  for (const slot of slots) expect(slot.registeredCount).toBe(registrations.filter((r) => r.slotNumber === slot.slotNumber).length);
  return registrations;
}

beforeEach(async () => {
  await fetch(`http://127.0.0.1:8080/emulator/v1/projects/${PROJECT}/databases/${DATABASE_ID}/documents`, { method: 'DELETE' });
  await open().send('setUpFestival');
});
afterAll(() => Promise.all(apps.map((app) => deleteApp(app))));

describe('60 people on 60 phones', () => {
  it('press Submit together for one slot of 30: 30 different Chullas, 30 polite refusals', async () => {
    const phones = Array.from({ length: 60 }, () => open());
    const started = Date.now();
    const results = await Promise.allSettled(phones.map((p) => p.send('register', booking(2))));
    console.log(`60 submissions answered in ${Date.now() - started} ms`);
    const given = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value.chullaNumber] : []));
    expect(given.sort((a, b) => a - b)).toEqual(Array.from({ length: 30 }, (_, i) => 31 + i));
    expect(results.flatMap((r) => (r.status === 'rejected' ? [code(r.reason)] : []))).toEqual(Array(30).fill('slot_full'));
    expect(await expectConsistent(await openAsAdmin())).toHaveLength(30);
  });

  it('300 submissions for 120 places register exactly 120', async () => {
    const phones = Array.from({ length: 20 }, () => open());
    const results = await Promise.allSettled(Array.from({ length: 300 }, (_, i) => phones[i % 20].send('register', booking((i % 4) + 1))));
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(120);
    expect(results.flatMap((r) => (r.status === 'rejected' ? [code(r.reason)] : []))).toEqual(Array(180).fill('slot_full'));
    expect(await expectConsistent(await openAsAdmin())).toHaveLength(120);
  });

  it('one mobile number sent from 20 phones, and one form sent 20 times, each register once', async () => {
    const phones = Array.from({ length: 20 }, () => open());
    const shared = await Promise.allSettled(phones.map((p, i) => p.send('register', booking((i % 4) + 1, { contactNumber: '9876543210' }))));
    expect(shared.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const same = booking(3);
    const repeated = await Promise.all(phones.map((p) => p.send('register', same)));
    expect(new Set(repeated.map((r) => r.chullaNumber)).size).toBe(1);
    expect(await expectConsistent(await openAsAdmin())).toHaveLength(2);
  });
});

describe('while an update is being published', () => {
  it('two servers answering the same rush still never give one Chulla twice', async () => {
    const phones = Array.from({ length: 40 }, (_, i) => open(5001 + (i % 2)));
    const shared = booking(1, { contactNumber: '9876500000' });
    const results = await Promise.allSettled([
      ...phones.map((p) => p.send('register', booking(1))),
      ...phones.slice(0, 6).map((p) => p.send('register', { ...shared, id: newId() })),
    ]);
    const given = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value.chullaNumber] : []));
    expect(new Set(given).size).toBe(given.length);
    expect(given).toHaveLength(30);
    expect(new Set(results.flatMap((r) => (r.status === 'rejected' ? [code(r.reason)] : [])))).not.toContain('functions/internal');
    await expectConsistent(await openAsAdmin());
  });
});

describe('who may do what', () => {
  it('a visitor sees the slots but no devotees, and cannot write anything', async () => {
    const visitor = open();
    const mine = booking(1);
    await visitor.send('register', mine);
    expect((await getDoc(visitor.festival)).data()).toMatchObject({ registrationOpen: true });
    expect((await getDocs(collection(visitor.festival, 'slots'))).size).toBe(4);
    expect((await getDoc(doc(visitor.festival, 'registrations', mine.id))).data()).toMatchObject({ chullaNumber: 1 });

    const { festival } = visitor;
    expect(await refused(getDocs(collection(festival, 'registrations')))).toBe('permission-denied');
    expect(await refused(getDocs(collection(festival, 'admins')))).toBe('permission-denied');
    expect(await refused(updateDoc(festival, { registrationOpen: false }))).toBe('permission-denied');
    expect(await refused(updateDoc(doc(festival, 'slots', 'slot_1'), { capacity: 200 }))).toBe('permission-denied');
    expect(await refused(setDoc(doc(festival, 'registrations', newId()), { devoteeName: 'X' }))).toBe('permission-denied');
    expect(await refused(deleteDoc(doc(festival, 'registrations', mine.id)))).toBe('permission-denied');
    expect(await refused(visitor.send('deleteRegistration', { id: mine.id }))).toBe('not_allowed');
  });

  it('an account from another site is treated like any visitor and cannot make itself an admin', async () => {
    const stranger = open();
    const { user } = await createUserWithEmailAndPassword(stranger.auth, `${serial()}@example.com`, 'secret-123');
    expect((await getDoc(doc(stranger.festival, 'admins', user.uid))).exists()).toBe(false);
    expect(await refused(getDocs(collection(stranger.festival, 'registrations')))).toBe('permission-denied');
    expect(await refused(setDoc(doc(stranger.festival, 'admins', user.uid), {}))).toBe('permission-denied');
    expect(await refused(stranger.send('setRegistrationOpen', { open: false }))).toBe('not_allowed');
  });

  it('an admin can manage everything, through the server only', async () => {
    const admin = await openAsAdmin();
    const one = booking(1);
    await open().send('register', one);
    await admin.send('updateRegistration', { id: one.id, input: { ...one.input, devoteeName: 'Edited' } });
    await admin.send('moveRegistration', { id: one.id, chullaNumber: 64 });
    await admin.send('setAttendance', { id: one.id, attended: true });
    await admin.send('createSlot', { startTime: '10:00', endTime: '10:30', capacity: 5 });
    await admin.send('updateSlot', { slotNumber: 5, changes: { capacity: 8 } });
    const { slots, registrations } = await everything(admin);
    expect(registrations).toMatchObject([{ devoteeName: 'Edited', chullaNumber: 64, slotNumber: 3 }]);
    expect(registrations[0].attendedAt).not.toBeNull();
    expect(slots.find((s) => s.slotNumber === 5)?.chullaNumbers).toEqual([121, 122, 123, 124, 125, 126, 127, 128]);
    await admin.send('deleteSlot', { slotNumber: 5 });
    await admin.send('deleteRegistration', { id: one.id });
    await admin.send('setRegistrationOpen', { open: false });
    expect(await refused(open().send('register', booking(1)))).toBe('registration_closed');
    expect(await expectConsistent(admin)).toHaveLength(0);
    expect(await refused(updateDoc(admin.festival, { registrationOpen: true }))).toBe('permission-denied');
  });
});
