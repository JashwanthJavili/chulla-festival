import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import type { Registration } from '@/types/registration.types';
import { padChullaNumber } from '@/utils/chullaUtils';
import { formatDate, formatTimeRange } from '@/utils/dateUtils';
import type { SortKey, SortState } from '../registrationFilters';
import { RegistrationActions, type RegistrationAction } from './RegistrationActions';

interface RegistrationTableProps {
  registrations: Registration[];
  sort: SortState;
  onSort: (key: SortKey) => void;
  onAction: (action: RegistrationAction, registration: Registration) => void;
}

const COLUMNS: { label: string; sortKey?: SortKey }[] = [
  { label: 'Chulla', sortKey: 'chullaNumber' },
  { label: 'Name', sortKey: 'devoteeName' },
  { label: 'Mobile number' },
  { label: 'Prasadam item', sortKey: 'prasadamItem' },
  { label: 'Additional ingredients' },
  { label: 'Slot' },
  { label: 'Registered', sortKey: 'createdAt' },
  { label: 'Actions' },
];

const ChullaNumber = ({ value }: { value: number }) => (
  <span className="inline-block w-10 text-lg font-bold text-maroon tabular-nums">{padChullaNumber(value)}</span>
);

/** A table on wide screens and a list of cards on narrow ones. */
export const RegistrationTable = ({ registrations, sort, onSort, onAction }: RegistrationTableProps) => (
  <>
    <div className="hidden overflow-x-auto lg:block">
      <table className="w-full text-left text-[0.9375rem]">
        <thead className="border-b border-line bg-cream/70">
          <tr>
            {COLUMNS.map(({ label, sortKey }) => {
              const active = sortKey === sort.key;
              const Icon = !active ? ArrowUpDown : sort.direction === 'asc' ? ArrowUp : ArrowDown;
              return (
                <th
                  key={label}
                  scope="col"
                  aria-sort={active ? (sort.direction === 'asc' ? 'ascending' : 'descending') : undefined}
                  className="px-2.5 py-3 font-semibold whitespace-nowrap first:pl-5 last:sticky last:right-0 last:bg-[#f7f0e4]"
                >
                  {sortKey ? (
                    <button type="button" onClick={() => onSort(sortKey)} className="inline-flex items-center gap-1.5 rounded hover:text-maroon">
                      {label}
                      <Icon size={14} className={active ? 'text-maroon' : 'text-line-strong'} aria-hidden />
                    </button>
                  ) : label}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {registrations.map((registration) => (
            <tr key={registration.id} className="transition-colors hover:bg-cream/40">
              <td className="py-2.5 pr-3 pl-5"><ChullaNumber value={registration.chullaNumber} /></td>
              <td className="max-w-44 truncate px-2.5 font-semibold" title={registration.devoteeName}>{registration.devoteeName}</td>
              <td className="px-2.5 tabular-nums">{registration.contactNumber}</td>
              <td className="max-w-40 truncate px-2.5" title={registration.prasadamItem}>{registration.prasadamItem}</td>
              <td className="max-w-36 truncate px-2.5 text-muted" title={registration.additionalIngredients.join(', ')}>
                {registration.additionalIngredients.join(', ') || 'None'}
              </td>
              <td className="px-2.5 whitespace-nowrap">{formatTimeRange(registration.shiftTiming)}</td>
              <td className="px-2.5 whitespace-nowrap">{formatDate(registration.createdAt)}</td>
              <td className="sticky right-0 border-l border-line bg-surface px-1"><RegistrationActions registration={registration} onAction={onAction} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>

    <ul className="divide-y divide-line lg:hidden">
      {registrations.map((registration) => (
        <li key={registration.id} className="p-4">
          <div className="flex items-start gap-3.5">
            <ChullaNumber value={registration.chullaNumber} />
            <div className="min-w-0 flex-1">
              <p className="font-bold wrap-anywhere">{registration.devoteeName}</p>
              <p className="wrap-anywhere">{registration.prasadamItem}</p>
              <p className="text-muted">{registration.contactNumber}</p>
              <p className="text-muted">{formatTimeRange(registration.shiftTiming)}</p>
            </div>
          </div>
          <div className="mt-1.5 flex justify-end"><RegistrationActions registration={registration} onAction={onAction} /></div>
        </li>
      ))}
    </ul>
  </>
);
