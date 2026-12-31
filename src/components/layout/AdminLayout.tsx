import { useEffect } from 'react';
import { ClipboardList, Clock, House, LogOut, Settings, UserCheck } from 'lucide-react';
import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router-dom';
import { EVENT_NAME, ROUTES } from '@/constants/appConstants';
import { useAuth } from '@/features/admin/auth/AuthContext';

const NAV_ITEMS = [
  { to: ROUTES.dashboard, label: 'Home', icon: House },
  { to: ROUTES.registrations, label: 'Registrations', icon: ClipboardList },
  { to: ROUTES.attendance, label: 'Attendance', icon: UserCheck },
  { to: ROUTES.slots, label: 'Slots', icon: Clock },
  { to: ROUTES.settings, label: 'Settings', icon: Settings },
];

/** The redirect is a convenience only. Real protection must come from Firebase Security Rules. */
export function AdminLayout() {
  const { user, signOut } = useAuth();
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  if (!user) return <Navigate to={ROUTES.adminLogin} state={{ from: pathname }} replace />;

  return (
    <div className="min-h-dvh pb-20 lg:pb-0">
      <header className="sticky top-0 z-20 border-b border-line bg-surface">
        <div className="mx-auto flex h-15 max-w-6xl items-center px-4 sm:px-6 lg:h-17">
          <Link to={ROUTES.dashboard} className="font-display text-[1.375rem] whitespace-nowrap text-maroon lg:text-2xl">{EVENT_NAME}</Link>
          <nav aria-label="Admin" className="ml-10 hidden h-full gap-7 lg:flex">
            {NAV_ITEMS.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                end={to === ROUTES.dashboard}
                className={({ isActive }) =>
                  `flex items-center border-y-2 border-t-transparent px-1 font-semibold transition-colors ${isActive ? 'border-b-maroon text-maroon' : 'border-b-transparent text-muted hover:text-maroon'}`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <button type="button" onClick={() => void signOut()} className="ml-auto flex min-h-11 items-center gap-2 px-2 font-semibold text-muted transition-colors hover:text-maroon">
            <LogOut size={18} aria-hidden />
            Sign out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-9"><Outlet /></main>

      <nav aria-label="Admin" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === ROUTES.dashboard}
            className={({ isActive }) =>
              `flex h-16 flex-col items-center justify-center gap-1 text-[0.6875rem] font-semibold sm:text-sm ${isActive ? 'text-maroon' : 'text-muted'}`
            }
          >
            {({ isActive }) => (
              <>
                <Icon size={22} strokeWidth={isActive ? 2.25 : 1.75} aria-hidden />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
