import { beforeEach, describe, expect, it } from 'vitest';
import { INGREDIENT_CATEGORIES } from '@/constants/ingredientCategories';
import { deleteRegistration, moveRegistration, register, setAttendance, updateRegistration } from '@/domain/registrationActions';
import { handleRequest } from '@/domain/requests';
import { createSlot, deleteSlot, setRegistrationOpen, setUpFestival, updateSlot } from '@/domain/slotActions';
import { toDashboardStatistics, toFreeChullas, toRegistrations, toRegistrationStatus, toSlotStatistics } from '@/domain/views';
import type { RegistrationInput } from '@/types/registration.types';
import { limitContactNumber } from '@/utils/validationUtils';
import { createMemoryStore } from './memoryStore';

let { store, read } = createMemoryStore();
let phone = 9_100_000_000;
let nextId = 0;
const newId = () => `test${String(++nextId).padStart(20, '0')}`;
const input = (name = 'Test Devotee'): RegistrationInput => ({
  devoteeName: name,
  contactNumber: String(phone++),
  prasadamItem: 'Kheer',
  additionalIngredients: [],
});
const book = (slotNumber: number, details = input(), id = newId()) => register(store, { id, slotNumber, input: details });

const slots = () => Object.values(read().slots);
const records = () => Object.entries(read().registrations).map(([id, record]) => ({ ...record, id }));
const record = (id: string) => read().registrations[id];
const status = () => toRegistrationStatus(read().festival!, slots());
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

async function bookMany(count: number) {
  const tickets = [];
  for (let i = 0; i < count; i++) tickets.push(await book(Math.floor(i / 30) + 1, input(`Devotee ${i + 1}`)));
  return tickets;
}

/** Whatever happened before, the stored data must make sense. */
function expectConsistent() {
  const all = records();
  const numbers = all.map((r) => r.chullaNumber);
  expect(new Set(numbers).size).toBe(numbers.length);
  expect(new Set(all.map((r) => r.contactNumber)).size).toBe(all.length);
  for (const r of all) expect(read().slots[`slot_${r.slotNumber}`].chullaNumbers).toContain(r.chullaNumber);
  for (const slot of slots()) {
    const count = all.filter((r) => r.slotNumber === slot.slotNumber).length;
    expect(slot.registeredCount).toBe(count);
    expect(count).toBeLessThanOrEqual(slot.capacity);
    expect(slot.capacity).toBeLessThanOrEqual(slot.chullaNumbers.length);
    expect(slot.chullaNumbers).toEqual(slot.chullaNumbers.toSorted((a, b) => a - b));
  }
  const { unusedChullaNumbers, nextChullaNumber } = read().festival!;
  const owned = [...slots().flatMap((slot) => slot.chullaNumbers), ...unusedChullaNumbers].sort((a, b) => a - b);
  expect(owned).toEqual(range(1, nextChullaNumber - 1));
}

beforeEach(async () => {
  ({ store, read } = createMemoryStore());
  await setUpFestival(store);
});

describe('a new festival', () => {
  it('starts with four empty slots of 30 and no devotees, and setting up again changes nothing', async () => {
    expect(toSlotStatistics(slots()).map((s) => [s.startTime, s.endTime, s.capacity, s.registered])).toEqual([
      ['08:00', '08:30', 30, 0], ['08:30', '09:00', 30, 0], ['09:00', '09:30', 30, 0], ['09:30', '10:00', 30, 0],
    ]);
    expect(records()).toEqual([]);
    await book(1);
    const before = read();
    await setUpFestival(store);
    expect(read()).toEqual(before);
    expectConsistent();
  });

  it('refuses registration before it has been set up', async () => {
    ({ store, read } = createMemoryStore());
    await expect(book(1)).rejects.toMatchObject({ code: 'not_ready' });
  });

  it('treats an empty festival document made by hand as not set up, and can still set it up', async () => {
    ({ store, read } = createMemoryStore());
    await store.runTransaction(async (transaction) => transaction.setFestival({} as never));
    await expect(book(1)).rejects.toMatchObject({ code: 'not_ready' });
    await expect(createSlot(store, { startTime: '10:00', endTime: '10:30', capacity: 5 })).rejects.toMatchObject({ code: 'not_ready' });
    await setUpFestival(store);
    expect((await book(1)).chullaNumber).toBe(1);
    expectConsistent();
  });

  it('stores each fact once: a registration holds no slot time and no second copy of its number', async () => {
    const { id } = await book(1);
    expect(Object.keys(record(id)).sort()).toEqual([
      'additionalIngredients', 'attendedAt', 'chullaNumber', 'contactNumber', 'createdAt', 'devoteeName', 'prasadamItem', 'slotNumber', 'updatedAt',
    ]);
  });
});

