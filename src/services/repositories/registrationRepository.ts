import { database } from '@/services/database';

export const registrationRepository = {
  getAll: () => database.list('registrations'),
  getById: (id: string) => database.get('registrations', id),
};
