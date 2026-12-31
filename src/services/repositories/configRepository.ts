import { database } from '@/services/database';

export const FESTIVAL_CONFIG_ID = 'festival_config';
export const ALLOCATION_STATE_ID = 'allocation';

export const configRepository = {
  getFestivalConfig: () => database.get('appConfig', FESTIVAL_CONFIG_ID),
  getAllocationState: () => database.get('systemState', ALLOCATION_STATE_ID),
};
