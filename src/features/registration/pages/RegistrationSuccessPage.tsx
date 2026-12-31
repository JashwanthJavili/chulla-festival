import { useCallback, useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ROUTES } from '@/constants/appConstants';
import { useLiveData } from '@/hooks/useLiveData';
import { RegistrationSuccess } from '../components/RegistrationSuccess';
import { getRegistrationById } from '../services/registrationService';
import { forgetMyRegistration, getMyRegistration, saveMyRegistration } from '../services/savedRegistration';

export function RegistrationSuccessPage() {
  const navigate = useNavigate();
  const [saved] = useState(getMyRegistration);
  const id = saved?.id;
  // Shows the saved details at once, then follows any change the team makes, such as a new Chulla.
  const loadLatest = useCallback(async () => ({ registration: id ? await getRegistrationById(id) : null }), [id]);
  const { data } = useLiveData(loadLatest);
  const latest = data?.registration;
  const removed = Boolean(data && !latest);

  useEffect(() => {
    if (latest) saveMyRegistration(latest);
  }, [latest]);

  function goBack() {
    forgetMyRegistration();
    navigate(ROUTES.register, { replace: true });
  }

  useEffect(() => {
    if (saved && removed) goBack();
  });

  if (!saved) return <Navigate to={ROUTES.register} replace />;
  return <RegistrationSuccess registration={latest ?? saved} onBack={goBack} />;
}
