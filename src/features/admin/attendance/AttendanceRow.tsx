import { Check } from 'lucide-react';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import type { Registration } from '@/types/registration.types';
import { padChullaNumber } from '@/utils/chullaUtils';
import { formatCompactTimeRange, formatTime } from '@/utils/dateUtils';

interface AttendanceRowProps {
  registration: Registration;
  showSlot: boolean;
  saving: boolean;
  onToggle: () => void;
}

export function AttendanceRow({ registration, showSlot, saving, onToggle }: AttendanceRowProps) {
  const { attendedAt } = registration;
  return (
    <li className="flex items-center gap-3 px-3 py-2.5 sm:gap-5 sm:px-5">
      <span className="w-10 shrink-0 text-xl font-bold text-maroon tabular-nums">{padChullaNumber(registration.chullaNumber)}</span>
      <div className="min-w-0 flex-1 sm:grid sm:grid-cols-2 sm:items-center sm:gap-4">
        <p className="truncate font-semibold">{registration.devoteeName}</p>
        <p className="truncate text-[0.95rem] text-muted">
          {showSlot ? formatCompactTimeRange(registration.shiftTiming) : registration.contactNumber}
          {attendedAt && <span className="text-success"> · {formatTime(attendedAt)}</span>}
        </p>
      </div>
      <button
        type="button"
        aria-pressed={Boolean(attendedAt)}
        aria-label={`${registration.devoteeName} came`}
        disabled={saving}
        onClick={onToggle}
        className={`flex min-h-11 w-24 shrink-0 items-center justify-center gap-2 rounded-[0.625rem] border font-semibold transition-colors ${
          attendedAt ? 'border-success bg-success text-white' : 'border-line-strong bg-white text-ink hover:border-success hover:text-success'
        }`}
      >
        {saving ? <LoadingSpinner size={18} /> : <Check size={18} strokeWidth={2.5} className={attendedAt ? '' : 'opacity-35'} aria-hidden />}
        Came
      </button>
    </li>
  );
}
