import { beforeEach, describe, expect, it } from 'vitest';
import { INGREDIENT_CATEGORIES } from '@/constants/ingredientCategories';
import { createSnapshot } from '@/data/mockSnapshot';
import {
  createRegistration,
  deleteRegistration,
  getRegistrationById,
  getRegistrations,
  getRegistrationStatus,
  newRegistrationId,
  reassignRegistration,
  setAttendance,
  updateRegistration,
} from '@/features/registration/services/registrationService';
import { limitContactNumber } from '@/utils/validationUtils';
import { getAllChullas, getChullaByNumber, getNextAvailableChulla } from './chullaService';
import { setRegistrationOpen } from './configService';
import { getDashboardStatistics } from './dashboardService';
import { mockDatabase } from './database';
import { createMockDatabase } from './database/mockDatabase';
import { clearAllRegistrations } from './demoDataService';
import { createShift, deleteShift, getAllShifts, updateShift } from './shiftService';

let phone = 9_100_000_000;
const input = (name = 'Test Devotee') => ({
  devoteeName: name,
  contactNumber: String(phone++),
  prasadamItem: 'Kheer',
  additionalIngredients: [],
});

const registerMany = async (count: number) => {
  const results = [];
  for (let i = 0; i < count; i++) results.push(await createRegistration(input(`Devotee ${i + 1}`), Math.floor(i / 30) + 1));
  return results;
};

/** Every place that records occupancy must tell the same story. */
async function expectConsistent() {
  const [registrations, chullas, shifts, status, stats] = await Promise.all([
    getRegistrations(), getAllChullas(), getAllShifts(), getRegistrationStatus(), getDashboardStatistics(),
  ]);
  const taken = chullas.filter((c) => c.status === 'registered');
  expect(taken.map((c) => [c.chullaNumber, c.registrationId])).toEqual(
    registrations.toSorted((a, b) => a.chullaNumber - b.chullaNumber).map((r) => [r.chullaNumber, r.id]),
  );
  for (const shift of shifts) {
    const count = taken.filter((c) => c.shiftNumber === shift.shiftNumber).length;
    expect(shift.registeredCount).toBe(count);
    expect(shift.status).toBe(count >= shift.capacity ? 'full' : 'available');
  }
  expect(status.availableChullas).toBe(shifts.reduce((sum, shift) => sum + shift.capacity, 0) - taken.length);
  expect(stats).toMatchObject({ registeredChullas: taken.length, attended: registrations.filter((r) => r.attendedAt).length });
  for (const r of registrations)
    expect(await mockDatabase.get('contactNumbers', r.contactNumber)).toEqual({ registrationId: r.id });
  expect(await mockDatabase.list('contactNumbers')).toHaveLength(registrations.length);
  const free = await mockDatabase.get('systemState', 'allocation');
for (const shift of shifts)
    expect(free?.freeChullaNumbers[shift.shiftNumber]).toEqual(
      chullas.filter((c) => c.status === 'available' && c.shiftNumber === shift.shiftNumber).map((c) => c.chullaNumber),
    );
  expect(Object.keys(free!.freeChullaNumbers)).toHaveLength(shifts.length);
  for (const chulla of chullas) expect(shifts.some((shift) => shift.shiftNumber === chulla.shiftNumber)).toBe(true);
}

beforeEach(() => mockDatabase.replaceAll(createSnapshot(0)));

