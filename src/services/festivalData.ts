import { AppError } from '@/domain/errors';
import type { Collections, Saved } from '@/domain/store';
import { toDashboardStatistics, toFreeChullas, toRegistrations, toRegistrationStatus, toSlotStatistics } from '@/domain/views';
import type { Festival } from '@/types/festival.types';
import type { Ticket } from '@/types/registration.types';

/*
 * Live data for the pages. Each piece is fetched once, kept up to date by Firestore and
 * shared by every page that needs it. Firestore is loaded separately, so the page appears first.
 */

const firestore = () => import('./firebase/firestore');
type Firestore = Awaited<ReturnType<typeof firestore>>;

interface Source {
  value?: { current: unknown };
  failure?: unknown;
  waiting: Set<() => void>;
  stop: () => void;
}

const ANSWER_WITHIN_MS = 20_000;
const KEEP_UNUSED_MS = 30_000;
const sources = new Map<string, Source>();
const listeners = new Set<() => void>();
let unusedTimer: ReturnType<typeof setTimeout> | undefined;

/** Calls `listener` after any data changes. */
export function subscribe(listener: () => void) {
  clearTimeout(unusedTimer);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) unusedTimer = setTimeout(stopAll, KEEP_UNUSED_MS);
  };
}

/** Forgets everything loaded, such as devotees' details when an admin signs out. */
export function stopAll() {
  for (const source of sources.values()) source.stop();
  sources.clear();
}

type Watch<T> = (firestore: Firestore, next: (value: T) => void, fail: (error: unknown) => void) => () => void;

function open<T>(key: string, watch: Watch<T>): Source {
  let stopped = false;
  let unsubscribe: (() => void) | undefined;
  const source: Source = {
    waiting: new Set(),
    stop() {
      stopped = true;
      unsubscribe?.();
    },
  };
  const settle = () => {
    source.waiting.forEach((wake) => wake());
    source.waiting.clear();
  };
  const fail = (error: unknown) => {
    if (stopped) return;
    source.stop();
    // The next read starts again from the beginning.
    if (sources.get(key) === source) sources.delete(key);
    source.failure = error;
    settle();
    if (source.value) listeners.forEach((listener) => listener());
  };
  firestore().then((module) => {
    if (stopped) return;
    unsubscribe = watch(module, (current) => {
      if (stopped) return;
      source.value = { current };
      settle();
      listeners.forEach((listener) => listener());
    }, fail);
  }).catch(fail);
  sources.set(key, source);
  return source;
}

async function live<T>(key: string, watch: Watch<T>): Promise<T> {
  const source = sources.get(key) ?? open(key, watch);
  if (!source.value && !source.failure)
    await new Promise<void>((resolve) => {
      source.waiting.add(resolve);
      setTimeout(resolve, ANSWER_WITHIN_MS);
    });
  if (source.failure) throw source.failure;
  if (!source.value) throw new Error('The database did not answer in time.');
  return source.value.current as T;
}

async function readFestival(): Promise<Festival> {
  const festival = await live<Festival | null>('festival', (module, next, fail) => module.watchFestival(next, fail));
  if (!festival?.nextSlotNumber) throw new AppError('not_ready', 'Registration has not been set up yet. Please contact the Yatra team.');
  return festival;
}
const readSlots = () => live<Saved<Collections['slots']>[]>('slots', (module, next, fail) => module.watchCollection('slots', next, fail));
/** Admins only; the database refuses anybody else. */
const readRegistrations = () =>
  live<Saved<Collections['registrations']>[]>('registrations', (module, next, fail) => module.watchCollection('registrations', next, fail));

/** For the public page. Contains no devotee details. */
export async function getRegistrationStatus() {
  const [festival, slots] = await Promise.all([readFestival(), readSlots()]);
  return toRegistrationStatus(festival, slots);
}

/** The devotee's own registration, or null if the team has deleted it. */
export async function getTicket(id: string): Promise<Ticket | null> {
  const [record, slots] = await Promise.all([
    live<Saved<Collections['registrations']> | null>(`registration ${id}`, (module, next, fail) => module.watchRegistration(id, next, fail)),
    readSlots(),
  ]);
  const registration = record && toRegistrations([record], slots)[0];
  if (record && !registration) throw new Error('The slot of this registration has not arrived yet.');
  return registration ?? null;
}

export async function getHome() {
  const [festival, slots, registrations] = await Promise.all([readFestival(), readSlots(), readRegistrations()]);
  return {
    registrationOpen: festival.registrationOpen,
    status: toRegistrationStatus(festival, slots),
    statistics: toDashboardStatistics(slots, registrations),
  };
}

export async function getRegistrationList() {
  const [slots, registrations] = await Promise.all([readSlots(), readRegistrations()]);
  return { slots: toSlotStatistics(slots), registrations: toRegistrations(registrations, slots) };
}

export async function getFreeChullas() {
  const [slots, registrations] = await Promise.all([readSlots(), readRegistrations()]);
  return toFreeChullas(slots, registrations);
}
