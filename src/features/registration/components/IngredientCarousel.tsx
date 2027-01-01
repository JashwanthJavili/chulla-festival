import { useEffect, useRef, type PointerEvent } from 'react';
import { Ornament } from '@/components/common/Ornament';
import { INGREDIENT_CATEGORIES } from '@/constants/ingredientCategories';

const PIXELS_PER_SECOND = 38;
const RESUME_AFTER_MS = 1500;
const COPIES = [0, 1, 2];

/**
 * Photos drift by on their own and can be swiped, dragged or scrolled at any time.
 * `showPhotos` lets the form load first on a slow connection.
 * The list is rendered three times and starts on the middle copy, so it can be swiped both ways without an end.
 */
export function IngredientCarousel({ showPhotos }: { showPhotos: boolean }) {
  const track = useRef<HTMLDivElement>(null);
  const holdUntil = useRef(0);
  const drag = useRef<{ x: number; scroll: number } | null>(null);

  const hold = (duration = RESUME_AFTER_MS) => {
    holdUntil.current = performance.now() + duration;
  };

  useEffect(() => {
    const element = track.current;
    if (!element) return;
    const loop = () => element.scrollWidth / COPIES.length;
    element.scrollLeft = loop();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    let previous = performance.now();
    let position = element.scrollLeft;

    const step = (now: number) => {
      const elapsed = Math.min(now - previous, 50);
      previous = now;
      if (now < holdUntil.current) {
        position = element.scrollLeft;
      } else {
        position += (elapsed / 1000) * PIXELS_PER_SECOND;
        position = loop() + (position % loop());
        element.scrollLeft = position;
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, []);

  // Touch and trackpad scrolling are native; only a mouse needs help to drag.
  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'mouse') return;
    hold(Infinity);
    drag.current = { x: event.clientX, scroll: event.currentTarget.scrollLeft };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (drag.current) event.currentTarget.scrollLeft = drag.current.scroll - (event.clientX - drag.current.x);
  }
  function release() {
    if (!drag.current) return;
    drag.current = null;
    hold();
  }

  return (
    <section id="ingredients" aria-labelledby="ingredients-title">
      <h2 id="ingredients-title" className="px-5 text-center text-3xl text-maroon sm:text-4xl">Ingredients Provided</h2>
      <Ornament className="mt-2" />
      <div
        ref={track}
        role="region"
        aria-label="Ingredient photos"
        tabIndex={0}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={release}
        onPointerCancel={release}
        onTouchStart={() => hold(Infinity)}
        onTouchEnd={() => hold()}
        onTouchCancel={() => hold()}
        // A flick keeps gliding after the finger lifts; wait until it settles.
        onScroll={() => performance.now() < holdUntil.current && holdUntil.current !== Infinity && hold()}
        onWheel={() => hold()}
        onKeyDown={() => hold()}
        className="no-scrollbar mt-4 flex cursor-grab touch-pan-x touch-pan-y overflow-x-auto py-2 select-none active:cursor-grabbing"
      >
        {COPIES.map((copy) => (
          <ul key={copy} aria-hidden={copy !== 1 || undefined} className="flex shrink-0">
            {INGREDIENT_CATEGORIES.map((category) => (
              <li key={category.id} className="pr-4 sm:pr-5">
                <img
                  src={showPhotos ? category.image : undefined}
                  alt={copy === 1 ? `${category.name}: ${category.items.join(', ')}` : ''}
                  width={800}
                  height={600}
                  draggable={false}
                  className="aspect-4/3 w-64 max-w-none rounded-xl border border-line bg-cream object-cover text-transparent shadow-card sm:w-80"
                />
              </li>
            ))}
          </ul>
        ))}
      </div>
      <p className="mt-2 px-3 text-center text-[clamp(0.75rem,3.2vw,0.875rem)] leading-snug text-muted sm:px-5 sm:text-base">
        The Yatra team will provide the above-mentioned ingredients in limited quantities per Chulla. Devotees are
        requested to bring any additional ingredients required for their prasadam preparation.
      </p>
    </section>
  );
}
