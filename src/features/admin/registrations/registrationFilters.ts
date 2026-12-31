import type { Registration } from '@/types/registration.types';

export interface RegistrationFilters {
  search: string;
  shiftNumber: string;
  chullaNumber: string;
}
export type SortKey = 'chullaNumber' | 'devoteeName' | 'prasadamItem' | 'createdAt';
export interface SortState {
  key: SortKey;
  direction: 'asc' | 'desc';
}

export const NO_FILTERS: RegistrationFilters = { search: '', shiftNumber: '', chullaNumber: '' };
export const hasFilters = (filters: RegistrationFilters) => Object.values(filters).some((value) => value.trim());

const compare = (a: Registration, b: Registration, key: SortKey) => {
  const [x, y] = [a[key], b[key]];
  return typeof x === 'string' ? x.localeCompare(String(y)) : Number(x) - Number(y);
};

export function filterAndSort(registrations: Registration[], filters: RegistrationFilters, sort: SortState) {
  const text = filters.search.trim().toLowerCase();
  const isPhoneSearch = /^[+\d\s()-]+$/.test(text);
  const digits = text.replace(/\D/g, '');
  const chullaNumber = filters.chullaNumber ? Number(filters.chullaNumber) : null;

  return registrations
    .filter(
      (registration) =>
        (!text ||
          (isPhoneSearch
            ? registration.contactNumber.includes(digits.length > 10 ? digits.slice(-10) : digits)
            : registration.devoteeName.toLowerCase().includes(text))) &&
        (!filters.shiftNumber || registration.shiftNumber === Number(filters.shiftNumber)) &&
        (chullaNumber === null || registration.chullaNumber === chullaNumber),
    )
    .sort((a, b) => compare(a, b, sort.key) * (sort.direction === 'asc' ? 1 : -1));
}
