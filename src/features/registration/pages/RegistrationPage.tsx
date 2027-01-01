import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ErrorState } from '@/components/common/EmptyState';
import { LoadingPanel } from '@/components/common/LoadingSpinner';
import { Ornament } from '@/components/common/Ornament';
import { ROUTES } from '@/constants/appConstants';
import { useLiveData } from '@/hooks/useLiveData';
import { getRegistrationStatus } from '@/services/festivalData';
import { FestivalHero } from '../components/FestivalHero';
import { IngredientCarousel } from '../components/IngredientCarousel';
import { RegistrationClosed } from '../components/RegistrationClosed';
import { RegistrationForm } from '../components/RegistrationForm';
import { getMyRegistration, saveMyRegistration } from '../services/savedRegistration';

export function RegistrationPage() {
  const navigate = useNavigate();
  // Checked once, on opening, so a form being filled in another tab is never interrupted.
  const [alreadyRegistered] = useState(() => getMyRegistration() !== null);
  const { data: status, error } = useLiveData(getRegistrationStatus);

  // Someone who has registered on this device sees their Chulla number until they choose to come back here.
  if (alreadyRegistered) return <Navigate to={ROUTES.success} replace />;

  return (
    <>
      <FestivalHero isClosed={status?.isOpen === false} />
      <div className="pt-10 sm:pt-12"><IngredientCarousel showPhotos={Boolean(status || error)} /></div>
      <section id="register" aria-labelledby="register-title" className="px-4 pt-12 pb-14 sm:pt-16 sm:pb-20">
        <div className="mx-auto max-w-3xl">
          <h2 id="register-title" className="text-center text-3xl text-maroon sm:text-4xl">Devotee Registration</h2>
          <Ornament className="mt-2 mb-6" />
          {status ? (
            status.isOpen ? (
              <RegistrationForm
                slots={status.slots}
                onRegistered={(registration) => {
                  saveMyRegistration(registration);
                  navigate(ROUTES.success, { replace: true });
                }}
              />
            ) : (
              <RegistrationClosed status={status} />
            )
          ) : (
            <div className="card">
              {error ? <ErrorState message={error} onRetry={() => window.location.reload()} /> : <LoadingPanel label="Checking available slots…" />}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
