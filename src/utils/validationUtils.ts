import { FIELD_LIMITS } from '@/constants/appConstants';
import type { RegistrationErrors, RegistrationInput } from '@/types/registration.types';

/** Strips spacing and an Indian country/trunk prefix: `+91 98765 43210` → `9876543210`. */
export function normalizeContactNumber(value: string): string {
  const compact = value.trim().replace(/[\s()-]/g, '');
  return compact.replace(/^(?:\+91|91(?=\d{10}$)|0(?=\d{10}$))/, '');
}

/** For use while typing: digits only, at most 10. A +91 or 0 in front, typed or pasted, is dropped. */
export function limitContactNumber(value: string): string {
  const compact = value.replace(/[^\d+]/g, '');
  // Still typing the country code; it disappears once complete.
  if (/^\+9?$/.test(compact)) return compact;
  return normalizeContactNumber(compact).replace(/\D/g, '').replace(/^0+/, '').slice(0, 10);
}

const collapse = (value: string) => value.trim().replace(/\s+/g, ' ');

export function normalizeRegistrationInput(input: RegistrationInput): RegistrationInput {
  const seen = new Set<string>();
  const additionalIngredients = input.additionalIngredients.map(collapse).filter((item) => {
    const key = item.toLowerCase();
    if (!item || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return {
    devoteeName: collapse(input.devoteeName),
    contactNumber: normalizeContactNumber(input.contactNumber),
    prasadamItem: collapse(input.prasadamItem),
    additionalIngredients,
  };
}

/** Expects normalized input. An empty result means the input is valid. */
export function validateRegistrationInput(input: RegistrationInput): RegistrationErrors {
  const errors: RegistrationErrors = {};

  if (!input.devoteeName) errors.devoteeName = 'Please enter your name.';
  else if (input.devoteeName.length > FIELD_LIMITS.devoteeName)
    errors.devoteeName = `Please keep the name within ${FIELD_LIMITS.devoteeName} characters.`;

  if (!input.contactNumber) errors.contactNumber = 'Please enter your mobile number.';
  else if (!/^[6-9]\d{9}$/.test(input.contactNumber))
    errors.contactNumber = 'Please enter a valid 10-digit mobile number.';

  if (!input.prasadamItem) errors.prasadamItem = 'Please enter the prasadam you will prepare.';
  else if (input.prasadamItem.length > FIELD_LIMITS.prasadamItem)
    errors.prasadamItem = `Please keep the item name within ${FIELD_LIMITS.prasadamItem} characters.`;

  if (input.additionalIngredients.length > FIELD_LIMITS.ingredientCount)
    errors.additionalIngredients = `Please list up to ${FIELD_LIMITS.ingredientCount} ingredients.`;
  else if (input.additionalIngredients.some((item) => item.length > FIELD_LIMITS.ingredient))
    errors.additionalIngredients = `Please keep each ingredient within ${FIELD_LIMITS.ingredient} characters.`;

  return errors;
}
