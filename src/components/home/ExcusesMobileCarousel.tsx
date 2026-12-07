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

type AxisLock = 'h' | 'v' | null;
type InputMode = 'touch' | 'mouse' | null;

export default function ExcusesMobileCarousel({ items, reduceMotion }: Props) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [playStamp, setPlayStamp] = useState(0);

  const pointerIdRef = useRef<number | null>(null);
  const touchIdRef = useRef<number | null>(null);
  const inputModeRef = useRef<InputMode>(null);
  const startXRef = useRef(0);
  const startYRef = useRef(0);
  const dragXRef = useRef(0);
  const lockRef = useRef<AxisLock>(null);
  const indexRef = useRef(0);
  const countRef = useRef(0);
  const goToRef = useRef<(next: number) => void>(() => {});
  const detachMouseListeners = useRef<(() => void) | null>(null);

  const count = items.length;
  const active = items[index] ?? items[0];

  const goTo = useCallback(
    (next: number) => {
      if (!count) return;
      // Hard first/last boundaries — no wrap.
      const clamped = Math.max(0, Math.min(count - 1, next));
      setIndex((prev) => (prev === clamped ? prev : clamped));
    },
    [count],
  );

  useEffect(() => {
    indexRef.current = index;
  }, [index]);

  useEffect(() => {
    countRef.current = count;
  }, [count]);

  useEffect(() => {
    goToRef.current = goTo;
  }, [goTo]);

  useEffect(() => {
    setPlayStamp((s) => s + 1);
  }, [index]);

  useEffect(() => {
    setDragX(0);
    dragXRef.current = 0;
  }, [items]);

  useEffect(() => {
    return () => {
      detachMouseListeners.current?.();
    };
  }, []);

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

  const applyHorizontalDrag = (dx: number) => {
    const current = indexRef.current;
    const total = countRef.current;
    let next = dx;
    if ((current === 0 && dx > 0) || (current === total - 1 && dx < 0)) {
      next = dx * 0.35;
    }
    dragXRef.current = next;
    setDragX(next);
  };

  const finishHorizontal = (releaseX: number, cancelled: boolean) => {
    const current = indexRef.current;
    const total = countRef.current;

    lockRef.current = null;
    pointerIdRef.current = null;
    touchIdRef.current = null;
    inputModeRef.current = null;
    setDragging(false);

    if (cancelled) {
      dragXRef.current = 0;
      setDragX(0);
      return;
    }

    if (Math.abs(releaseX) >= SWIPE_THRESHOLD_PX) {
      if (releaseX <= -SWIPE_THRESHOLD_PX && current < total - 1) {
        dragXRef.current = 0;
        setDragX(0);
        goToRef.current(current + 1);
        return;
      }
      if (releaseX >= SWIPE_THRESHOLD_PX && current > 0) {
        dragXRef.current = 0;
        setDragX(0);
        goToRef.current(current - 1);
        return;
      }
    }

    // Below threshold or at boundary — spring back.
    dragXRef.current = 0;
    setDragX(0);
  };

  const isNoSwipeTarget = (target: EventTarget | null) =>
    target instanceof Element &&
    Boolean(target.closest('[data-excuse-no-swipe], button, a, input, label'));

  /**
   * Native TouchEvents — same iOS Safari pattern as PhilosophyResults.
   * PointerEvents alone are cancelled during scroll arbitration before axis lock.
   */
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const beginTouch = (event: TouchEvent) => {
      if (inputModeRef.current === 'mouse') return;
      if (event.touches.length !== 1) return;
      const touch = event.touches[0];
      if (!touch || isNoSwipeTarget(event.target)) return;

      inputModeRef.current = 'touch';
      touchIdRef.current = touch.identifier;
      startXRef.current = touch.clientX;
      startYRef.current = touch.clientY;
      lockRef.current = null;
      dragXRef.current = 0;
      setDragX(0);
      setDragging(false);
    };

    const moveTouch = (event: TouchEvent) => {
      if (inputModeRef.current !== 'touch' || touchIdRef.current === null) return;
      const touch = [...event.touches].find((item) => item.identifier === touchIdRef.current);
      if (!touch) return;

      const dx = touch.clientX - startXRef.current;
      const dy = touch.clientY - startYRef.current;

      if (!lockRef.current) {
        if (Math.abs(dx) < DIR_LOCK_PX && Math.abs(dy) < DIR_LOCK_PX) return;
        lockRef.current = Math.abs(dx) > Math.abs(dy) ? 'h' : 'v';

        if (lockRef.current === 'v') {
          // Yield immediately so Safari can scroll the page.
          touchIdRef.current = null;
          inputModeRef.current = null;
          lockRef.current = null;
          dragXRef.current = 0;
          setDragging(false);
          setDragX(0);
          return;
        }

        setDragging(true);
      }

      if (lockRef.current !== 'h') return;

      if (event.cancelable) event.preventDefault();
      applyHorizontalDrag(dx);
    };

    const endTouch = (event: TouchEvent, cancelled: boolean) => {
      if (inputModeRef.current !== 'touch' || touchIdRef.current === null) return;

      const ended =
        [...event.changedTouches].find((item) => item.identifier === touchIdRef.current) ?? null;
      const dx = ended ? ended.clientX - startXRef.current : dragXRef.current;
      const locked = lockRef.current;
      const releaseX = dragXRef.current || dx;

      if (locked === 'h') {
        finishHorizontal(releaseX, cancelled);
        return;
      }

      touchIdRef.current = null;
      inputModeRef.current = null;
      lockRef.current = null;
      dragXRef.current = 0;
      setDragging(false);
      setDragX(0);
    };

    const onTouchEnd = (event: TouchEvent) => endTouch(event, false);
    const onTouchCancel = (event: TouchEvent) => endTouch(event, true);

    viewport.addEventListener('touchstart', beginTouch, { passive: true });
    // Critical for iOS: non-passive so preventDefault can claim horizontal swipes.
    viewport.addEventListener('touchmove', moveTouch, { passive: false });
    viewport.addEventListener('touchend', onTouchEnd, { passive: true });
    viewport.addEventListener('touchcancel', onTouchCancel, { passive: true });

    return () => {
      viewport.removeEventListener('touchstart', beginTouch);
      viewport.removeEventListener('touchmove', moveTouch);
      viewport.removeEventListener('touchend', onTouchEnd);
      viewport.removeEventListener('touchcancel', onTouchCancel);
    };
  }, []);

  /** Mouse / trackpad only — touch is owned by native TouchEvents above. */
  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    if (inputModeRef.current === 'touch') return;
    if (isNoSwipeTarget(event.target)) return;

    inputModeRef.current = 'mouse';
    pointerIdRef.current = event.pointerId;
    startXRef.current = event.clientX;
    startYRef.current = event.clientY;
    lockRef.current = null;
    dragXRef.current = 0;
    setDragX(0);
    setDragging(false);

    detachMouseListeners.current?.();

    const handleMove = (moveEvent: PointerEvent) => {
      if (pointerIdRef.current !== moveEvent.pointerId) return;

      const dx = moveEvent.clientX - startXRef.current;
      const dy = moveEvent.clientY - startYRef.current;

      if (!lockRef.current) {
        if (Math.abs(dx) < DIR_LOCK_PX && Math.abs(dy) < DIR_LOCK_PX) return;
        lockRef.current = Math.abs(dx) > Math.abs(dy) ? 'h' : 'v';

        if (lockRef.current === 'v') {
          pointerIdRef.current = null;
          inputModeRef.current = null;
          lockRef.current = null;
          dragXRef.current = 0;
          setDragging(false);
          setDragX(0);
          detachMouseListeners.current?.();
          detachMouseListeners.current = null;
          return;
        }

        setDragging(true);
      }

      if (lockRef.current !== 'h') return;
      if (moveEvent.cancelable) moveEvent.preventDefault();
      applyHorizontalDrag(dx);
    };

    const handleEnd = (endEvent: PointerEvent) => {
      if (pointerIdRef.current !== endEvent.pointerId) return;
      const locked = lockRef.current;
      const releaseX = dragXRef.current;

      detachMouseListeners.current?.();
      detachMouseListeners.current = null;

      if (locked === 'h') {
        finishHorizontal(releaseX, endEvent.type === 'pointercancel');
        return;
      }

      pointerIdRef.current = null;
      inputModeRef.current = null;
      lockRef.current = null;
      dragXRef.current = 0;
      setDragging(false);
      setDragX(0);
    };

    window.addEventListener('pointermove', handleMove, { passive: false });
    window.addEventListener('pointerup', handleEnd, { passive: true });
    window.addEventListener('pointercancel', handleEnd, { passive: true });

    detachMouseListeners.current = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleEnd);
      window.removeEventListener('pointercancel', handleEnd);
    };
  };

  if (!active || !count) return null;

  const slideLabel = `${String(index + 1).padStart(2, '0')} / ${String(count).padStart(2, '0')}`;

  return (
    <div className="excuses-mobile text-white">
      {/* Visual title lives in the Ivory marquee above; keep a semantic heading for a11y. */}
      <h2 id="excuses-heading" className="sr-only">
        Override your excuses
      </h2>

      <div
        className="outline-none"
        role="region"
        aria-roledescription="carousel"
        aria-label="Common roadblocks"
        tabIndex={0}
        onKeyDown={onKeyDown}
      >
        <div
          ref={viewportRef}
          className="excuses-mobile-viewport relative overflow-hidden"
          onPointerDown={onPointerDown}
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
              const isClock = item.visual === 'clock';
              return (
                <div
                  key={item.id}
                  className="excuses-mobile-slide flex min-h-[26.75rem] w-full shrink-0 flex-col sm:min-h-[29.5rem]"
                  role="group"
                  aria-roledescription="slide"
                  aria-label={`${item.number}: ${item.excuse}`}
                  aria-hidden={!isActive}
                >
                  <div className="excuses-mobile-bubble-wrap mx-auto flex w-full max-w-[22rem] justify-center px-2">
                    <div className="excuses-mobile-bubble relative max-w-[20rem]">
                      <p className="excuses-mobile-quote text-center font-functional text-[1.375rem] leading-snug font-semibold text-balance text-white sm:text-[1.5rem]">
                        “{item.excuse}”
                      </p>
                      <span className="excuses-mobile-bubble-tail" aria-hidden="true" />
                    </div>
                  </div>

                  <div
                    className={`excuses-mobile-visual mt-5 sm:mt-6 ${
                      isClock
                        ? 'flex min-h-0 flex-1 flex-col'
                        : 'min-h-[17rem] sm:min-h-[19.5rem]'
                    }`}
                  >
                    <ExcuseVisual
                      visual={item.visual}
                      playKey={
                        isActive ? `${item.id}-${playStamp}` : `${item.id}-idle`
                      }
                      reduceMotion={reduceMotion || !isActive}
                    />
                  </div>

                  {!isClock ? (
                    <div className="excuses-mobile-solution mt-auto min-h-[4.75rem] pt-4 text-center sm:min-h-[5rem] sm:pt-5">
                      <h3 className="font-display text-[1.0625rem] leading-none tracking-[-0.02em] text-white uppercase sm:text-[1.125rem]">
                        {item.headline}
                      </h3>
                      <p className="mx-auto mt-2.5 max-w-[20rem] font-body text-[0.9375rem] leading-[1.55] text-white/55">
                        {item.support}
                      </p>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>

        <div className="excuses-mobile-controls mt-5 flex items-center justify-center gap-3 sm:mt-6">
          <button
            type="button"
            className="excuse-mobile-nav inline-flex size-11 shrink-0 items-center justify-center text-white/70 transition-colors duration-200 hover:text-ice focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice disabled:opacity-30"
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

          <div
            className="excuses-mobile-pagination flex items-center justify-center gap-1.5"
            role="tablist"
            aria-label="Slide pagination"
          >
            {items.map((item, i) => {
              const selected = i === index;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-label={`Show roadblock ${item.number}`}
                  className="excuse-mobile-page inline-flex h-11 w-8 items-center justify-center"
                  onClick={() => goTo(i)}
                >
                  <span
                    className={`block h-[3px] w-6 rounded-[1px] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      selected ? 'bg-ice' : 'bg-[#3a3c40]'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="excuse-mobile-nav inline-flex size-11 shrink-0 items-center justify-center text-white/70 transition-colors duration-200 hover:text-ice focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice disabled:opacity-30"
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

        <p className="mt-4 text-center font-body text-[0.6875rem] font-medium tracking-[0.2em] text-white/55 uppercase sm:mt-5 sm:text-[0.75rem]">
          Swipe your excuses away.
        </p>

        <p className="sr-only" aria-live="polite">
          {slideLabel}. {active.excuse}
        </p>
      </div>

      <style>{`
        .excuses-mobile-bubble {
          background-color: #25272a;
          border-radius: 2px;
          padding: 0.8125rem 1.125rem 0.875rem;
        }

        .excuses-mobile-bubble-tail {
          position: absolute;
          left: 50%;
          bottom: 0;
          width: 0;
          height: 0;
          border-left: 7px solid transparent;
          border-right: 7px solid transparent;
          border-top: 8px solid #25272a;
          transform: translate(-50%, 100%);
        }

        .excuses-mobile-visual .excuse-stage {
          min-height: 17rem !important;
          padding-top: 0.35rem !important;
          padding-bottom: 0.35rem !important;
          background-color: transparent;
        }
        @media (min-width: 640px) {
          .excuses-mobile-visual .excuse-stage {
            min-height: 19.5rem !important;
            padding-top: 0.5rem !important;
            padding-bottom: 0.5rem !important;
          }
        }

        .excuses-mobile-visual .excuse-dial-copy,
        .excuses-mobile-visual .excuse-habit-copy,
        .excuses-mobile-visual .excuse-nutrition-copy,
        .excuses-mobile-visual .excuse-system-copy,
        .excuses-mobile-visual .excuse-nav-copy {
          display: none !important;
        }

        .excuses-mobile-visual .excuse-schedule-stage {
          flex: 1 1 auto;
          min-height: 0 !important;
          height: 100% !important;
          justify-content: flex-start !important;
          padding-top: 0.35rem !important;
          padding-bottom: 0.25rem !important;
        }

        /* Inner stack fills the stage so copy can sit on the slide baseline. */
        .excuses-mobile-visual .excuse-schedule-stage > div:first-child {
          flex: 1 1 auto;
          width: 100%;
          max-width: 22rem;
        }

        .excuses-mobile-visual .excuse-schedule-week {
          margin-top: 0;
        }

        .excuses-mobile-visual .excuse-schedule-column {
          height: 6.5rem;
        }

        .excuses-mobile-visual .excuse-schedule-legend {
          margin-top: 0.75rem;
        }

        .excuses-mobile-visual .excuse-schedule-selector {
          margin-top: 0.875rem;
        }

        .excuses-mobile-visual .excuse-schedule-copy {
          margin-top: auto !important;
          padding-top: 1.25rem;
        }


        .excuses-mobile-visual .excuse-habit-legend {
          margin-top: 0.75rem;
        }

        .excuses-mobile-viewport {
          cursor: grab;
          touch-action: pan-y;
          -webkit-user-select: none;
          user-select: none;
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
