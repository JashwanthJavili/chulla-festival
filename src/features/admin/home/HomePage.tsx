import { ErrorState } from '@/components/common/EmptyState';
import { Figures } from '@/components/common/Figures';
import { LoadingPanel } from '@/components/common/LoadingSpinner';
import { AdminHeader } from '@/components/layout/AdminHeader';
import { useLiveData } from '@/hooks/useLiveData';
import { getHome } from '@/services/festivalData';
import { RegistrationStatus } from './RegistrationStatus';
import { SlotsSection } from './SlotsSection';

export function HomePage() {
  const { data, error, reload } = useLiveData(getHome);

  return (
    <>
      <AdminHeader title="Home" />
      {!data ? (
        <div className="card">{error ? <ErrorState message={error} onRetry={reload} /> : <LoadingPanel />}</div>
      ) : (
        <>
          <Figures
            items={[
              { label: 'Registered', value: data.statistics.registeredChullas, tone: 'maroon' },
              { label: 'Seats left', value: data.statistics.availableChullas },
              { label: 'Came', value: data.statistics.attended, tone: 'success' },
            ]}
          />
          <RegistrationStatus switchedOn={data.registrationOpen} status={data.status} />
          <SlotsSection slots={data.statistics.slots} />
        </>
      )}
    </>
  );
}