describe('allocation', () => {
  it('fills all 120 Chullas slot by slot, then rejects every further registration', async () => {
    const all = await registerMany(120);
    expect(all.map((r) => r.chullaNumber)).toEqual(Array.from({ length: 120 }, (_, i) => i + 1));
    for (const shift of [1, 2, 3, 4])
      await expect(createRegistration(input(), shift)).rejects.toMatchObject({ code: 'shift_full' });
    expect(await getRegistrationStatus()).toMatchObject({ isOpen: false, closedReason: 'full' });
    await expectConsistent();
  });

  it('allots the lowest Chulla in the chosen slot', async () => {
    const numbers = [];
    for (const shift of [3, 1, 3, 4, 2]) numbers.push((await createRegistration(input(), shift)).chullaNumber);
    expect(numbers).toEqual([61, 1, 62, 91, 31]);
    await expectConsistent();
  });

  it('releases a deleted Chulla and allots it next in that slot', async () => {
    const all = await registerMany(120);
    await deleteRegistration(all[9].id);
    expect((await getChullaByNumber(10))?.status).toBe('available');
    expect((await getRegistrationStatus()).isOpen).toBe(true);
    expect(await getNextAvailableChulla(1)).toBe(10);
    await expectConsistent();
    expect((await createRegistration(input(), 1)).chullaNumber).toBe(10);
  });

  it('respects the admin open/closed switch and rejects an unknown slot', async () => {
    await setRegistrationOpen(false);
    await expect(createRegistration(input(), 1)).rejects.toMatchObject({ code: 'registration_closed' });
    await setRegistrationOpen(true);
    await expect(createRegistration(input(), 9)).rejects.toThrow();
    expect((await createRegistration(input(), 1)).chullaNumber).toBe(1);
  });
});

describe('many devotees submitting at the same moment', () => {
  /** Everyone presses Submit together; returns the Chullas given and the reasons for refusal. */
  async function rush(count: number, slotFor: (index: number) => number) {
    const results = await Promise.allSettled(Array.from({ length: count }, (_, i) => createRegistration(input(`Devotee ${i + 1}`), slotFor(i))));
    return {
      given: results.flatMap((r) => (r.status === 'fulfilled' ? [r.value.chullaNumber] : [])).sort((a, b) => a - b),
      refused: results.flatMap((r) => (r.status === 'rejected' ? [r.reason.code as string] : [])),
    };
  }
  const numbers = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

  it('60 choose one slot of 30: 30 get different Chullas, 30 are told it is full and can take another slot', async () => {
    const first = await rush(60, () => 2);
    expect(first.given).toEqual(numbers(31, 60));
    expect(first.refused).toEqual(Array(30).fill('shift_full'));
    await expectConsistent();
    expect(await rush(30, () => 3)).toEqual({ given: numbers(61, 90), refused: [] });
    await expectConsistent();
  });

  it('60 spread over the four slots: everyone gets a place', async () => {
    const { given, refused } = await rush(60, (i) => (i % 4) + 1);
    expect(new Set(given).size).toBe(60);
    expect(refused).toEqual([]);
    await expectConsistent();
  });

  it('60 want the last place: exactly one gets it', async () => {
    await registerMany(29);
    const { given, refused } = await rush(60, () => 1);
    expect(given).toEqual([30]);
    expect(refused).toHaveLength(59);
    await expectConsistent();
  });

  it('300 come for 120 places: 120 are registered and the festival closes', async () => {
    const { given, refused } = await rush(300, (i) => (i % 4) + 1);
    expect(given).toEqual(numbers(1, 120));
    expect(refused).toHaveLength(180);
    expect(await getRegistrationStatus()).toMatchObject({ isOpen: false, closedReason: 'full' });
    await expectConsistent();
  });

  it('registration is paused during the rush: later submissions are refused and earlier ones are kept', async () => {
    const before = rush(20, () => 1);
    const pause = setRegistrationOpen(false);
    const after = rush(40, () => 1);
    await pause;
    const refused = [...(await before).refused, ...(await after).refused];
    expect(refused.every((code) => code === 'registration_closed')).toBe(true);
    expect((await before).given.length + (await after).given.length + refused.length).toBe(60);
    await expect(createRegistration(input(), 1)).rejects.toMatchObject({ code: 'registration_closed' });
    await expectConsistent();
  });

  it('the team edits, moves and deletes during the rush without mixing anything up', async () => {
    const [a, b, c] = await registerMany(3);
    await Promise.all([
      rush(60, () => 1),
      deleteRegistration(a.id),
      reassignRegistration(b.id, 100),
      setAttendance(c.id, true),
      updateShift(1, { capacity: 40 }),
    ]);
    await expectConsistent();
  });

  it('one devotee submits again and again, or after losing the reply: one Chulla, shown each time', async () => {
    const id = newRegistrationId();
    const details = input();
    const all = await Promise.all(Array.from({ length: 10 }, () => createRegistration(details, 1, id)));
    expect(new Set(all.map((r) => r.chullaNumber))).toEqual(new Set([1]));
    await rush(60, () => 1);
    expect(await createRegistration(details, 1, id)).toMatchObject({ id, chullaNumber: 1 });
    expect(await getRegistrations()).toHaveLength(30);
    await expectConsistent();
  });
});

