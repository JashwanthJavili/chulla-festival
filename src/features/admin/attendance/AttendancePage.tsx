import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { Alert } from '@/components/common/Alert';
import { EmptyState, ErrorState } from '@/components/common/EmptyState';
import { Figures } from '@/components/common/Figures';
import { LoadingPanel } from '@/components/common/LoadingSpinner';
import { AdminHeader } from '@/components/layout/AdminHeader';
import { useLiveData } from '@/hooks/useLiveData';
import { getErrorMessage } from '@/domain/errors';
import { setAttendance } from '@/services/festivalActions';
import { getRegistrationList } from '@/services/festivalData';
import type { Registration } from '@/types/registration.types';
import type { SlotStatistics } from '@/types/slot.types';
import { formatCompactTimeRange } from '@/utils/dateUtils';
import { filterAndSort, NO_FILTERS } from '../registrations/registrationFilters';
import { AttendanceRow } from './AttendanceRow';

/** The slot running now, or the first one. */
function currentSlot(slots: SlotStatistics[]) {
  const now = new Date();
  const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  return slots.find((slot) => slot.startTime <= time && time < slot.endTime) ?? slots[0];
}

export function AttendancePage() {
  const { data, error, reload } = useLiveData(getRegistrationList);
  const [chosen, setChosen] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [waitingOnly, setWaitingOnly] = useState(false);
  /** Ticks on their way to the database: registration ID → whether the devotee came. */
  const [saving, setSaving] = useState<ReadonlyMap<string, boolean>>(new Map());
  const [saveError, setSaveError] = useState<string | null>(null);

  // A tick is finished once it shows in the data, which arrives just after the server has replied.
  useEffect(() => {
    setSaving((current) => {
      const unfinished = [...current].filter(([id, came]) =>
        data?.registrations.some((registration) => registration.id === id && Boolean(registration.attendedAt) !== came));
      return unfinished.length === current.size ? current : new Map(unfinished);
    });
  }, [data]);

  async function toggle({ id, attendedAt }: Registration) {
    const came = !attendedAt;
    setSaving((current) => new Map(current).set(id, came));
    setSaveError(null);
    try {
      await setAttendance(id, came);
    } catch (cause) {
      setSaveError(getErrorMessage(cause));
      setSaving((current) => new Map([...current].filter(([other]) => other !== id)));
    }
  }

  if (!data)
    return (
      <>
        <AdminHeader title="Attendance" />
        <div className="card">{error ? <ErrorState message={error} onRetry={reload} /> : <LoadingPanel />}</div>
      </>
    );

  const slot = data.slots.find((item) => item.slotNumber === chosen) ?? currentSlot(data.slots);
  if (!slot)
    return (
      <>
        <AdminHeader title="Attendance" />
        <div className="card"><EmptyState title="No slots yet">Add a slot on the Home page first.</EmptyState></div>
      </>
    );

  const inSlot = data.registrations.filter((registration) => registration.slotNumber === slot.slotNumber);
  const came = inSlot.filter((registration) => registration.attendedAt).length;
  const searching = search.trim() !== '';
  // A search looks through every slot, so volunteers need not know which one the devotee booked.
  const list = filterAndSort(searching ? data.registrations : inSlot, { ...NO_FILTERS, search }, { key: 'chullaNumber', direction: 'asc' })
    .filter((registration) => searching || !waitingOnly || !registration.attendedAt || saving.has(registration.id));

  return (
    <>
      <AdminHeader title="Attendance" />
      <div role="group" aria-label="Slot" className="mb-4 grid grid-cols-[repeat(auto-fill,minmax(max(7.3rem,40%),1fr))] gap-2.5 sm:flex sm:flex-wrap">
        {data.slots.map((item) => (
          <button
            key={item.slotId}
            type="button"
            aria-pressed={item.slotNumber === slot.slotNumber}
            onClick={() => {
              setChosen(item.slotNumber);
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
          { label: 'Registered', value: inSlot.length, tone: 'maroon' },
          { label: 'Came', value: came, tone: 'success' },
          { label: 'Not yet', value: inSlot.length - came },
          { label: 'Seats left', value: slot.available },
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
          <EmptyState title={searching ? 'No devotee found' : inSlot.length === 0 ? 'No devotees in this slot' : 'Everyone has come'}>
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
