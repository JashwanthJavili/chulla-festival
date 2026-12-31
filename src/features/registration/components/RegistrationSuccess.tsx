import { useEffect, useRef } from 'react';
import { CircleCheck } from 'lucide-react';
import krishnaPrasadam from '@/assets/images/paintings/krishna-prasadam.webp';
import { Button } from '@/components/common/Button';
import { padChullaNumber } from '@/utils/chullaUtils';
import { formatTimeRange } from '@/utils/dateUtils';
import type { SavedRegistration } from '../services/savedRegistration';

interface RegistrationSuccessProps {
  registration: SavedRegistration;
  onBack: () => void;
}

/** Fits one screen: the painting takes whatever height the details leave, or the left side on wide screens. */
export function RegistrationSuccess({ registration, onBack }: RegistrationSuccessProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="flex min-h-dvh flex-col lg:grid lg:grid-cols-[1.1fr_1fr]">
      <div className="relative min-h-20 flex-1 overflow-hidden">
        <img
          src={krishnaPrasadam}
          alt="Painting of Lord Krishna sharing a forest lunch with his cowherd friends"
          className="absolute inset-0 size-full object-cover object-[50%_44%]"
        />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-2/5 bg-[linear-gradient(transparent,rgb(251_247_240/0.6)_55%,var(--color-canvas)_96%)] lg:hidden" />
        <div aria-hidden className="absolute inset-y-0 right-0 hidden w-1/3 bg-[linear-gradient(to_right,transparent,rgb(251_247_240/0.6)_55%,var(--color-canvas)_98%)] lg:block" />
      </div>

      <div className="mx-auto flex w-full max-w-md flex-col justify-center px-5 pt-1 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center sm:pb-10 lg:py-8">
        <CircleCheck size={36} strokeWidth={1.75} className="mx-auto shrink-0 text-success [@media(max-height:620px)]:hidden" aria-hidden />
        <h1 ref={heading} tabIndex={-1} className="mt-1 text-[clamp(1.45rem,7.2vw,1.75rem)] leading-tight text-maroon outline-none sm:text-4xl">Registration Successful!</h1>
        <p className="mt-1 leading-snug text-balance text-muted">Your participation in the Chulla Festival has been successfully registered.</p>

        <dl className="mt-3 rounded-2xl border border-gold/50 bg-surface px-4 shadow-card sm:mt-6">
          <div className="grid grid-cols-[2fr_3fr] items-center divide-x divide-line py-2.5 sm:py-3.5">
            <div>
              <dt className="text-sm text-muted">Chulla number</dt>
              <dd className="text-[2.75rem] leading-none font-bold text-maroon tabular-nums">{padChullaNumber(registration.chullaNumber)}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Your slot</dt>
              <dd className="py-2 text-[1.0625rem] leading-7 font-bold whitespace-nowrap sm:text-xl">{formatTimeRange(registration.shiftTiming)}</dd>
            </div>
          </div>
          <div className="border-t border-line py-2 sm:py-3">
            <dt className="sr-only">Name</dt>
            <dd className="line-clamp-2 font-semibold wrap-anywhere">{registration.devoteeName}</dd>
            <dt className="sr-only">Prasadam item</dt>
            <dd className="line-clamp-2 text-muted wrap-anywhere">{registration.prasadamItem}</dd>
          </div>
        </dl>

        <p className="mt-3 text-sm leading-snug text-pretty sm:mt-5 sm:text-base">
          Kindly arrive a few minutes before your allotted shift and be ready for your seva. Please bring any additional ingredients you have mentioned during registration.
        </p>
        <Button variant="secondary" onClick={onBack} className="mx-auto mt-3 sm:mt-5">Back to registration</Button>
      </div>
    </div>
  );
}