describe('admin-set capacity', () => {
  it('closes a slot at the number the admin set and reopens it when raised', async () => {
    await updateShift(2, { capacity: 2 });
    await createRegistration(input(), 2);
    await createRegistration(input(), 2);
    await expect(createRegistration(input(), 2)).rejects.toMatchObject({ code: 'shift_full' });
    await expectConsistent();
    expect((await getAllChullas()).filter((c) => c.shiftNumber === 2 && c.availability === 'closed')).toHaveLength(28);
    await updateShift(2, { capacity: 3 });
    expect((await createRegistration(input(), 2)).chullaNumber).toBe(33);
  });

  it('rejects numbers below the registered count or above the limit', async () => {
    await registerMany(5);
    for (const capacity of [4, -1, 201, 2.5, Number.NaN])
      await expect(updateShift(1, { capacity })).rejects.toMatchObject({ code: 'capacity_invalid' });
    await updateShift(1, { capacity: 5 });
    await expectConsistent();
  });

  it('blocks reassignment into a slot that is full at its lowered capacity', async () => {
    const [first] = await registerMany(1);
    await updateShift(4, { capacity: 0 });
    await expect(reassignRegistration(first.id, 95)).rejects.toMatchObject({ code: 'chulla_unavailable' });
    await expectConsistent();
  });
});

