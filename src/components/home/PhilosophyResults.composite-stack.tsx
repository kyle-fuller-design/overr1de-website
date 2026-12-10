import {
  useEffect,
  useId,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import type { TransformationSlide } from '../../data/transformations';

type Props = {
  slides: readonly TransformationSlide[];
};

const SWIPE_THRESHOLD = 56;
const MOTION_MS = 420;
const EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';

/** Resting poses for the visible card stack (front → back). */
const STACK_POSE = [
  { x: 0, y: 0, rot: 0, scale: 1, opacity: 1 },
  { x: 30, y: 22, rot: 3.75, scale: 0.96, opacity: 0.97 },
  { x: -26, y: 44, rot: -3.35, scale: 0.92, opacity: 0.88 },
] as const;

type Direction = 1 | -1;

export default function PhilosophyResults({ slides }: Props) {
  const liveId = useId();
  const [index, setIndex] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [direction, setDirection] = useState<Direction>(1);
  const [outgoing, setOutgoing] = useState<TransformationSlide | null>(null);
  const [outgoingLeaving, setOutgoingLeaving] = useState(false);
  const [incomingSettling, setIncomingSettling] = useState(false);

  const pointerId = useRef<number | null>(null);
  const startX = useRef(0);
  const startY = useRef(0);
  const dragXRef = useRef(0);
  const axisLock = useRef<'x' | 'y' | null>(null);
  const animating = useRef(false);
  const clearTimer = useRef<number | null>(null);
  const indexRef = useRef(index);
  const total = slides.length;

  useEffect(() => {
    indexRef.current = index;
  }, [index]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduceMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => {
      mq.removeEventListener('change', sync);
      if (clearTimer.current) window.clearTimeout(clearTimer.current);
    };
  }, []);

  if (!total) return null;

  const wrap = (value: number) => ((value % total) + total) % total;

  const navigate = (dir: Direction) => {
    if (animating.current || total < 2) return;

    dragXRef.current = 0;
    setDragX(0);
    setDragging(false);

    if (reduceMotion) {
      setIndex(wrap(indexRef.current + dir));
      return;
    }

    animating.current = true;
    const from = indexRef.current;
    const to = wrap(from + dir);
    const leaving = slides[from]!;

    setDirection(dir);
    setOutgoing(leaving);
    setOutgoingLeaving(false);
    setIncomingSettling(true);
    setIndex(to);

    // Next frame: send outgoing off-screen and settle incoming into front.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setOutgoingLeaving(true);
        setIncomingSettling(false);
      });
    });

    if (clearTimer.current) window.clearTimeout(clearTimer.current);
    clearTimer.current = window.setTimeout(() => {
      setOutgoing(null);
      setOutgoingLeaving(false);
      setIncomingSettling(false);
      animating.current = false;
      clearTimer.current = null;
    }, MOTION_MS);
  };

  const active = slides[index]!;
  const stack = [0, 1, 2].map((depth) => {
    const slideIndex = wrap(index + depth);
    return { depth, slide: slides[slideIndex]!, slideIndex };
  });

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || animating.current) return;
    pointerId.current = event.pointerId;
    startX.current = event.clientX;
    startY.current = event.clientY;
    axisLock.current = null;
    dragXRef.current = 0;
    setDragX(0);
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerId.current !== event.pointerId || !dragging) return;
    const dx = event.clientX - startX.current;
    const dy = event.clientY - startY.current;

    if (!axisLock.current) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      axisLock.current = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    }

    if (axisLock.current === 'y') return;
    event.preventDefault();
    dragXRef.current = dx;
    setDragX(dx);
  };

  const endPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerId.current !== event.pointerId) return;
    const dx = dragXRef.current;
    const locked = axisLock.current;
    pointerId.current = null;
    axisLock.current = null;
    setDragging(false);

    if (locked === 'x' && Math.abs(dx) >= SWIPE_THRESHOLD) {
      navigate(dx < 0 ? 1 : -1);
      return;
    }
    dragXRef.current = 0;
    setDragX(0);
  };

  const motionStyle = reduceMotion
    ? undefined
    : { transition: `transform ${MOTION_MS}ms ${EASING}, opacity ${MOTION_MS}ms ${EASING}` };

  const controls = (
    <div className="philosophy-controls">
      <div className="flex items-center gap-3.5 md:gap-4">
        <p className="font-body text-[0.8125rem] tracking-[0.12em] tabular-nums uppercase md:text-[0.875rem]" aria-live="polite">
          <span className="font-semibold text-obsidian">{String(index + 1).padStart(2, '0')}</span>
          <span className="mx-1.5 text-obsidian/30">/</span>
          <span className="text-obsidian/40">{String(total).padStart(2, '0')}</span>
        </p>

        <div className="flex items-center gap-1.5" role="group" aria-label="Transformation navigation">
          <NavButton label="Previous transformation" direction="prev" onClick={() => navigate(-1)} />
          <NavButton label="Next transformation" direction="next" onClick={() => navigate(1)} />
        </div>
      </div>

      <a
        href="/results/"
        className="mt-5 inline-flex items-center justify-center gap-3 border border-obsidian/25 bg-transparent px-7 py-3.5 font-body text-[0.8125rem] font-semibold tracking-[0.04em] text-obsidian uppercase transition-colors duration-200 hover:border-obsidian hover:bg-obsidian hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-obsidian md:mt-5 md:px-8 md:py-3.5"
      >
        View client results
        <span aria-hidden="true">→</span>
      </a>
    </div>
  );

  return (
    <div className="grid items-center gap-9 md:gap-11 lg:grid-cols-12 lg:gap-x-10 xl:gap-x-14">
      <div className="order-1 min-w-0 lg:col-span-5">
        <p className="mb-3 font-body text-[0.6875rem] font-medium tracking-[0.18em] text-obsidian/45 uppercase md:mb-3.5 md:text-[0.75rem] md:tracking-[0.2em]">
          The outlier philosophy
        </p>

        <h2 id="philosophy-heading" className="philosophy-results-heading font-display-hero text-obsidian">
          OUTLIER.
        </h2>

        <p className="mt-2.5 font-body text-[0.9375rem] leading-none tracking-[0.02em] text-obsidian/50 md:mt-3 md:text-[1.0625rem]">
          <span className="italic">/ˈaʊt.laɪ.ə/</span>
          <span className="mx-2 text-obsidian/25" aria-hidden="true">
            —
          </span>
          <span className="tracking-[0.08em] uppercase">noun</span>
        </p>

        <p className="mt-3.5 max-w-sm font-body text-[clamp(1.125rem,1.8vw,1.375rem)] leading-snug tracking-[-0.015em] text-obsidian md:mt-4 md:leading-[1.35]">
          An individual who deviates from the norm.
        </p>

        <div className="mt-7 hidden lg:block md:mt-8">{controls}</div>
      </div>

      <div className="order-2 min-w-0 lg:col-span-7">
        <div
          className="relative mx-auto w-full max-w-[34rem] touch-pan-y select-none lg:ml-auto lg:max-w-none"
          aria-roledescription="carousel"
          aria-labelledby="philosophy-heading"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endPointer}
          onPointerCancel={endPointer}
        >
          {/* Padding keeps offset / rotated rear cards visible without clipping */}
          <div className="relative overflow-visible px-5 pb-10 pt-3 sm:px-7 sm:pb-12 sm:pt-4">
            <div className="relative aspect-square w-full">
              {[...stack].reverse().map(({ depth, slide, slideIndex }) => {
                const isFront = depth === 0;
                const pose = STACK_POSE[depth] ?? STACK_POSE[2]!;
                const drag = isFront && !outgoing ? dragX : 0;
                const dragRotate = isFront && !outgoing ? drag * 0.025 : 0;

                let x = pose.x + (isFront ? drag : 0);
                let y = pose.y;
                let rot = pose.rot + dragRotate;
                let scale = pose.scale;
                let opacity = pose.opacity;

                // Incoming front card: start from the stack / side the navigation came from.
                if (isFront && incomingSettling && !reduceMotion) {
                  x = direction * 42 + (STACK_POSE[1]?.x ?? 24);
                  y = STACK_POSE[1]?.y ?? 20;
                  rot = direction * 5.5;
                  scale = STACK_POSE[1]?.scale ?? 0.96;
                  opacity = 1;
                }

                return (
                  <article
                    key={`stack-${slide.id}-${depth}`}
                    className={`absolute inset-0 ${
                      isFront ? 'z-30 cursor-grab active:cursor-grabbing' : depth === 1 ? 'z-20' : 'z-10'
                    }`}
                    style={{
                      transform: `translate3d(${x}px, ${y}px, 0) rotate(${rot}deg) scale(${scale})`,
                      opacity,
                      ...(!dragging || !isFront ? motionStyle : undefined),
                    }}
                    aria-hidden={!isFront}
                    aria-roledescription={isFront ? 'slide' : undefined}
                    aria-label={isFront ? `${slide.label}, ${slideIndex + 1} of ${total}` : undefined}
                  >
                    <CardFrame>
                      <img
                        src={slide.imageSrc}
                        alt={isFront ? slide.imageAlt : ''}
                        width={1400}
                        height={1400}
                        draggable={false}
                        loading={slideIndex < 3 ? 'eager' : 'lazy'}
                        decoding="async"
                        className="h-full w-full object-contain"
                      />
                    </CardFrame>
                  </article>
                );
              })}

              {outgoing ? (
                <article
                  className="pointer-events-none absolute inset-0 z-40"
                  style={{
                    transform: outgoingLeaving
                      ? `translate3d(${direction * -118}%, ${direction * 6}px, 0) rotate(${direction * -7}deg) scale(0.98)`
                      : 'translate3d(0, 0, 0) rotate(0deg) scale(1)',
                    opacity: outgoingLeaving ? 0 : 1,
                    ...motionStyle,
                  }}
                  aria-hidden="true"
                >
                  <CardFrame>
                    <img
                      src={outgoing.imageSrc}
                      alt=""
                      width={1400}
                      height={1400}
                      draggable={false}
                      className="h-full w-full object-contain"
                    />
                  </CardFrame>
                </article>
              ) : null}
            </div>
          </div>

          <p id={liveId} className="sr-only" aria-live="polite">
            Showing {active.label}, transformation {index + 1} of {total}.
          </p>
        </div>
      </div>

      <div className="order-3 lg:hidden">{controls}</div>

      <style>{`
        .philosophy-results-heading {
          max-width: 100%;
          font-size: clamp(2.75rem, 8.5vw, 6.25rem);
          line-height: 0.88;
          letter-spacing: -0.045em;
          white-space: nowrap;
        }

        @media (min-width: 1024px) {
          .philosophy-results-heading {
            font-size: clamp(3.75rem, 5.4vw, 5.25rem);
          }
        }

        @media (max-width: 419px) {
          .philosophy-results-heading {
            font-size: clamp(2.35rem, 11vw, 2.85rem);
          }
        }
      `}</style>
    </div>
  );
}

function CardFrame({ children }: { children: ReactNode }) {
  return (
    <div className="h-full w-full bg-white p-2.5 shadow-[0_10px_24px_rgba(8,9,11,0.05)] md:p-3.5">
      <div className="relative h-full w-full overflow-hidden bg-[#0c0e10]">{children}</div>
    </div>
  );
}

function NavButton({
  label,
  direction,
  onClick,
}: {
  label: string;
  direction: 'prev' | 'next';
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="inline-flex h-10 w-10 items-center justify-center border border-obsidian/20 text-obsidian transition-colors duration-200 hover:border-obsidian hover:bg-obsidian hover:text-white md:h-11 md:w-11"
    >
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        {direction === 'prev' ? (
          <path
            d="M13 8H3M7 4L3 8l4 4"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
        ) : (
          <path
            d="M3 8h10M9 4l4 4-4 4"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
        )}
      </svg>
    </button>
  );
}
