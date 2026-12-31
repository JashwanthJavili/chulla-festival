import { database } from '@/services/database';
import { toChullaId } from '@/utils/chullaUtils';

export const chullaRepository = {
  async getAll() {
    const chullas = await database.list('chullas');
    return chullas.sort((a, b) => a.chullaNumber - b.chullaNumber);
  },
  getByNumber: (chullaNumber: number) => database.get('chullas', toChullaId(chullaNumber)),
};
