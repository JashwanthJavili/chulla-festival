import { Navigate, useLocation } from 'react-router-dom';
import { ROUTES } from '@/constants/appConstants';
import type { Registration } from '@/types/registration.types';
import { RegistrationSuccess } from '../components/RegistrationSuccess';

/** Details arrive through navigation state, so public users never look registrations up by ID. */
export function RegistrationSuccessPage() {
  const registration = (useLocation().state as { registration?: Registration } | null)?.registration;
  return registration ? <RegistrationSuccess registration={registration} /> : <Navigate to={ROUTES.register} replace />;
}
