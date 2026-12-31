import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import scenePortrait from '@/assets/images/paintings/chulla-scene-tall.webp';
import scene from '@/assets/images/paintings/chulla-scene-wide.webp';
import { Ornament } from '@/components/common/Ornament';

const PARAGRAPHS = [
  'The word ‘Chulla’ means a traditional Indian cooking stove, where food is prepared over a wood fire.',
  'Chulla Festival is a beautiful occasion where devotees come together around these traditional stoves to prepare food with love and devotion for Lord Jagannath.',
  'It is more than just cooking. It is about sharing the joy of serving together, helping one another and offering our time and efforts to the Lord.',
  'With every flame that burns and every dish that is lovingly prepared, devotees get an opportunity to express their devotion and experience the happiness of serving Lord Jagannath together.',
  'Let us come together, cook with love, serve with devotion and make every preparation a beautiful offering to Lord Jagannath.',
];

const PORTRAIT = '(orientation: portrait) and (max-width: 1023px)';
let ready: Promise<unknown> | undefined;

/** Fetches and decodes the painting and fonts ahead of time, so the page opens complete. */
export function preloadAboutFestival() {
  if (!ready) {
    const image = new Image();
    image.src = window.matchMedia(PORTRAIT).matches ? scenePortrait : scene;
    ready = Promise.allSettled([image.decode(), document.fonts.load('500 1rem Mukta'), document.fonts.load('1rem Marcellus')]);
  }
  return ready;
}

/**
 * One painting fills the screen behind the text: portrait on upright phones and tablets,
 * landscape elsewhere. The text scales with the viewport so the page fits without scrolling,
 * but it can still scroll if the reader has enlarged their browser text.
 */
export function AboutFestivalDialog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="about-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto bg-[#fef1ce] text-center text-[#3d2115]"
    >
      <div className="relative isolate flex min-h-full flex-col items-center">
        <picture>
          <source media={PORTRAIT} srcSet={scenePortrait} />
          <img src={scene} alt="" decoding="sync" className="absolute inset-0 -z-10 size-full object-cover object-bottom" />
        </picture>

        {/* A cream wash keeps the text clear, then fades out so the painting shows through below. */}
        <div className="flex w-full flex-col items-center bg-[linear-gradient(rgb(255_246_222/0.84)_calc(100%-8rem),transparent)] pb-14 lg:bg-none lg:pb-0">
          <div className="max-w-2xl px-5 pt-4 text-[clamp(0.8125rem,min(4.4vw,2.2dvh),1.375rem)] leading-[1.5] font-medium sm:px-6 sm:pt-14 sm:leading-[1.6] [@media(min-height:700px)]:leading-[1.62] lg:ml-[2vw] lg:w-[41vw] lg:max-w-none lg:bg-[radial-gradient(closest-side,rgb(254_243_212/0.85)_60%,transparent)] lg:px-0 lg:pt-[4vh] lg:pb-4 lg:text-[clamp(1rem,min(1.3vw,2.5vh),1.75rem)]">
            <div className="relative">
              <button type="button" onClick={onClose} aria-label="Close" className="absolute top-1/2 -left-2.5 grid size-11 -translate-y-1/2 place-items-center text-maroon transition-opacity hover:opacity-60">
                <X size={24} strokeWidth={2} aria-hidden />
              </button>
              <h2 id="about-title" className="text-[1.5em] leading-tight text-maroon sm:text-[1.9em]">What is Chulla Festival?</h2>
            </div>
            <Ornament className="mt-2 sm:mt-3" />
            <div className="mt-3 space-y-[0.45em] sm:mt-5 sm:space-y-[0.7em] text-justify hyphens-auto">
              {PARAGRAPHS.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            </div>
            <p className="mt-[0.45em] font-display sm:mt-[0.7em] text-[1.45em] text-maroon">Jai Jagannath!</p>
          </div>
        </div>
      </div>
    </dialog>
  );
}
