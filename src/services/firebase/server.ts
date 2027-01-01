import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions';
import { SERVER_FUNCTION, SERVER_REGION } from '@/constants/databasePath';
import { AppError, type AppErrorCode } from '@/domain/errors';
import type { Action, Requests } from '@/domain/requests';
import type { RegistrationErrors } from '@/types/registration.types';
import { firebaseApp, usesEmulators } from './app';

const functions = getFunctions(firebaseApp, SERVER_REGION);
if (usesEmulators) connectFunctionsEmulator(functions, '127.0.0.1', 5001);
const callServer = httpsCallable(functions, SERVER_FUNCTION);

/** Sends one request to the server function. Expected refusals come back as an `AppError`. */
export async function request<A extends Action>(action: A, payload: Requests[A]['payload']): Promise<Requests[A]['result']> {
  try {
    return (await callServer({ action, payload })).data as Requests[A]['result'];
  } catch (error) {
    const details = (error as { details?: { code?: AppErrorCode; fieldErrors?: RegistrationErrors } }).details;
    // Firebase adds the HTTP status to the message, such as " [400]".
    if (details?.code) throw new AppError(details.code, (error as Error).message.replace(/\s*\[\d{3}\]$/, ''), details.fieldErrors);
    throw error;
  }
}
