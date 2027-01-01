import {
  connectAuthEmulator, getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut as signOutOfFirebase, type User,
} from 'firebase/auth';
import { AppError } from '@/domain/errors';
import { firebaseApp, usesEmulators } from './firebase/app';
import { stopAll } from './festivalData';

/** Loaded with the admin pages only. */
const auth = getAuth(firebaseApp);
if (usesEmulators) connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });

export interface AdminUser {
  email: string;
}

/** Having an account is not enough: other sites share this Firebase project. The person must be listed under `admins`. */
async function toAdmin(user: User): Promise<AdminUser | null> {
  const { isFestivalAdmin } = await import('./firebase/firestore');
  return (await isFestivalAdmin(user.uid)) ? { email: user.email ?? '' } : null;
}

/** Calls `listener` with the signed-in admin, or null, now and after every change. */
export const watchAdmin = (listener: (admin: AdminUser | null) => void) =>
  onAuthStateChanged(auth, async (user) => {
    const admin = user ? await toAdmin(user).catch(() => null) : null;
    if (auth.currentUser?.uid === user?.uid) listener(admin);
  });

const SIGN_IN_ERRORS: Record<string, string> = {
  'auth/too-many-requests': 'Too many attempts. Please wait a few minutes and try again.',
  'auth/user-disabled': 'This account has been switched off.',
};
const WRONG_DETAILS = ['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found', 'auth/invalid-email', 'auth/missing-password'];

export async function signIn(email: string, password: string): Promise<AdminUser> {
  const { user } = await signInWithEmailAndPassword(auth, email.trim(), password).catch((error: { code?: string }) => {
    const code = error.code ?? '';
    if (WRONG_DETAILS.includes(code)) throw new AppError('invalid_credentials', 'That email and password do not match. Please try again.');
    if (SIGN_IN_ERRORS[code]) throw new AppError('invalid_credentials', SIGN_IN_ERRORS[code]);
    throw error;
  });
  const admin = await toAdmin(user);
  if (!admin) {
    await signOut();
    throw new AppError('not_allowed', 'This account is not an admin of the Chulla Festival.');
  }
  return admin;
}

export async function signOut() {
  stopAll();
  await signOutOfFirebase(auth);
}
