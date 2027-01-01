import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { signIn, signOut, watchAdmin, type AdminUser } from '@/services/authService';

interface AuthContextValue {
  /** Undefined until it is known whether somebody is signed in. */
  user: AdminUser | null | undefined;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>();
  useEffect(() => watchAdmin(setUser), []);

  const value: AuthContextValue = {
    user,
    signIn: async (email, password) => setUser(await signIn(email, password)),
    signOut: async () => {
      setUser(null);
      await signOut();
    },
  };
  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider.');
  return context;
}