describe('registering', () => {
  it('fills all 120 Chullas in order, then refuses everybody', async () => {
    expect((await bookMany(120)).map((t) => t.chullaNumber)).toEqual(range(1, 120));
    for (const slot of [1, 2, 3, 4]) await expect(book(slot)).rejects.toMatchObject({ code: 'slot_full' });
    expect(status()).toMatchObject({ isOpen: false, closedReason: 'full' });
    expectConsistent();
  });

  it('gives the lowest free Chulla in the chosen slot, with its time', async () => {
    const tickets = [];
    for (const slot of [3, 1, 3, 4, 2]) tickets.push(await book(slot));
    expect(tickets.map((t) => t.chullaNumber)).toEqual([61, 1, 62, 91, 31]);
    expect(tickets[0].slotTiming).toEqual({ startTime: '09:00', endTime: '09:30' });
    expect(tickets[0]).not.toHaveProperty('contactNumber');
    expectConsistent();
  });

  it('gives a deleted Chulla to the next devotee', async () => {
    const all = await bookMany(120);
    await deleteRegistration(store, all[9].id);
    expect(status().isOpen).toBe(true);
    expect((await book(1)).chullaNumber).toBe(10);
    expectConsistent();
  });

  it('respects the open/paused switch and a slot that no longer exists', async () => {
    await setRegistrationOpen(store, false);
    expect(status()).toMatchObject({ isOpen: false, closedReason: 'closed_by_admin' });
    await expect(book(1)).rejects.toMatchObject({ code: 'registration_closed' });
    await setRegistrationOpen(store, true);
    await expect(book(9)).rejects.toMatchObject({ code: 'slot_full', fieldErrors: { slotNumber: expect.any(String) } });
    expect((await book(1)).chullaNumber).toBe(1);
  });

  it('rejects missing and malformed details without using a Chulla', async () => {
    await expect(book(1, { devoteeName: '  ', contactNumber: '12345', prasadamItem: '', additionalIngredients: [] })).rejects.toMatchObject({
      code: 'validation',
      fieldErrors: { devoteeName: expect.any(String), contactNumber: expect.any(String), prasadamItem: expect.any(String) },
    });
    expect((await book(1)).chullaNumber).toBe(1);
  });

  it('tidies mobile numbers and ingredients', async () => {
    const { id } = await book(1, { ...input(), contactNumber: '+91 98765-43210', additionalIngredients: [' Cashews ', 'cashews', ''] });
    expect(record(id)).toMatchObject({ contactNumber: '9876543210', additionalIngredients: ['Cashews'] });
  });
});

describe('many devotees submitting at the same moment', () => {
  async function rush(count: number, slotFor: (index: number) => number) {
    const results = await Promise.allSettled(Array.from({ length: count }, (_, i) => book(slotFor(i))));
    return {
      given: results.flatMap((r) => (r.status === 'fulfilled' ? [r.value.chullaNumber] : [])).sort((a, b) => a - b),
      refused: results.flatMap((r) => (r.status === 'rejected' ? [r.reason.code as string] : [])),
    };
  }

  it('60 choose one slot of 30: 30 get different Chullas, 30 are told it is full and can take another slot', async () => {
    const first = await rush(60, () => 2);
    expect(first.given).toEqual(range(31, 60));
    expect(first.refused).toEqual(Array(30).fill('slot_full'));
    expect(await rush(30, () => 3)).toEqual({ given: range(61, 90), refused: [] });
    expectConsistent();
  });

  it('60 spread over the four slots: everyone gets a place', async () => {
    const { given, refused } = await rush(60, (i) => (i % 4) + 1);
    expect(new Set(given).size).toBe(60);
    expect(refused).toEqual([]);
    expectConsistent();
  });

  it('60 want the last place: exactly one gets it', async () => {
    await bookMany(29);
    const { given, refused } = await rush(60, () => 1);
    expect(given).toEqual([30]);
    expect(refused).toHaveLength(59);
    expectConsistent();
  });

  it('300 come for 120 places: 120 are registered and the festival closes', async () => {
    const { given, refused } = await rush(300, (i) => (i % 4) + 1);
    expect(given).toEqual(range(1, 120));
    expect(refused).toHaveLength(180);
    expect(status()).toMatchObject({ isOpen: false, closedReason: 'full' });
    expectConsistent();
  });

  it('the team pauses during the rush: earlier registrations are kept, later ones refused', async () => {
    const before = rush(20, () => 1);
    await Promise.resolve();
    const pause = setRegistrationOpen(store, false);
    const after = rush(40, () => 1);
    await pause;
    expect((await before).given).toHaveLength(20);
    expect((await after).refused).toEqual(Array(40).fill('registration_closed'));
    expectConsistent();
  });

  it('the team edits, moves, deletes and enlarges during the rush without mixing anything up', async () => {
    const [a, b, c] = await bookMany(3);
    await Promise.all([
      rush(60, () => 1),
      deleteRegistration(store, a.id),
      moveRegistration(store, b.id, 100),
      setAttendance(store, c.id, true),
      updateSlot(store, 1, { capacity: 40 }),
    ]);
    expectConsistent();
  });

  it('one devotee submits again and again, or after losing the reply: one Chulla, shown each time', async () => {
    const id = newId();
    const details = input();
    const all = await Promise.all(Array.from({ length: 10 }, () => book(1, details, id)));
    expect(new Set(all.map((t) => t.chullaNumber))).toEqual(new Set([1]));
    await rush(60, () => 1);
    expect(await book(1, details, id)).toMatchObject({ id, chullaNumber: 1 });
    expect(records()).toHaveLength(30);
    expectConsistent();
  });
});

