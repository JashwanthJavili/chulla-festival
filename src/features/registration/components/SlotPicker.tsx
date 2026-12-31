import { CircleAlert } from 'lucide-react';
import type { ShiftStatistics } from '@/types/shift.types';
import { formatCompactTimeRange } from '@/utils/dateUtils';

interface SlotPickerProps {
  id: string;
  shifts: ShiftStatistics[];
  value: number | null;
  onChange: (shiftNumber: number) => void;
  error?: string;
}

export function SlotPicker({ id, shifts, value, onChange, error }: SlotPickerProps) {
  return (
    <fieldset aria-describedby={error ? `${id}-error` : undefined}>
      <legend className="mb-2.5 font-semibold">Select your slot</legend>
      <div className="grid grid-cols-2 gap-2.5 sm:gap-x-5 sm:gap-y-3">
        {shifts.map((shift, index) => (
          <label
            key={shift.shiftId}
            className={`relative grid min-h-13 cursor-pointer place-items-center rounded-[0.625rem] border bg-white px-1 text-center text-[0.9rem] sm:text-base font-semibold whitespace-nowrap transition duration-200 hover:border-maroon has-checked:border-maroon has-checked:bg-[#fbf0ea] has-checked:text-maroon has-checked:shadow-[0_0_0_0.5px_var(--color-maroon)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gold ${
              error ? 'border-danger' : 'border-line-strong'
            }`}
          >
            <input
              type="radio"
              id={index === 0 ? id : undefined}
              name={id}
              value={shift.shiftNumber}
              checked={value === shift.shiftNumber}
              onChange={() => onChange(shift.shiftNumber)}
              className="sr-only"
            />
            {formatCompactTimeRange(shift)}
          </label>
        ))}
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-3 flex items-start gap-2 rounded-lg bg-danger-soft px-3 py-2.5 font-medium text-danger">
          <CircleAlert size={18} className="mt-0.5 shrink-0" aria-hidden />
          {error}
        </p>
      )}
    </fieldset>
  );
}
