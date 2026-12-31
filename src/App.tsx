import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '@/components/common/Toast';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { ROUTES } from '@/constants/appConstants';
import { AuthProvider } from '@/features/admin/auth/AuthContext';
import { LoginPage } from '@/features/admin/auth/LoginPage';
import { AttendancePage } from '@/features/admin/attendance/AttendancePage';
import { DashboardPage } from '@/features/admin/dashboard/DashboardPage';
import { RegistrationsPage } from '@/features/admin/registrations/RegistrationsPage';
import { SettingsPage } from '@/features/admin/settings/SettingsPage';
import { SlotsPage } from '@/features/admin/slots/SlotsPage';
import { RegistrationPage } from '@/features/registration/pages/RegistrationPage';
import { RegistrationSuccessPage } from '@/features/registration/pages/RegistrationSuccessPage';

export const App = () => (
  <BrowserRouter>
    <AuthProvider>
      <ToastProvider>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path={ROUTES.register} element={<RegistrationPage />} />
            <Route path={ROUTES.success} element={<RegistrationSuccessPage />} />
          </Route>
          <Route path={ROUTES.adminLogin} element={<LoginPage />} />
          <Route element={<AdminLayout />}>
            <Route path={ROUTES.dashboard} element={<DashboardPage />} />
            <Route path={ROUTES.registrations} element={<RegistrationsPage />} />
            <Route path={ROUTES.attendance} element={<AttendancePage />} />
            <Route path={ROUTES.slots} element={<SlotsPage />} />
            <Route path={ROUTES.settings} element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<Navigate to={ROUTES.register} replace />} />
        </Routes>
      </ToastProvider>
    </AuthProvider>
  </BrowserRouter>
);
