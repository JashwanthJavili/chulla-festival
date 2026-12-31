import { Search } from 'lucide-react';
import { Button } from '@/components/common/Button';
import type { ShiftStatistics } from '@/types/shift.types';
import { formatCompactTimeRange } from '@/utils/dateUtils';
import { hasFilters, NO_FILTERS, type RegistrationFilters } from '../registrationFilters';

interface RegistrationFilterBarProps {
  shifts: ShiftStatistics[];
  filters: RegistrationFilters;
  onChange: (filters: RegistrationFilters) => void;
}

export const RegistrationFilterBar = ({ shifts, filters, onChange }: RegistrationFilterBarProps) => (
  <div role="search" className="flex flex-wrap gap-3 border-b border-line p-4">
    <div className="relative min-w-60 flex-1">
      <Search size={18} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" aria-hidden />
      <input
        type="search"
        className="control pl-10!"
        placeholder="Search name or mobile number"
        aria-label="Search by name or mobile number"
        value={filters.search}
        onChange={(event) => onChange({ ...filters, search: event.target.value })}
      />
    </div>
    <select
      className="control w-auto! flex-1 sm:flex-none"
      aria-label="Filter by slot"
      value={filters.shiftNumber}
      onChange={(event) => onChange({ ...filters, shiftNumber: event.target.value })}
    >
      <option value="">All slots</option>
      {shifts.map((shift) => <option key={shift.shiftId} value={shift.shiftNumber}>{formatCompactTimeRange(shift)}</option>)}
    </select>
    <input
      className="control w-32! flex-1 sm:flex-none"
      inputMode="numeric"
      placeholder="Chulla no."
      aria-label="Filter by Chulla number"
      value={filters.chullaNumber}
      onChange={(event) => onChange({ ...filters, chullaNumber: event.target.value.replace(/\D/g, '').slice(0, 3) })}
    />
    {hasFilters(filters) && <Button variant="ghost" onClick={() => onChange(NO_FILTERS)}>Clear filters</Button>}
  </div>
);
