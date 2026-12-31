import { AppError } from './errors';

export interface AdminUser {
  email: string;
  displayName: string;
}

/** Implement this with Firebase Authentication and swap the export below. */
export interface AuthService {
  getCurrentUser(): AdminUser | null;
  signIn(email: string, password: string): Promise<AdminUser>;
  signOut(): Promise<void>;
}

/** Public by design: this is a development login, not a security control. */
export const DEMO_CREDENTIALS = { email: 'admin@example.com', password: 'govinda' };

const SESSION_KEY = 'chulla-festival-admin';

const mockAuthService: AuthService = {
  getCurrentUser() {
    try {
      return JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? 'null') as AdminUser | null;
    } catch {
      return null;
    }
  },
  async signIn(email, password) {
    await new Promise((resolve) => setTimeout(resolve, 400));
    if (email.trim().toLowerCase() !== DEMO_CREDENTIALS.email || password !== DEMO_CREDENTIALS.password)
      throw new AppError('invalid_credentials', 'That email and password do not match. Please try again.');
    const user = { email: DEMO_CREDENTIALS.email, displayName: 'Yatra Admin' };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
    return user;
  },
  async signOut() {
    sessionStorage.removeItem(SESSION_KEY);
  },
};

export const authService: AuthService = mockAuthService;
