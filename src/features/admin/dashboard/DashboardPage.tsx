import { Link } from 'react-router-dom';
import { ErrorState } from '@/components/common/EmptyState';
import { Figures } from '@/components/common/Figures';
import { LoadingPanel } from '@/components/common/LoadingSpinner';
import { ProgressBar } from '@/components/common/ProgressBar';
import { AdminHeader } from '@/components/layout/AdminHeader';
import { ROUTES } from '@/constants/appConstants';
import { useLiveData } from '@/hooks/useLiveData';
import { getDashboardStatistics } from '@/services/dashboardService';
import { formatTimeRange } from '@/utils/dateUtils';

export function DashboardPage() {
  const { data: stats, error, reload } = useLiveData(getDashboardStatistics);

  return (
    <>
      <AdminHeader title="Home" />
      {!stats ? (
        <div className="card">{error ? <ErrorState message={error} onRetry={reload} /> : <LoadingPanel />}</div>
      ) : (
        <>
          <Figures
            items={[
              { label: 'Registered', value: stats.registeredChullas, tone: 'maroon' },
              { label: 'Seats left', value: stats.availableChullas },
              { label: 'Came', value: stats.attended, tone: 'success' },
            ]}
          />
          <section aria-labelledby="slots-title" className="card mt-5 px-5 pt-5 pb-1 sm:px-7">
            <div className="flex items-center justify-between gap-4">
              <h2 id="slots-title" className="text-2xl text-maroon">Slots</h2>
              <Link to={ROUTES.slots} className="py-2 font-semibold text-maroon underline decoration-gold underline-offset-4">Manage slots</Link>
            </div>
            <ul className="divide-y divide-line">
              {stats.shifts.map((shift) => (
                <li key={shift.shiftId} className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 py-4 lg:grid-cols-[12rem_1fr_9rem_7rem]">
                  <span className="text-lg font-semibold">{formatTimeRange(shift)}</span>
                  <span className="order-last col-span-2 lg:order-none lg:col-span-1">
                    <ProgressBar value={shift.occupancyPercentage} label={`${formatTimeRange(shift)} registered`} />
                  </span>
                  <span className="text-right tabular-nums"><b>{shift.registered}</b> of {shift.capacity}<span className="max-sm:hidden"> registered</span></span>
                  <span className="hidden text-right text-success tabular-nums lg:block"><b>{shift.attended}</b> came</span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </>
  );
}
