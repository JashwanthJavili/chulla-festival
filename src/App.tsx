import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { LoadingPanel } from '@/components/common/LoadingSpinner';
import { ToastProvider } from '@/components/common/Toast';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { ROUTES } from '@/constants/appConstants';
import { RegistrationPage } from '@/features/registration/pages/RegistrationPage';
import { RegistrationSuccessPage } from '@/features/registration/pages/RegistrationSuccessPage';

const AdminApp = lazy(async () => ({ default: (await import('@/features/admin/AdminApp')).AdminApp }));

export const App = () => (
  <ErrorBoundary>
    <BrowserRouter>
      <ToastProvider>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path={ROUTES.register} element={<RegistrationPage />} />
            <Route path={ROUTES.success} element={<RegistrationSuccessPage />} />
          </Route>
          <Route path={`${ROUTES.dashboard}/*`} element={<Suspense fallback={<LoadingPanel />}><AdminApp /></Suspense>} />
          <Route path="*" element={<Navigate to={ROUTES.register} replace />} />
        </Routes>
      </ToastProvider>
    </BrowserRouter>
  </ErrorBoundary>
);
