import { createContext, useContext, useState, type ReactNode } from 'react';
import { authService, type AdminUser } from '@/services/authService';

interface AuthContextValue {
  user: AdminUser | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState(() => authService.getCurrentUser());
  const value: AuthContextValue = {
    user,
    signIn: async (email, password) => setUser(await authService.signIn(email, password)),
    signOut: async () => {
      await authService.signOut();
      setUser(null);
    },
  };
  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider.');
  return context;
}