describe('managing slots', () => {
  const late = { startTime: '10:00', endTime: '10:30', capacity: 3 };

  it('adds a slot with its own new Chullas and orders slots by time', async () => {
    const early = await createShift({ startTime: '07:30', endTime: '08:00', capacity: 2 });
    const shift = await createShift(late);
    expect((await getAllShifts()).map((s) => s.startTime)).toEqual(['07:30', '08:00', '08:30', '09:00', '09:30', '10:00']);
    const registered = [];
    for (let i = 0; i < 3; i++) registered.push(await createRegistration(input(), shift.shiftNumber));
    expect(registered.map((r) => r.chullaNumber)).toEqual([123, 124, 125]);
    expect(registered[0].shiftTiming).toEqual({ startTime: '10:00', endTime: '10:30' });
    await expect(createRegistration(input(), shift.shiftNumber)).rejects.toMatchObject({ code: 'shift_full' });
    expect((await createRegistration(input(), early.shiftNumber)).chullaNumber).toBe(121);
    await reassignRegistration(registered[0].id, 1);
    await deleteRegistration(registered[1].id);
    await expectConsistent();
  });

  it('creates more Chullas when a slot grows past the ones it has, and keeps them when it shrinks', async () => {
    await updateShift(1, { capacity: 32 });
    expect((await getAllChullas()).filter((c) => c.shiftNumber === 1).map((c) => c.chullaNumber).slice(-2)).toEqual([121, 122]);
    await updateShift(1, { capacity: 10 });
    await updateShift(1, { capacity: 32 });
    expect(await getAllChullas()).toHaveLength(122);
    await expectConsistent();
  });

  it('removes an empty slot, reuses its numbers, and refuses when devotees are registered', async () => {
    await deleteShift(2);
    expect(await getAllShifts()).toHaveLength(3);
    await expect(createRegistration(input(), 2)).rejects.toThrow();
    await expectConsistent();
    const shift = await createShift(late);
    expect(shift.shiftNumber).toBe(5);
    const first = await createRegistration(input(), 5);
    expect(first.chullaNumber).toBe(31);
    await expect(deleteShift(5)).rejects.toMatchObject({ code: 'slot_invalid' });
    await expect(updateShift(5, { startTime: '10:05' })).rejects.toMatchObject({ code: 'slot_invalid' });
    await updateShift(5, { capacity: 4 });
    await expectConsistent();
  });

  it('rejects bad or repeated times and allows only one of two identical slots added at once', async () => {
    for (const bad of [{ startTime: '' }, { endTime: '09:00' }, { endTime: '10:00' }, { startTime: '08:00', endTime: '08:30' }])
      await expect(createShift({ ...late, ...bad })).rejects.toMatchObject({ code: 'slot_invalid' });
    await expect(createShift({ ...late, capacity: 0 })).rejects.toMatchObject({ code: 'capacity_invalid' });
    await expect(updateShift(1, { startTime: '08:30', endTime: '09:00' })).rejects.toMatchObject({ code: 'slot_invalid' });
    const results = await Promise.allSettled([createShift(late), createShift(late)]);
    expect(results.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected']);
    await updateShift(1, { startTime: '07:45' });
    await expectConsistent();
  });

  it('clears registrations without touching the slots', async () => {
    await registerMany(3);
    await createShift(late);
    await clearAllRegistrations();
    expect(await getRegistrations()).toEqual([]);
    expect(await getAllShifts()).toHaveLength(5);
    await expectConsistent();
  });
});

describe('attendance', () => {
  it('records arrival, can be undone, and survives edits and moves', async () => {
    const [first, second] = await registerMany(2);
    await Promise.all([setAttendance(first.id, true), setAttendance(second.id, true)]);
    await setAttendance(second.id, false);
    await updateRegistration(first.id, input('Renamed'));
    await reassignRegistration(first.id, 40);
    expect((await getRegistrationById(first.id))?.attendedAt).toBeInstanceOf(Date);
    expect((await getRegistrationById(second.id))?.attendedAt).toBeNull();
    const stats = await getDashboardStatistics();
    expect(stats.attended).toBe(1);
    expect(stats.shifts.map((s) => s.attended)).toEqual([0, 1, 0, 0]);
    await expectConsistent();
  });
});

describe('data saved by an earlier version', () => {
  it('is upgraded without losing registrations', async () => {
    const old = JSON.parse(JSON.stringify(createSnapshot(35)));
    old.systemState.allocation = { availableChullaNumbers: Array.from({ length: 85 }, (_, i) => i + 36), updatedAt: new Date() };
    for (const registration of Object.values<Record<string, unknown>>(old.registrations)) delete registration.attendedAt;
    delete old.contactNumbers;
    const saved = new Map([['chulla-festival-db', JSON.stringify(old)]]);
    const storage = { getItem: (k: string) => saved.get(k) ?? null, setItem: (k: string, v: string) => void saved.set(k, v) } as unknown as Storage;
    const upgraded = createMockDatabase({ seed: () => createSnapshot(0), storage });
    expect(await upgraded.list('registrations')).toHaveLength(35);
    expect(await upgraded.list('contactNumbers')).toHaveLength(35);
    expect(await upgraded.get('systemState', 'allocation')).toMatchObject({ nextChullaNumber: 121, nextShiftNumber: 5 });
    expect((await upgraded.get('systemState', 'allocation'))?.freeChullaNumbers['2'][0]).toBe(36);
    expect((await upgraded.list('registrations'))[0].attendedAt).toBeNull();
  });
});

describe('editing and reassignment', () => {
  it('keeps the Chulla when details are edited, even if allocation fields are passed in', async () => {
    const [first] = await registerMany(1);
    const sneaky = { ...input('New Name'), chullaNumber: 99, shiftNumber: 4 };
    await updateRegistration(first.id, sneaky);
    expect(await getRegistrationById(first.id)).toMatchObject({ devoteeName: 'New Name', chullaNumber: 1, shiftNumber: 1 });
    await expectConsistent();
  });

  it('moves between shifts and frees the old Chulla', async () => {
    const all = await registerMany(30);
    const moved = await reassignRegistration(all[2].id, 95);
    expect(moved).toMatchObject({ chullaNumber: 95, chullaCode: 'CH-095', shiftId: 'shift_4' });
    await expectConsistent();
    expect((await createRegistration(input(), 2)).chullaNumber).toBe(31);
    expect(await getNextAvailableChulla(1)).toBe(3);
  });

  it('moves within a shift', async () => {
    const [first] = await registerMany(3);
    await reassignRegistration(first.id, 30);
    await expectConsistent();
  });

  it('refuses a taken Chulla and changes nothing', async () => {
    const [first, second] = await registerMany(2);
    await expect(reassignRegistration(first.id, second.chullaNumber)).rejects.toMatchObject({ code: 'chulla_unavailable' });
    await expectConsistent();
  });

  it('gives one Chulla to only one of two simultaneous reassignments', async () => {
    const [a, b] = await registerMany(2);
    const results = await Promise.allSettled([reassignRegistration(a.id, 50), reassignRegistration(b.id, 50)]);
    expect(results.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected']);
    await expectConsistent();
  });

  it('does not release a Chulla twice', async () => {
    const [first] = await registerMany(1);
    const results = await Promise.allSettled([deleteRegistration(first.id), deleteRegistration(first.id)]);
    expect(results.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected']);
    await expectConsistent();
  });
});

describe('one registration per mobile number', () => {
  const same = () => ({ ...input(), contactNumber: '9876543210' });

  it('rejects a repeat, however the number is written and whichever slot is chosen', async () => {
    await createRegistration(same(), 1);
    await expect(createRegistration({ ...same(), contactNumber: '+91 98765 43210' }, 3)).rejects.toMatchObject({
      code: 'duplicate_contact', fieldErrors: { contactNumber: expect.any(String) },
    });
    await expectConsistent();
  });

  it('accepts only one of several simultaneous submissions', async () => {
    const results = await Promise.allSettled([1, 2, 3, 4].map((shift) => createRegistration(same(), shift)));
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    await expectConsistent();
  });

  it('frees the number after deletion or an edit, and blocks editing to a taken one', async () => {
    const first = await createRegistration(same(), 1);
    const second = await createRegistration(input(), 1);
    await expect(updateRegistration(second.id, same())).rejects.toMatchObject({ code: 'duplicate_contact' });
    await updateRegistration(first.id, { ...same(), devoteeName: 'Same Number' });
    await updateRegistration(first.id, input());
    await updateRegistration(second.id, same());
    await expectConsistent();
    await deleteRegistration(second.id);
    await createRegistration(same(), 2);
    await expectConsistent();
  });
});

describe('validation in the service layer', () => {
  it('rejects missing and malformed details without using a Chulla', async () => {
    await expect(
      createRegistration({ devoteeName: '  ', contactNumber: '12345', prasadamItem: '', additionalIngredients: [] }, 1),
    ).rejects.toMatchObject({
      code: 'validation',
      fieldErrors: { devoteeName: expect.any(String), contactNumber: expect.any(String), prasadamItem: expect.any(String) },
    });
    expect(await getNextAvailableChulla(1)).toBe(1);
  });

  it('normalizes phone numbers and ingredients', async () => {
    const saved = await createRegistration({
      ...input(), contactNumber: '+91 98765-43210', additionalIngredients: [' Cashews ', 'cashews', ''],
    }, 1);
    expect(saved).toMatchObject({ contactNumber: '9876543210', additionalIngredients: ['Cashews'] });
    expect((await createRegistration({ ...input(), contactNumber: '9198765432' }, 1)).contactNumber).toBe('9198765432');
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

describe('sample data', () => {
  it('is consistent, and the ingredient list has no onion or garlic', async () => {
    await mockDatabase.replaceAll(createSnapshot(44));
    await expectConsistent();
    expect(INGREDIENT_CATEGORIES.flatMap((c) => c.items).join(' ')).not.toMatch(/onion|garlic/i);
  });
});
