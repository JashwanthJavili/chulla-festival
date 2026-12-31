import { database } from './database';
import { AppError } from './errors';
import { configRepository, FESTIVAL_CONFIG_ID } from './repositories/configRepository';

export async function getFestivalConfig() {
  const config = await configRepository.getFestivalConfig();
  if (!config) throw new AppError('inconsistent_data', 'The festival configuration is missing.');
  return config;
}

export const setRegistrationOpen = (registrationOpen: boolean) =>
  database.runTransaction(async (transaction) => {
    transaction.update('appConfig', FESTIVAL_CONFIG_ID, { registrationOpen, updatedAt: database.now() });
  });