describe('one registration per mobile number', () => {
  const same = () => ({ ...input(), contactNumber: '9876543210' });

  it('refuses a repeat, however it is written and whichever slot is chosen', async () => {
    await book(1, same());
    await expect(book(3, { ...same(), contactNumber: '+91 98765 43210' })).rejects.toMatchObject({
      code: 'duplicate_contact', fieldErrors: { contactNumber: expect.any(String) },
    });
    expectConsistent();
  });

  it('accepts only one of several sent together', async () => {
    const results = await Promise.allSettled([1, 2, 3, 4].map((slot) => book(slot, same())));
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expectConsistent();
  });

  it('frees the number after deletion or an edit, and blocks editing to a taken one', async () => {
    const first = await book(1, same());
    const second = await book(1);
    await expect(updateRegistration(store, second.id, same())).rejects.toMatchObject({ code: 'duplicate_contact' });
    await updateRegistration(store, first.id, { ...same(), devoteeName: 'Same Number' });
    await updateRegistration(store, first.id, input());
    await updateRegistration(store, second.id, same());
    await deleteRegistration(store, second.id);
    await book(2, same());
    expectConsistent();
  });
});

describe('editing, moving and deleting', () => {
  it('editing changes the details only, even if other fields are sent along', async () => {
    const { id } = await book(1);
    await updateRegistration(store, id, { ...input('New Name'), chullaNumber: 99, slotNumber: 4 } as RegistrationInput);
    expect(record(id)).toMatchObject({ devoteeName: 'New Name', chullaNumber: 1, slotNumber: 1 });
    expectConsistent();
  });

  it('moves to another slot or within one, and frees the old Chulla', async () => {
    const all = await bookMany(30);
    await moveRegistration(store, all[2].id, 95);
    expect(record(all[2].id)).toMatchObject({ chullaNumber: 95, slotNumber: 4 });
    expectConsistent();
    await moveRegistration(store, all[5].id, 3);
    expect(record(all[5].id)).toMatchObject({ chullaNumber: 3, slotNumber: 1 });
    expect((await book(1)).chullaNumber).toBe(6);
    expectConsistent();
  });

  it('refuses a taken Chulla, a full slot and a number that does not exist', async () => {
    const [first, second] = await bookMany(2);
    await expect(moveRegistration(store, first.id, second.chullaNumber)).rejects.toMatchObject({ code: 'chulla_unavailable' });
    await updateSlot(store, 4, { capacity: 0 });
    await expect(moveRegistration(store, first.id, 95)).rejects.toMatchObject({ code: 'chulla_unavailable' });
    await expect(moveRegistration(store, first.id, 999)).rejects.toMatchObject({ code: 'not_found' });
    expectConsistent();
  });

  it('only one of two people moved to the same Chulla gets it, and nothing is deleted twice', async () => {
    const [a, b] = await bookMany(2);
    const moves = await Promise.allSettled([moveRegistration(store, a.id, 50), moveRegistration(store, b.id, 50)]);
    expect(moves.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected']);
    const deletions = await Promise.allSettled([deleteRegistration(store, a.id), deleteRegistration(store, a.id)]);
    expect(deletions.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected']);
    expectConsistent();
  });

  it('offers only free Chullas of slots with room when moving somebody', async () => {
    await bookMany(31);
    await updateSlot(store, 2, { capacity: 3 });
    const free = toFreeChullas(slots(), records());
    expect(free.map(({ numbers }) => numbers.length)).toEqual([0, 2, 30, 30]);
    expect(free[1].numbers).toEqual([32, 33]);
  });
});

describe('managing slots', () => {
  const late = { startTime: '10:00', endTime: '10:30', capacity: 3 };

  it('adds a slot with its own new Chullas and shows slots in order of time', async () => {
    const early = await createSlot(store, { startTime: '07:30', endTime: '08:00', capacity: 2 });
    const slot = await createSlot(store, late);
    expect(toSlotStatistics(slots()).map((s) => s.startTime)).toEqual(['07:30', '08:00', '08:30', '09:00', '09:30', '10:00']);
    const numbers = [];
    for (let i = 0; i < 3; i++) numbers.push((await book(slot)).chullaNumber);
    expect(numbers).toEqual([123, 124, 125]);
    await expect(book(slot)).rejects.toMatchObject({ code: 'slot_full' });
    expect((await book(early)).chullaNumber).toBe(121);
    expectConsistent();
  });

  it('closes a slot at the number the team set and reopens it when raised', async () => {
    await updateSlot(store, 2, { capacity: 2 });
    await book(2);
    await book(2);
    await expect(book(2)).rejects.toMatchObject({ code: 'slot_full' });
    await updateSlot(store, 2, { capacity: 3 });
    expect((await book(2)).chullaNumber).toBe(33);
    expectConsistent();
  });

  it('gets more Chullas when it grows and keeps them when it shrinks', async () => {
    await updateSlot(store, 1, { capacity: 32 });
    await updateSlot(store, 1, { capacity: 10 });
    await updateSlot(store, 1, { capacity: 32 });
    expect(read().slots.slot_1.chullaNumbers.slice(-2)).toEqual([121, 122]);
    expect(read().festival!.nextChullaNumber).toBe(123);
    expectConsistent();
  });

  it('refuses a number below the devotees registered or above the limit', async () => {
    await bookMany(5);
    for (const capacity of [4, -1, 201, 2.5, Number.NaN])
      await expect(updateSlot(store, 1, { capacity })).rejects.toMatchObject({ code: 'capacity_invalid' });
    await updateSlot(store, 1, { capacity: 5 });
    expectConsistent();
  });

  it('removes an empty slot and reuses its numbers; refuses once devotees are registered', async () => {
    await deleteSlot(store, 2);
    expect(slots()).toHaveLength(3);
    const slot = await createSlot(store, late);
    expect(slot).toBe(5);
    expect((await book(slot)).chullaNumber).toBe(31);
    await expect(deleteSlot(store, slot)).rejects.toMatchObject({ code: 'slot_invalid' });
    await expect(updateSlot(store, slot, { startTime: '10:05' })).rejects.toMatchObject({ code: 'slot_invalid' });
    await updateSlot(store, slot, { capacity: 4 });
    expectConsistent();
  });

  it('refuses bad or repeated times, and adds only one of two identical slots sent together', async () => {
    for (const bad of [{ startTime: '' }, { startTime: '25:00', endTime: '26:00' }, { endTime: '09:00' }, { endTime: '10:00' }, { startTime: '08:00', endTime: '08:30' }])
      await expect(createSlot(store, { ...late, ...bad })).rejects.toMatchObject({ code: 'slot_invalid' });
    await expect(createSlot(store, { ...late, capacity: 0 })).rejects.toMatchObject({ code: 'capacity_invalid' });
    await expect(updateSlot(store, 1, { startTime: '08:30', endTime: '09:00' })).rejects.toMatchObject({ code: 'slot_invalid' });
    const results = await Promise.allSettled([createSlot(store, late), createSlot(store, late)]);
    expect(results.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected']);
    await updateSlot(store, 1, { startTime: '07:45' });
    expectConsistent();
  });
});

describe('attendance', () => {
  it('records arrival, can be undone, and survives edits and moves', async () => {
    const [first, second] = await bookMany(2);
    await Promise.all([setAttendance(store, first.id, true), setAttendance(store, second.id, true)]);
    await setAttendance(store, second.id, false);
    await updateRegistration(store, first.id, input('Renamed'));
    await moveRegistration(store, first.id, 40);
    expect(record(first.id).attendedAt).toBeInstanceOf(Date);
    expect(record(second.id).attendedAt).toBeNull();
    const statistics = toDashboardStatistics(slots(), records());
    expect(statistics).toMatchObject({ registeredChullas: 2, availableChullas: 118, attended: 1 });
    expect(statistics.slots.map((s) => s.attended)).toEqual([0, 1, 0, 0]);
    expect(toRegistrations(records(), slots()).find((r) => r.id === first.id)?.slotTiming).toEqual({ startTime: '08:30', endTime: '09:00' });
  });
});

describe('requests reaching the server', () => {
  const visitor = async () => false;
  const admin = async () => true;

  it('lets a visitor register but nothing else', async () => {
    const id = newId();
    expect(await handleRequest(store, { action: 'register', payload: { id, slotNumber: 1, input: input() } }, visitor)).toMatchObject({ chullaNumber: 1 });
    const before = read();
    for (const [action, payload] of Object.entries({
      updateRegistration: { id, input: input() },
      moveRegistration: { id, chullaNumber: 5 },
      setAttendance: { id, attended: true },
      deleteRegistration: { id },
      setRegistrationOpen: { open: false },
      createSlot: { startTime: '10:00', endTime: '10:30', capacity: 5 },
      updateSlot: { slotNumber: 1, changes: { capacity: 200 } },
      deleteSlot: { slotNumber: 4 },
      somethingElse: {},
    }))
      await expect(handleRequest(store, { action, payload }, visitor)).rejects.toMatchObject({ code: 'not_allowed' });
    expect(read()).toEqual(before);
  });

  it('lets an admin do all of it', async () => {
    const id = newId();
    const send = (action: string, payload: object) => handleRequest(store, { action, payload }, admin);
    await send('register', { id, slotNumber: 1, input: input() });
    await send('updateRegistration', { id, input: input('Edited') });
    await send('moveRegistration', { id, chullaNumber: 35 });
    await send('setAttendance', { id, attended: true });
    await send('createSlot', { startTime: '10:00', endTime: '10:30', capacity: 5 });
    await send('updateSlot', { slotNumber: 5, changes: { capacity: 6 } });
    await send('deleteSlot', { slotNumber: 5 });
    await send('setRegistrationOpen', { open: false });
    expect(record(id)).toMatchObject({ devoteeName: 'Edited', chullaNumber: 35, attendedAt: expect.any(Date) });
    await send('deleteRegistration', { id });
    expect(records()).toEqual([]);
    expectConsistent();
  });

  it('refuses malformed requests without changing anything', async () => {
    const before = read();
    const good = { id: newId(), slotNumber: 1, input: input() };
    for (const request of [
      null, 'register', [], {}, { action: 'register' }, { action: 'toString', payload: {} },
      { action: 'register', payload: { ...good, id: '../slots/slot_1' } },
      { action: 'register', payload: { ...good, slotNumber: '1' } },
      { action: 'register', payload: { ...good, input: { ...good.input, devoteeName: { a: 1 } } } },
      { action: 'register', payload: { ...good, input: { ...good.input, devoteeName: 'x'.repeat(10_000) } } },
      { action: 'register', payload: { ...good, input: { ...good.input, additionalIngredients: 'Cashews' } } },
      { action: 'setAttendance', payload: { id: good.id, attended: 'yes' } },
      { action: 'updateSlot', payload: { slotNumber: 1, changes: { capacity: '5' } } },
    ])
      await expect(handleRequest(store, request, admin)).rejects.toMatchObject({ code: 'validation' });
    expect(read()).toEqual(before);
  });
});

describe('typing a mobile number', () => {
  const type = (keys: string) => [...keys].reduce((box, key) => limitContactNumber(box + key), '');

  it('stops at 10 digits and ignores anything else', () => {
    expect(type('98765432109999')).toBe('9876543210');
    expect(type('98a765-43 210')).toBe('9876543210');
    expect(type('91987654321')).toBe('9198765432');
  });

  it('drops a country code or leading zero, typed or pasted', () => {
    for (const text of ['+91 98765 43210', '+919876543210', '09876543210']) {
      expect(type(text)).toBe('9876543210');
      expect(limitContactNumber(text)).toBe('9876543210');
    }
    expect(limitContactNumber('919876543210')).toBe('9876543210');
  });
});

it('the ingredient list has no onion or garlic', () => {
  expect(INGREDIENT_CATEGORIES.flatMap((c) => c.items).join(' ')).not.toMatch(/onion|garlic/i);
});
