import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type { ExcuseItem } from '../../data/excuses';
import { ExcuseVisual } from './ExcuseVisuals';

type Props = {
  items: readonly ExcuseItem[];
  reduceMotion: boolean;
};

const SWIPE_THRESHOLD_PX = 56;
const DIR_LOCK_PX = 10;

export default function ExcusesMobileCarousel({ items, reduceMotion }: Props) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [playStamp, setPlayStamp] = useState(0);

  const pointerIdRef = useRef<number | null>(null);
  const startXRef = useRef(0);
  const startYRef = useRef(0);
  const dragXRef = useRef(0);
  const lockRef = useRef<'h' | 'v' | null>(null);

  const count = items.length;
  const active = items[index] ?? items[0];

  const goTo = useCallback(
    (next: number) => {
      if (!count) return;
      const clamped = ((next % count) + count) % count;
      setIndex((prev) => {
        if (prev === clamped) return prev;
        return clamped;
      });
    },
    [count],
  );

  useEffect(() => {
    setPlayStamp((s) => s + 1);
  }, [index]);

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      goTo(index + 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goTo(index - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      goTo(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      goTo(count - 1);
    }
  };

  const endDrag = (commit: boolean) => {
    const dx = dragXRef.current;
    setDragging(false);
    setDragX(0);
    dragXRef.current = 0;
    lockRef.current = null;
    pointerIdRef.current = null;

    if (!commit || reduceMotion) return;
    if (dx <= -SWIPE_THRESHOLD_PX) goTo(index + 1);
    else if (dx >= SWIPE_THRESHOLD_PX) goTo(index - 1);
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    if ((event.target as HTMLElement | null)?.closest?.('[data-excuse-no-swipe]')) return;

    pointerIdRef.current = event.pointerId;
    startXRef.current = event.clientX;
    startYRef.current = event.clientY;
    dragXRef.current = 0;
    lockRef.current = null;
    setDragX(0);
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== event.pointerId) return;

    const dx = event.clientX - startXRef.current;
    const dy = event.clientY - startYRef.current;

    if (!lockRef.current) {
      if (Math.abs(dx) < DIR_LOCK_PX && Math.abs(dy) < DIR_LOCK_PX) return;
      lockRef.current = Math.abs(dx) > Math.abs(dy) ? 'h' : 'v';
      if (lockRef.current === 'v') {
        try {
          event.currentTarget.releasePointerCapture(event.pointerId);
        } catch {
          /* already released */
        }
        endDrag(false);
        return;
      }
    }

    if (lockRef.current !== 'h') return;

    event.preventDefault();
    // Resist drag at ends
    let next = dx;
    if ((index === 0 && dx > 0) || (index === count - 1 && dx < 0)) {
      next = dx * 0.35;
    }
    dragXRef.current = next;
    setDragX(next);
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== event.pointerId) return;
    const wasHorizontal = lockRef.current === 'h';
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      /* already released */
    }
    endDrag(wasHorizontal);
  };

  useEffect(() => {
    // Reset drag if items change
    setDragX(0);
    dragXRef.current = 0;
  }, [items]);

  if (!active || !count) return null;

  const slideLabel = `${String(index + 1).padStart(2, '0')} / ${String(count).padStart(2, '0')}`;

  return (
    <div className="excuses-mobile text-white">
      <p className="font-body text-[0.6875rem] font-medium tracking-[0.18em] text-ice uppercase md:text-[0.75rem] md:tracking-[0.2em]">
        The ØVERR1DE approach
      </p>
      <h2
        id="excuses-heading"
        className="mt-3 font-display-section text-[clamp(2.15rem,9vw,3.25rem)] leading-[0.94] text-white"
      >
        <span className="block">OVERRIDE YOUR</span>
        <span className="mt-1 block">EXCUSES.</span>
      </h2>

      <div
        className="mt-7 outline-none md:mt-8"
        role="region"
        aria-roledescription="carousel"
        aria-label="Common roadblocks"
        tabIndex={0}
        onKeyDown={onKeyDown}
      >
        <div
          ref={viewportRef}
          className="excuses-mobile-viewport relative touch-pan-y overflow-hidden"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <div
            className="flex will-change-transform"
            style={{
              transform: `translate3d(calc(${-index * 100}% + ${dragX}px), 0, 0)`,
              transition:
                dragging || reduceMotion
                  ? 'none'
                  : 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {items.map((item, i) => {
              const isActive = i === index;
              return (
                <div
                  key={item.id}
                  className="excuses-mobile-slide w-full shrink-0"
                  role="group"
                  aria-roledescription="slide"
                  aria-label={`${item.number}: ${item.excuse}`}
                  aria-hidden={!isActive}
                >
                  <p className="font-body text-[0.6875rem] font-medium tracking-[0.16em] text-white/40 tabular-nums uppercase">
                    {String(i + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
                  </p>
                  <p className="mt-3 font-functional text-[1.125rem] leading-snug text-white/80 md:text-[1.25rem]">
                    “{item.excuse}”
                  </p>

                  <div className="excuses-mobile-visual mt-5 min-h-[22.5rem] md:mt-6 md:min-h-[26rem]">
                    <ExcuseVisual
                      visual={item.visual}
                      playKey={
                        isActive ? `${item.id}-${playStamp}` : `${item.id}-idle`
                      }
                      reduceMotion={reduceMotion || !isActive}
                    />
                  </div>

                  <div className="mt-5 text-center md:mt-6">
                    <h3 className="font-display text-[1.0625rem] leading-none tracking-[-0.02em] text-white uppercase md:text-[1.1875rem]">
                      {item.headline}
                    </h3>
                    <p className="mx-auto mt-2.5 max-w-[20rem] font-body text-[0.9375rem] leading-[1.55] text-white/55 md:text-[1rem]">
                      {item.support}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-7 flex items-center justify-between gap-4 md:mt-8">
          <button
            type="button"
            className="excuse-mobile-nav inline-flex size-11 items-center justify-center border border-white/15 text-white transition-colors duration-200 hover:border-white/35 hover:text-ice focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice disabled:opacity-30"
            aria-label="Previous roadblock"
            disabled={index === 0}
            onClick={() => goTo(index - 1)}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M13 8H3M7 4L3 8l4 4"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="square"
                strokeLinejoin="miter"
              />
            </svg>
          </button>

          <div className="flex items-center gap-2" role="tablist" aria-label="Slide pagination">
            {items.map((item, i) => {
              const selected = i === index;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-label={`Show roadblock ${item.number}`}
                  className={`h-1.5 rounded-full transition-[width,background-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    selected ? 'w-6 bg-ice' : 'w-1.5 bg-white/25 hover:bg-white/45'
                  }`}
                  onClick={() => goTo(i)}
                />
              );
            })}
          </div>

          <button
            type="button"
            className="excuse-mobile-nav inline-flex size-11 items-center justify-center border border-white/15 text-white transition-colors duration-200 hover:border-white/35 hover:text-ice focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice disabled:opacity-30"
            aria-label="Next roadblock"
            disabled={index === count - 1}
            onClick={() => goTo(index + 1)}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M3 8h10M9 4l4 4-4 4"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="square"
                strokeLinejoin="miter"
              />
            </svg>
          </button>
        </div>

        <p className="sr-only" aria-live="polite">
          {slideLabel}. {active.excuse}
        </p>
      </div>

      <p className="mt-8 text-center font-body text-[0.6875rem] font-medium tracking-[0.2em] text-white/40 uppercase md:mt-9 md:text-[0.75rem]">
        Swipe your excuses away.
      </p>

      <div className="mt-5 md:mt-6">
        <a
          href="/apply/"
          className="group btn-ice-fill inline-flex w-full items-center justify-center gap-3 rounded-sm bg-ice px-7 py-3.5 font-body text-[0.8125rem] font-semibold tracking-[0.04em] text-obsidian uppercase sm:w-auto"
        >
          <span className="btn-ice-fill__label inline-flex items-center gap-3">
            Start your transformation
            <span className="btn-arrow" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path
                  d="M3 8h10M9 4l4 4-4 4"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="square"
                  strokeLinejoin="miter"
                />
              </svg>
            </span>
          </span>
        </a>
      </div>

      <style>{`
        .excuses-mobile-visual .excuse-stage {
          min-height: 22.5rem !important;
        }
        @media (min-width: 768px) {
          .excuses-mobile-visual .excuse-stage {
            min-height: 26rem !important;
          }
        }

        /* Seamless — no framed card on mobile */
        .excuses-mobile-visual .excuse-stage {
          background-color: transparent;
        }

        /* Solution copy is rendered outside the visual on mobile */
        .excuses-mobile-visual .excuse-dial-copy,
        .excuses-mobile-visual .excuse-habit-copy,
        .excuses-mobile-visual .excuse-nutrition-copy,
        .excuses-mobile-visual .excuse-system-copy,
        .excuses-mobile-visual .excuse-nav-copy {
          display: none !important;
        }

        .excuses-mobile-visual .excuse-habit-legend {
          margin-top: 0.75rem;
        }

        .excuses-mobile-viewport {
          cursor: grab;
          touch-action: pan-y;
        }
        .excuses-mobile-viewport:active {
          cursor: grabbing;
        }

        [data-excuse-no-swipe] {
          touch-action: manipulation;
        }
      `}</style>
    </div>
  );
}
