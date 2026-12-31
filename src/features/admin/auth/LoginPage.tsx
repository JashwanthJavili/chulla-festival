import { useState, type FormEvent } from 'react';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import krishnaPrasadam from '@/assets/images/paintings/krishna-prasadam.webp';
import { Alert } from '@/components/common/Alert';
import { Button } from '@/components/common/Button';
import { FloatingInput } from '@/components/common/FloatingInput';
import { EVENT_NAME, FESTIVAL_NAME, ROUTES } from '@/constants/appConstants';
import { DEMO_CREDENTIALS } from '@/services/authService';
import { getErrorMessage } from '@/services/errors';
import { useAuth } from './AuthContext';

export function LoginPage() {
  const { user, signIn } = useAuth();
  const from = (useLocation().state as { from?: string } | null)?.from ?? ROUTES.dashboard;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={from} replace />;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await signIn(email, password);
    } catch (cause) {
      setError(getErrorMessage(cause));
      setBusy(false);
    }
  }

  const PasswordIcon = showPassword ? EyeOff : Eye;

  return (
    <main className="grid min-h-dvh grid-rows-[auto_1fr] bg-canvas lg:grid-cols-[58fr_42fr] lg:grid-rows-1">
      {/* The painting dissolves into the page: downwards on phones, sideways on wide screens. */}
      <div className="relative isolate h-[clamp(11.5rem,calc(60svh-9rem),30rem)] overflow-hidden text-center lg:h-auto">
        <img
          src={krishnaPrasadam}
          alt="Painting of Lord Krishna sharing a forest lunch with his cowherd friends"
          width={1440}
          height={1920}
          className="absolute inset-0 -z-20 size-full object-cover object-[50%_33%] lg:object-[50%_40%]"
        />
        <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-1/2 bg-[linear-gradient(rgb(35_14_4/0.75),rgb(35_14_4/0.4)_55%,transparent)]" />
        <div aria-hidden className="absolute inset-0 -z-10 backdrop-blur-md [mask-image:linear-gradient(transparent_72%,black_94%)] lg:[mask-image:linear-gradient(to_right,transparent_70%,black_94%)]" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(transparent_60%,rgb(247_226_186/0.6)_81%,var(--color-canvas)_98%)] lg:bg-[linear-gradient(to_right,transparent_62%,rgb(247_226_186/0.6)_82%,var(--color-canvas)_98%)]" />
        <div className="px-4 pt-[clamp(1rem,4svh,3rem)] lg:pr-[14%]">
          <p className="font-display text-base tracking-[0.14em] text-[#fff3d6] [text-shadow:0_2px_8px_rgb(30_8_0/0.9)] sm:text-2xl">{FESTIVAL_NAME}</p>
          <p className="flame-text font-display text-[min(11.5vw,3.75rem)] leading-[1.15] lg:text-[min(5.6vw,6rem)]">{EVENT_NAME}</p>
        </div>
      </div>

      <div className="flex items-start justify-center px-6 pt-3 pb-5 sm:pt-8 lg:items-center lg:px-10 lg:py-8">
        <div className="w-full max-w-sm [--field-surface:var(--color-canvas)]">
          <h1 className="text-3xl text-maroon sm:text-4xl">Admin Login</h1>

          <form onSubmit={handleSubmit} className="mt-5 space-y-5 sm:mt-7">
            <FloatingInput
              id="email"
              label="Email"
              placeholder="Enter your email"
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <FloatingInput
              id="password"
              label="Password"
              placeholder="Enter your password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              actionPadding="pr-12"
              action={
                <button
                  type="button"
                  onClick={() => setShowPassword((shown) => !shown)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-1 grid w-11 place-items-center rounded-lg text-muted transition-colors hover:text-maroon"
                >
                  <PasswordIcon size={20} strokeWidth={1.75} aria-hidden />
                </button>
              }
            />
            {error && <Alert>{error}</Alert>}
            <Button type="submit" size="lg" loading={busy} className="w-full">{busy ? 'Signing in…' : 'Sign in'}</Button>
          </form>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 text-sm sm:mt-5">
            <Link to={ROUTES.register} className="flex min-h-11 items-center gap-1.5 font-semibold text-maroon underline-offset-4 hover:underline">
              <ArrowLeft size={16} aria-hidden />
              Registration page
            </Link>
            <span className="text-muted">Test login: {DEMO_CREDENTIALS.email} / {DEMO_CREDENTIALS.password}</span>
          </div>
        </div>
      </div>
    </main>
  );
}
