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

const NOTCH = 'absolute top-1/2 size-5 -translate-y-1/2 rounded-full border border-gold/60 bg-canvas';

/** Looks like a paper ticket: a heading, the devotee, a tear line, then the number and time to remember. */
const Ticket = ({ registration }: { registration: SavedRegistration }) => (
  <div className="mt-3 rounded-2xl border border-gold/60 bg-surface sm:mt-6">
    <p className="flex items-center justify-center gap-3 rounded-t-[0.9375rem] bg-maroon py-1.5 font-display text-gold-light sm:py-2.5 sm:text-lg">
      <span aria-hidden className="size-1.5 rotate-45 bg-gold" />
      Chulla Festival
      <span aria-hidden className="size-1.5 rotate-45 bg-gold" />
    </p>
    <dl>
      <div className="grid grid-cols-[auto_1fr] gap-x-2.5 gap-y-0.5 px-5 pt-2.5 pb-1.5 text-left sm:gap-y-1.5 sm:px-7 sm:pt-4 sm:pb-3">
        <dt className="flex justify-between gap-1.5 text-muted">Name <span>:</span></dt>
        <dd className="line-clamp-2 font-semibold wrap-anywhere">{registration.devoteeName}</dd>
        <dt className="flex justify-between gap-1.5 text-muted">Prasadam item <span>:</span></dt>
        <dd className="line-clamp-2 font-semibold wrap-anywhere">{registration.prasadamItem}</dd>
      </div>
      <div aria-hidden className="relative h-5">
        <span className={`${NOTCH} -left-[11px] [clip-path:inset(0_0_0_50%)]`} />
        <span className="absolute inset-x-4 top-1/2 border-t-2 border-dotted border-gold/60" />
        <span className={`${NOTCH} -right-[11px] [clip-path:inset(0_50%_0_0)]`} />
      </div>
      <div className="grid grid-cols-[2fr_3fr] items-start px-3 pt-0.5 pb-2.5 sm:px-5 sm:pt-1.5 sm:pb-4">
        <div>
          <dt className="text-sm text-muted">Chulla number</dt>
          <dd className="text-[2.5rem] leading-none font-bold text-maroon tabular-nums sm:text-5xl">{padChullaNumber(registration.chullaNumber)}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Your selected slot</dt>
          <dd className="text-[1.0625rem] leading-10 font-bold whitespace-nowrap text-maroon sm:text-xl sm:leading-12">{formatTimeRange(registration.shiftTiming)}</dd>
        </div>
      </div>
    </dl>
  </div>
);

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

        <Ticket registration={registration} />

        <p className="mt-3 text-sm leading-snug text-pretty sm:mt-5 sm:text-base">
          Kindly arrive a few minutes before your allotted shift and be ready for your seva. Please bring any additional ingredients you have mentioned during registration.
        </p>
        <Button variant="secondary" onClick={onBack} className="mx-auto mt-3 sm:mt-5">Back to registration</Button>
      </div>
    </div>
  );
}
