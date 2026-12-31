import type { Registration } from '@/types/registration.types';
import { padChullaNumber } from '@/utils/chullaUtils';
import { formatDateTime, formatTime, formatTimeRange } from '@/utils/dateUtils';

export function RegistrationDetails({ registration }: { registration: Registration }) {
  const rows = [
    ['Name', registration.devoteeName],
    ['Mobile number', <a key="tel" href={`tel:+91${registration.contactNumber}`} className="text-maroon underline underline-offset-4">{registration.contactNumber}</a>],
    ['Prasadam item', registration.prasadamItem],
    ['Additional ingredients', registration.additionalIngredients.join(', ') || 'None'],
    ['Registered on', formatDateTime(registration.createdAt)],
    ['Attendance', registration.attendedAt ? `Came at ${formatTime(registration.attendedAt)}` : 'Not yet'],
  ] as const;

  return (
    <>
      <div className="mb-4 flex items-center gap-5 rounded-xl bg-cream p-4">
        <span className="font-display text-5xl leading-none text-maroon">{padChullaNumber(registration.chullaNumber)}</span>
        <span className="text-lg font-semibold">{formatTimeRange(registration.shiftTiming)}</span>
      </div>
      <dl className="divide-y divide-line">
        {rows.map(([label, value]) => (
          <div key={label} className="grid gap-x-4 py-2.5 sm:grid-cols-[11rem_1fr]">
            <dt className="text-muted">{label}</dt>
            <dd className="font-semibold wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
