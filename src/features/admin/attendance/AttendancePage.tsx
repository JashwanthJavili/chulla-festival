import { useState } from 'react';
import { Search } from 'lucide-react';
import { Alert } from '@/components/common/Alert';
import { EmptyState, ErrorState } from '@/components/common/EmptyState';
import { Figures } from '@/components/common/Figures';
import { LoadingPanel } from '@/components/common/LoadingSpinner';
import { AdminHeader } from '@/components/layout/AdminHeader';
import { getRegistrations, setAttendance } from '@/features/registration/services/registrationService';
import { useLiveData } from '@/hooks/useLiveData';
import { getErrorMessage } from '@/services/errors';
import { getShiftAvailability } from '@/services/shiftService';
import type { Registration } from '@/types/registration.types';
import type { ShiftStatistics } from '@/types/shift.types';
import { formatCompactTimeRange } from '@/utils/dateUtils';
import { filterAndSort, NO_FILTERS } from '../registrations/registrationFilters';
import { AttendanceRow } from './AttendanceRow';

const loadAttendance = async () => {
  const [shifts, registrations] = await Promise.all([getShiftAvailability(), getRegistrations()]);
  return { shifts, registrations };
};

/** The slot running now, or the first one. */
function currentShift(shifts: ShiftStatistics[]) {
  const now = new Date();
  const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  return shifts.find((shift) => shift.startTime <= time && time < shift.endTime) ?? shifts[0];
}

export function AttendancePage() {
  const { data, error, reload } = useLiveData(loadAttendance);
  const [chosen, setChosen] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [waitingOnly, setWaitingOnly] = useState(false);
  const [saving, setSaving] = useState<ReadonlySet<string>>(new Set());
  const [saveError, setSaveError] = useState<string | null>(null);

  async function toggle(registration: Registration) {
    setSaving((current) => new Set(current).add(registration.id));
    setSaveError(null);
    try {
      await setAttendance(registration.id, !registration.attendedAt);
      await reload();
    } catch (cause) {
      setSaveError(getErrorMessage(cause));
    } finally {
      setSaving((current) => new Set([...current].filter((id) => id !== registration.id)));
    }
  }

  if (!data)
    return (
      <>
        <AdminHeader title="Attendance" />
        <div className="card">{error ? <ErrorState message={error} onRetry={reload} /> : <LoadingPanel />}</div>
      </>
    );

  const shift = data.shifts.find((item) => item.shiftNumber === chosen) ?? currentShift(data.shifts);
  if (!shift)
    return (
      <>
        <AdminHeader title="Attendance" />
        <div className="card"><EmptyState title="No slots yet">Add a slot on the Slots page first.</EmptyState></div>
      </>
    );

  const inShift = data.registrations.filter((registration) => registration.shiftNumber === shift.shiftNumber);
  const came = inShift.filter((registration) => registration.attendedAt).length;
  const searching = search.trim() !== '';
  // A search looks through every slot, so volunteers need not know which one the devotee booked.
  const list = filterAndSort(searching ? data.registrations : inShift, { ...NO_FILTERS, search }, { key: 'chullaNumber', direction: 'asc' })
    .filter((registration) => searching || !waitingOnly || !registration.attendedAt || saving.has(registration.id));

  return (
    <>
      <AdminHeader title="Attendance" />
      <div role="group" aria-label="Slot" className="mb-4 grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap">
        {data.shifts.map((item) => (
          <button
            key={item.shiftId}
            type="button"
            aria-pressed={item.shiftNumber === shift.shiftNumber}
            onClick={() => {
              setChosen(item.shiftNumber);
              setSearch('');
            }}
            className="min-h-11 rounded-[0.625rem] border border-line-strong bg-white px-2 text-[0.9rem] font-semibold whitespace-nowrap transition-colors hover:border-maroon aria-pressed:border-maroon aria-pressed:bg-[#fbf0ea] aria-pressed:text-maroon sm:px-5 sm:text-base"
          >
            {formatCompactTimeRange(item)}
          </button>
        ))}
      </div>

      <Figures
        items={[
          { label: 'Registered', value: inShift.length, tone: 'maroon' },
          { label: 'Came', value: came, tone: 'success' },
          { label: 'Not yet', value: inShift.length - came },
          { label: 'Seats left', value: shift.available },
        ]}
      />

      <div className="card mt-4 overflow-hidden">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-line p-3 sm:p-4">
          <div className="relative min-w-60 flex-1">
            <Search size={18} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" aria-hidden />
            <input
              type="search"
              className="control pl-10!"
              placeholder="Search name or mobile number"
              aria-label="Search by name or mobile number"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          {!searching && (
            <label className="flex min-h-11 cursor-pointer items-center gap-2.5 font-medium">
              <input type="checkbox" checked={waitingOnly} onChange={(event) => setWaitingOnly(event.target.checked)} className="size-5 accent-maroon" />
              Show only those yet to come
            </label>
          )}
        </div>
        {saveError && <div className="p-4"><Alert>{saveError}</Alert></div>}
        {list.length === 0 ? (
          <EmptyState title={searching ? 'No devotee found' : inShift.length === 0 ? 'No devotees in this slot' : 'Everyone has come'}>
            {searching ? 'Check the name or mobile number.' : undefined}
          </EmptyState>
        ) : (
          <ul className="divide-y divide-line">
            {list.map((registration) => (
              <AttendanceRow key={registration.id} registration={registration} showSlot={searching} saving={saving.has(registration.id)} onToggle={() => toggle(registration)} />
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
