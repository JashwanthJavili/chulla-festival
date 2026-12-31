import { useEffect, useRef } from 'react';
import { CircleCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { buttonStyles } from '@/components/common/Button';
import { ROUTES } from '@/constants/appConstants';
import type { Registration } from '@/types/registration.types';
import { padChullaNumber } from '@/utils/chullaUtils';
import { formatTimeRange } from '@/utils/dateUtils';

export function RegistrationSuccess({ registration }: { registration: Registration }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, []);

  const details = [
    ['Name', registration.devoteeName],
    ['Your slot', formatTimeRange(registration.shiftTiming)],
    ['Prasadam item', registration.prasadamItem],
  ];

  return (
    <div className="mx-auto w-full max-w-xl px-5 py-10 sm:py-14">
      <div className="text-center">
        <CircleCheck size={52} strokeWidth={1.6} className="mx-auto text-success" aria-hidden />
        <h1 ref={heading} tabIndex={-1} className="mt-3 text-maroon text-4xl outline-none sm:text-5xl">Registration Successful!</h1>
        <p className="mt-3 text-lg text-muted">Thank you for participating in the Chulla Festival.</p>
      </div>

      <div className="mt-8 overflow-hidden rounded-2xl border border-line bg-surface shadow-raised">
        <div className="bg-maroon px-6 py-6 text-center text-white">
          <p className="text-lg text-gold-light">Your Chulla number</p>
          <p className="font-display text-8xl leading-none tracking-wide sm:text-9xl">{padChullaNumber(registration.chullaNumber)}</p>
        </div>
        <dl className="grid gap-x-8 px-6 py-3 sm:grid-cols-2 sm:px-9 sm:py-5">
          {details.map(([label, value]) => (
            <div key={label} className="py-3">
              <dt className="text-muted">{label}</dt>
              <dd className="text-xl font-bold wrap-anywhere">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <p className="mt-6 text-center text-muted">Please take a screenshot or note your Chulla number and slot timing.</p>
      <div className="mt-6 text-center">
        <Link to={ROUTES.register} className={buttonStyles('primary', 'lg')}>Back to registration</Link>
      </div>
    </div>
  );
}
