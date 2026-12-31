import { SHIFT_CONFIG } from '@/constants/shiftConfig';
import type { Registration } from '@/types/registration.types';
import { shiftNumberForChulla, toChullaCode, toShiftId } from '@/utils/chullaUtils';

const FIRST_NAMES = [
  'Ananya', 'Raghav', 'Lakshmi', 'Srinivas', 'Meera', 'Karthik', 'Radhika', 'Venkatesh', 'Padma', 'Gopal',
  'Sudha', 'Harish', 'Kavitha', 'Madhav', 'Revathi', 'Nandini', 'Suresh', 'Bhavani', 'Arjun', 'Vasudha', 'Mohan',
];
const LAST_NAMES = ['Iyer', 'Reddy', 'Sharma', 'Nair', 'Rao', 'Patel', 'Krishnan', 'Joshi'];

const PRASADAM: [item: string, additionalIngredients: string[]][] = [
  ['Kheer', ['Cashews', 'Raisins', 'Cardamom']],
  ['Ven Pongal', ['Black pepper', 'Cashews']],
  ['Sakkarai Pongal', ['Cashews', 'Raisins', 'Edible camphor']],
  ['Puliyodarai', ['Tamarind', 'Sesame seeds']],
  ['Curd Rice', []],
  ['Rava Kesari', ['Saffron', 'Cashews']],
  ['Lemon Rice', ['Lemon']],
  ['Sundal', ['White chickpeas']],
  ['Khichdi', []],
  ['Besan Ladoo', ['Cardamom', 'Almonds']],
  ['Vegetable Upma', ['Cashews']],
  ['Coconut Rice', []],
  ['Moong Dal Halwa', ['Khoya', 'Pistachios', 'Saffron']],
];

/** Fictional devotees filling Chullas 1 to `count` in order. */
export function createMockRegistrations(count: number): Registration[] {
  const firstCreatedAt = Date.now() - (count + 1) * 97 * 60_000;
  return Array.from({ length: count }, (_, index) => {
    const chullaNumber = index + 1;
    const shiftNumber = shiftNumberForChulla(chullaNumber);
    const { startTime, endTime } = SHIFT_CONFIG[shiftNumber - 1];
    const [prasadamItem, additionalIngredients] = PRASADAM[(index * 5) % PRASADAM.length];
    const createdAt = new Date(firstCreatedAt + index * 97 * 60_000);
    return {
      id: `sample_registration_${chullaNumber}`,
      devoteeName: `${FIRST_NAMES[index % FIRST_NAMES.length]} ${LAST_NAMES[(index * 3) % LAST_NAMES.length]}`,
      contactNumber: `90000${String(10_000 + index * 37)}`,
      prasadamItem,
      additionalIngredients: [...additionalIngredients],
      chullaNumber,
      chullaCode: toChullaCode(chullaNumber),
      shiftId: toShiftId(shiftNumber),
      shiftNumber,
      shiftTiming: { startTime, endTime },
      status: 'active',
      attendedAt: null,
      createdAt,
      updatedAt: createdAt,
    };
  });
}
