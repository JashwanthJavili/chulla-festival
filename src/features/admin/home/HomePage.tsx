import { ErrorState } from '@/components/common/EmptyState';
import { Figures } from '@/components/common/Figures';
import { LoadingPanel } from '@/components/common/LoadingSpinner';
import { AdminHeader } from '@/components/layout/AdminHeader';
import { getRegistrationStatus } from '@/features/registration/services/registrationService';
import { useLiveData } from '@/hooks/useLiveData';
import { getFestivalConfig } from '@/services/configService';
import { getDashboardStatistics } from '@/services/dashboardService';
import { RegistrationStatus } from './RegistrationStatus';
import { SlotsSection } from './SlotsSection';
import { TestData } from './TestData';

const loadHome = async () => {
  const [stats, config, status] = await Promise.all([getDashboardStatistics(), getFestivalConfig(), getRegistrationStatus()]);
  return { stats, config, status };
};

export function HomePage() {
  const { data, error, reload } = useLiveData(loadHome);

  return (
    <>
      <AdminHeader title="Home" />
      {!data ? (
        <div className="card">{error ? <ErrorState message={error} onRetry={reload} /> : <LoadingPanel />}</div>
      ) : (
        <>
          <Figures
            items={[
              { label: 'Registered', value: data.stats.registeredChullas, tone: 'maroon' },
              { label: 'Seats left', value: data.stats.availableChullas },
              { label: 'Came', value: data.stats.attended, tone: 'success' },
            ]}
          />
          <RegistrationStatus switchedOn={data.config.registrationOpen} status={data.status} />
          <SlotsSection slots={data.stats.shifts} />
          <TestData />
        </>
      )}
    </>
  );
}
