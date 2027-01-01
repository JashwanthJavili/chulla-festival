import { Navigate, Route, Routes } from 'react-router-dom';
import { ROUTES } from '@/constants/appConstants';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { AttendancePage } from './attendance/AttendancePage';
import { AuthProvider } from './auth/AuthContext';
import { LoginPage } from './auth/LoginPage';
import { HomePage } from './home/HomePage';
import { RegistrationsPage } from './registrations/RegistrationsPage';

/** Loaded only at the admin address, so devotees never download it. */
export const AdminApp = () => (
  <AuthProvider>
    <Routes>
      <Route path="login" element={<LoginPage />} />
      <Route element={<AdminLayout />}>
        <Route index element={<HomePage />} />
        <Route path="registrations" element={<RegistrationsPage />} />
        <Route path="attendance" element={<AttendancePage />} />
        <Route path="*" element={<Navigate to={ROUTES.dashboard} replace />} />
      </Route>
    </Routes>
  </AuthProvider>
);
