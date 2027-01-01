import { useEffect, useState } from 'react';
import krishnaPrasadam from '@/assets/images/paintings/krishna-prasadam.webp';
import { buttonStyles } from '@/components/common/Button';
import { AboutFestivalDialog, preloadAboutFestival } from './AboutFestivalDialog';

/** The painting blurs and dissolves into the page colour, so it has no bottom edge. */
export function FestivalHero({ isClosed }: { isClosed: boolean }) {
  const [showAbout, setShowAbout] = useState(false);

  useEffect(() => {
    void preloadAboutFestival();
  }, []);

  async function openAbout() {
    await preloadAboutFestival();
    setShowAbout(true);
  }

  return (
    <section className="relative isolate flex h-[min(100svh,165vw)] min-h-[34rem] flex-col items-center justify-between overflow-hidden px-4 pt-[clamp(1.75rem,5svh,3.25rem)] pb-2 text-center sm:h-[min(100svh,68vw)]">
      <div className="absolute inset-x-0 top-0 bottom-[4%] -z-20">
        <img
          src={krishnaPrasadam}
          alt="Painting of Lord Krishna sharing a forest lunch with his cowherd friends beside a lotus pond"
          width={1440}
          height={1920}
          fetchPriority="high"
          className="size-full object-cover sm:object-[50%_33%]"
        />
      </div>
      <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-2/5 bg-[linear-gradient(rgb(35_14_4/0.72),rgb(35_14_4/0.4)_55%,transparent)]" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-[30%] backdrop-blur-md [mask-image:linear-gradient(transparent,black_60%)]" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-[36%] bg-[linear-gradient(transparent,rgb(251_247_240/0.18)_25%,rgb(251_247_240/0.62)_50%,rgb(251_247_240/0.93)_72%,var(--color-canvas)_88%)]" />

      <h1>
        <span className="flex items-center justify-center gap-4 text-xl tracking-[0.14em] text-[#fff3d6] [text-shadow:0_2px_8px_rgb(30_8_0/0.9)] sm:text-3xl">
          <span aria-hidden className="h-px w-8 bg-gold-light sm:w-16" />
          Govinda Yatra’s
          <span aria-hidden className="h-px w-8 bg-gold-light sm:w-16" />
        </span>
        <span className="flame-text mt-1 block text-[min(max(2.9rem,8.5vw),13.2vw,6.75rem)] leading-[1.15]">Chulla Festival</span>
      </h1>

      <div className="flex flex-col items-center gap-3">
        {!isClosed && <a href="#register" className={`${buttonStyles('primary', 'lg')} min-w-52`}>Register Now</a>}
        <button type="button" onClick={openAbout} className="min-h-11 px-3 font-semibold text-maroon underline decoration-gold decoration-1 underline-offset-[5px] transition-colors hover:decoration-maroon">
          What is Chulla Festival?
        </button>
      </div>

      {showAbout && <AboutFestivalDialog onClose={() => setShowAbout(false)} />}
    </section>
  );
}
