import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type { TransformationPair } from '../../data/transformations';

type Props = {
  slides: readonly TransformationPair[];
};

const SWIPE_THRESHOLD = 56;
const TAP_THRESHOLD = 12;
const MOTION_MS = 420;
const REVEAL_MS = 420;
const SEGMENT_MS = 280;
const EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';
const SEGMENT_EASING = 'cubic-bezier(0.4, 0, 0.2, 1)';

const HEADLINE = 'OUTLIER.';
const TYPEWRITER_MS = 800;
const CURSOR_HOLD_MS = 720;

/** Resting poses for the visible card stack (front → back). */
const STACK_POSE = [
  { x: 0, y: 0, rot: 0, scale: 1, opacity: 1 },
  { x: 30, y: 22, rot: 3.75, scale: 0.96, opacity: 0.97 },
  { x: -26, y: 44, rot: -3.35, scale: 0.92, opacity: 0.88 },
] as const;

type Direction = 1 | -1;
type RevealPhase = 'after' | 'before';

type OutgoingCard = {
  slide: TransformationPair;
  /** Exact release pose — exit must begin here, never from centre. */
  x: number;
  rot: number;
  scale: number;
  opacity: number;
  exitX: number;
  exitY: number;
  exitRot: number;
  exitScale: number;
};

export default function PhilosophyResults({ slides }: Props) {
  const liveId = useId();
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<RevealPhase>('after');
  const [reduceMotion, setReduceMotion] = useState(false);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [direction, setDirection] = useState<Direction>(1);
  const [outgoing, setOutgoing] = useState<OutgoingCard | null>(null);
  const [outgoingLeaving, setOutgoingLeaving] = useState(false);
  const [incomingSettling, setIncomingSettling] = useState(false);
  const [typedCount, setTypedCount] = useState(0);
  const [showCursor, setShowCursor] = useState(false);
  const [cursorBlink, setCursorBlink] = useState(false);

  const pointerId = useRef<number | null>(null);
  const startX = useRef(0);
  const startY = useRef(0);
  const dragXRef = useRef(0);
  const axisLock = useRef<'x' | 'y' | null>(null);
  /** Captured at pointerdown — setPointerCapture retargets later events off the photo. */
  const pressOnPhoto = useRef(false);
  const animating = useRef(false);
  const clearTimer = useRef<number | null>(null);
  const indexRef = useRef(index);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const typePlayed = useRef(false);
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

  useEffect(() => {
    if (reduceMotion) {
      setTypedCount(HEADLINE.length);
      setShowCursor(false);
      setCursorBlink(false);
      typePlayed.current = true;
      return;
    }

    const heading = headingRef.current;
    if (!heading) return;

    let stepTimer: number | null = null;
    let holdTimer: number | null = null;

    const play = () => {
      if (typePlayed.current) return;
      typePlayed.current = true;
      setShowCursor(true);
      setCursorBlink(false);
      setTypedCount(0);

      const letters = HEADLINE.length;
      const step = TYPEWRITER_MS / letters;
      let i = 0;

      stepTimer = window.setInterval(() => {
        i += 1;
        setTypedCount(i);
        if (i >= letters) {
          if (stepTimer) window.clearInterval(stepTimer);
          stepTimer = null;
          setCursorBlink(true);
          holdTimer = window.setTimeout(() => {
            setShowCursor(false);
            setCursorBlink(false);
          }, CURSOR_HOLD_MS);
        }
      }, step);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) play();
      },
      { threshold: 0.4, rootMargin: '0px 0px -8% 0px' },
    );

    io.observe(heading);
    return () => {
      io.disconnect();
      if (stepTimer) window.clearInterval(stepTimer);
      if (holdTimer) window.clearTimeout(holdTimer);
    };
  }, [reduceMotion]);

  if (!total) return null;

  const wrap = (value: number) => ((value % total) + total) % total;

  const dragRotation = (x: number) => x * 0.025;

  /** Continue off-screen in the drag direction from the release point (px, not %). */
  const exitTravelPx = (fromX: number) => {
    const width = stageRef.current?.offsetWidth ?? 520;
    return Math.max(width * 1.18, Math.abs(fromX) + width * 0.7);
  };

  const navigate = (dir: Direction, releaseX = 0) => {
    if (animating.current || total < 2) return;

    const fromX = releaseX;
    const fromRot = dragRotation(fromX);

    // Clear live drag so the incoming front card never inherits residual offset.
    dragXRef.current = 0;
    setDragX(0);
    setDragging(false);
    setPhase('after');

    if (reduceMotion) {
      setOutgoing(null);
      setOutgoingLeaving(false);
      setIncomingSettling(false);
      setIndex(wrap(indexRef.current + dir));
      return;
    }

    animating.current = true;
    const from = indexRef.current;
    const to = wrap(from + dir);
    const leaving = slides[from]!;
    const travel = exitTravelPx(fromX);

    setDirection(dir);
    setOutgoing({
      slide: leaving,
      x: fromX,
      rot: fromRot,
      scale: 1,
      opacity: 1,
      exitX: dir * -travel,
      exitY: dir * 8,
      exitRot: dir * -8,
      exitScale: 0.98,
    });
    setOutgoingLeaving(false);
    setIncomingSettling(true);
    setIndex(to);

    // Paint the release pose once, then tween to the exit pose — no centre reset.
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

  const toggleReveal = () => {
    setPhase((current) => (current === 'after' ? 'before' : 'after'));
  };

  const active = slides[index]!;
  const stack = [0, 1, 2].map((depth) => {
    const slideIndex = wrap(index + depth);
    return { depth, slide: slides[slideIndex]!, slideIndex };
  });

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || animating.current) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('button, a')) return;

    pointerId.current = event.pointerId;
    startX.current = event.clientX;
    startY.current = event.clientY;
    axisLock.current = null;
    pressOnPhoto.current = Boolean(target?.closest('[data-photo-surface="true"]'));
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
    const startedOnPhoto = pressOnPhoto.current;
    const moved = Math.hypot(event.clientX - startX.current, event.clientY - startY.current);
    pointerId.current = null;
    axisLock.current = null;
    pressOnPhoto.current = false;

    // Horizontal swipe / drag navigates clients — never toggles before/after.
    if (locked === 'x') {
      if (Math.abs(dx) >= SWIPE_THRESHOLD) {
        // Pass the live translation so exit continues from this exact pose.
        navigate(dx < 0 ? 1 : -1, dx);
        return;
      }

      // Below threshold: release drag lock, then spring back to centre.
      setDragging(false);
      dragXRef.current = 0;
      setDragX(0);
      return;
    }

    setDragging(false);

    // Stationary click/tap on the photograph toggles before/after.
    // Use pressOnPhoto from pointerdown — setPointerCapture retargets event.target.
    if (startedOnPhoto && moved <= TAP_THRESHOLD) {
      toggleReveal();
    }

    dragXRef.current = 0;
    setDragX(0);
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      navigate(-1);
      return;
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      navigate(1);
      return;
    }
    if (event.key === ' ' || event.key === 'Enter') {
      const target = event.target as HTMLElement | null;
      if (target?.closest('button, a')) return;
      event.preventDefault();
      toggleReveal();
    }
  };

  const motionStyle = reduceMotion
    ? undefined
    : { transition: `transform ${MOTION_MS}ms ${EASING}, opacity ${MOTION_MS}ms ${EASING}` };

  const revealMs = reduceMotion ? 0 : REVEAL_MS;

  return (
    <div className="grid items-center gap-9 md:gap-11 lg:grid-cols-12 lg:gap-x-10 xl:gap-x-14">
      <div className="order-1 min-w-0 lg:col-span-5">
        <p className="mb-3 font-body text-[0.6875rem] font-medium tracking-[0.18em] text-ice uppercase md:mb-3.5 md:text-[0.75rem] md:tracking-[0.2em]">
          The outlier philosophy
        </p>

        <h2
          ref={headingRef}
          id="philosophy-heading"
          className="philosophy-results-heading relative font-display-hero text-white"
          aria-label={HEADLINE}
        >
          <span className="invisible select-none" aria-hidden="true">
            {HEADLINE}
          </span>
          <span className="absolute inset-0 whitespace-nowrap" aria-hidden="true">
            {HEADLINE.slice(0, typedCount)}
            {showCursor ? (
              <span
                className={`philosophy-type-cursor${cursorBlink ? ' is-blink' : ''}`}
              />
            ) : null}
          </span>
        </h2>

        <p className="mt-2.5 font-body text-[0.9375rem] leading-none tracking-[0.02em] text-white/40 md:mt-3 md:text-[1.0625rem]">
          <span className="italic">/ˈaʊt.laɪ.ə/</span>
          <span className="mx-2 text-white/20" aria-hidden="true">
            —
          </span>
          <span className="tracking-[0.08em] uppercase">noun</span>
        </p>

        <p className="mt-3.5 max-w-sm font-body text-[clamp(1.125rem,1.8vw,1.375rem)] leading-snug tracking-[-0.015em] text-white md:mt-4 md:leading-[1.4]">
          An individual who deviates from the norm.
        </p>

        <p className="mt-4 max-w-sm font-body text-[0.9375rem] leading-[1.65] text-white/55 md:mt-5 md:text-[1rem] md:leading-[1.65]">
          Different starting points. Same standard.
        </p>

        <a
          href="/results/"
          className="group btn-ice-fill mt-8 inline-flex items-center justify-center gap-3 rounded-sm bg-ice px-7 py-3.5 font-body text-[0.75rem] font-semibold tracking-[0.08em] text-obsidian uppercase focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice md:mt-10 md:px-8 md:text-[0.8125rem]"
        >
          <span className="btn-ice-fill__label inline-flex items-center gap-3">
            Explore results
            <span className="btn-arrow" aria-hidden="true">
              →
            </span>
          </span>
        </a>
      </div>

      <div className="order-2 min-w-0 lg:col-span-7">
        <div
          className="relative mx-auto w-full max-w-[34rem] touch-pan-y select-none lg:ml-auto lg:max-w-none"
          role="region"
          tabIndex={0}
          aria-roledescription="carousel"
          aria-labelledby="philosophy-heading"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endPointer}
          onPointerCancel={endPointer}
          onKeyDown={onKeyDown}
        >
          {/* Extremely subtle charcoal depth behind the photographic stack */}
          <div
            className="pointer-events-none absolute inset-[-8%_-6%] -z-0 opacity-90"
            aria-hidden="true"
          >
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_42%,rgba(38,40,44,0.55)_0%,rgba(8,9,11,0)_68%)]" />
          </div>

          <div className="relative z-[1] overflow-visible px-4 pb-2 pt-3 sm:px-7 sm:pt-4">
            <div ref={stageRef} className="relative aspect-[3/4] w-full sm:aspect-[4/5]">
              {[...stack].reverse().map(({ depth, slide, slideIndex }) => {
                const isFront = depth === 0;
                const pose = STACK_POSE[depth] ?? STACK_POSE[2]!;
                const drag = isFront && !outgoing ? dragX : 0;
                const dragRotate = isFront && !outgoing ? dragRotation(drag) : 0;

                let x = pose.x + (isFront ? drag : 0);
                let y = pose.y;
                let rot = pose.rot + dragRotate;
                let scale = pose.scale;
                let opacity = pose.opacity;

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
                      isFront
                        ? `z-30 ${dragging ? 'cursor-grabbing' : ''}`
                        : depth === 1
                          ? 'pointer-events-none z-20'
                          : 'pointer-events-none z-10'
                    }`}
                    style={{
                      transform: `translate3d(${x}px, ${y}px, 0) rotate(${rot}deg) scale(${scale})`,
                      opacity,
                      // No transition while dragging so the card tracks the pointer 1:1.
                      ...(!dragging || !isFront ? motionStyle : undefined),
                    }}
                    aria-hidden={!isFront}
                    aria-roledescription={isFront ? 'slide' : undefined}
                    aria-label={
                      isFront
                        ? `${slide.label}, outlier ${slide.outlierId}, ${phase === 'after' ? 'after' : 'before'}, ${slideIndex + 1} of ${total}`
                        : undefined
                    }
                  >
                    <PhotoCard
                      slide={slide}
                      phase={isFront ? phase : 'after'}
                      interactive={isFront}
                      revealMs={isFront ? revealMs : 0}
                      reduceMotion={reduceMotion}
                      onNavigate={navigate}
                      onSetPhase={setPhase}
                    />
                  </article>
                );
              })}

              {outgoing ? (
                <article
                  key={`outgoing-${outgoing.slide.id}`}
                  className="pointer-events-none absolute inset-0 z-40"
                  style={{
                    transform: outgoingLeaving
                      ? `translate3d(${outgoing.exitX}px, ${outgoing.exitY}px, 0) rotate(${outgoing.exitRot}deg) scale(${outgoing.exitScale})`
                      : `translate3d(${outgoing.x}px, 0px, 0) rotate(${outgoing.rot}deg) scale(${outgoing.scale})`,
                    opacity: outgoingLeaving ? 0 : outgoing.opacity,
                    // Hold the release pose with no transition, then ease to the exit.
                    ...(outgoingLeaving ? motionStyle : { transition: 'none' }),
                  }}
                  aria-hidden="true"
                >
                  <PhotoCard
                    slide={outgoing.slide}
                    phase="after"
                    interactive={false}
                    revealMs={0}
                    reduceMotion={reduceMotion}
                  />
                </article>
              ) : null}
            </div>
          </div>

          <div className="relative z-30 mt-5 flex flex-col items-center gap-3 px-4 sm:mt-6 sm:gap-3.5 sm:px-7">
            <p
              className="flex items-baseline justify-center gap-2 font-body tabular-nums tracking-[0.08em] uppercase"
              aria-live="polite"
            >
              <span className="text-[1.375rem] font-semibold leading-none text-ice md:text-[1.5rem]">
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className="text-[0.75rem] text-white/25 md:text-[0.8125rem]">/</span>
              <span className="text-[0.75rem] text-white/40 md:text-[0.8125rem]">
                {String(total).padStart(2, '0')}
              </span>
            </p>

            <p className="text-center font-body text-[0.625rem] tracking-[0.16em] text-white/35 uppercase md:text-[0.6875rem]">
              Tap to transform · Swipe to explore
            </p>
          </div>

          <p id={liveId} className="sr-only" aria-live="polite">
            Showing {active.label}, outlier {active.outlierId},{' '}
            {phase === 'after' ? 'after photograph' : 'starting point photograph'}, transformation{' '}
            {index + 1} of {total}.
          </p>
        </div>
      </div>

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

        .philosophy-type-cursor {
          display: inline-block;
          width: 2px;
          height: 0.72em;
          margin-left: 0.04em;
          background: #59fffc;
          vertical-align: baseline;
          transform: translateY(0.06em);
        }

        .philosophy-type-cursor.is-blink {
          animation: philosophy-cursor-blink 360ms step-end 2;
        }

        @keyframes philosophy-cursor-blink {
          50% { opacity: 0; }
        }

        @media (prefers-reduced-motion: reduce) {
          .philosophy-type-cursor,
          .philosophy-type-cursor.is-blink {
            animation: none !important;
            display: none;
          }
        }
      `}</style>
    </div>
  );
}

function PhotoCard({
  slide,
  phase,
  interactive,
  revealMs,
  reduceMotion,
  onNavigate,
  onSetPhase,
}: {
  slide: TransformationPair;
  phase: RevealPhase;
  interactive: boolean;
  revealMs: number;
  reduceMotion: boolean;
  onNavigate?: (dir: Direction) => void;
  onSetPhase?: (phase: RevealPhase) => void;
}) {
  const showingAfter = phase === 'after';
  const segmentMotion = reduceMotion
    ? undefined
    : `transform ${SEGMENT_MS}ms ${SEGMENT_EASING}`;
  const segmentLabelMotion = reduceMotion
    ? undefined
    : `color ${SEGMENT_MS}ms ${SEGMENT_EASING}`;

  return (
    <div className="flex h-full w-full flex-col bg-white p-2 shadow-[0_18px_48px_rgba(0,0,0,0.48),0_6px_16px_rgba(0,0,0,0.28)] sm:p-2.5 md:p-3">
      <div
        data-photo-surface={interactive ? 'true' : undefined}
        className={`relative min-h-0 flex-1 overflow-hidden bg-[#0c0e10] ${interactive ? 'cursor-pointer' : ''}`}
      >
        <img
          src={slide.afterSrc}
          alt={showingAfter ? slide.afterAlt : ''}
          width={612}
          height={955}
          draggable={false}
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-top"
          style={{
            opacity: showingAfter ? 1 : 0,
            transition: revealMs ? `opacity ${revealMs}ms ${EASING}` : undefined,
          }}
        />
        <img
          src={slide.beforeSrc}
          alt={!showingAfter ? slide.beforeAlt : ''}
          width={610}
          height={955}
          draggable={false}
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-top"
          style={{
            opacity: showingAfter ? 0 : 1,
            transition: revealMs ? `opacity ${revealMs}ms ${EASING}` : undefined,
          }}
        />
      </div>

      <div className="mt-2 flex shrink-0 items-center gap-1.5 sm:mt-2.5 sm:gap-2 md:mt-3 md:gap-2.5">
        {interactive && onNavigate && onSetPhase ? (
          <>
            <FrameNavButton label="Previous client" direction="prev" onClick={() => onNavigate(-1)} />

            <div
              className="relative flex min-w-0 flex-1 rounded-sm bg-[#E8E7E4] p-0.5"
              role="group"
              aria-label="Before and after"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-[1px] bg-obsidian will-change-transform"
                style={{
                  transform: showingAfter ? 'translateX(100%)' : 'translateX(0)',
                  transition: segmentMotion,
                }}
              />

              <button
                type="button"
                aria-pressed={phase === 'before'}
                onClick={() => onSetPhase('before')}
                className={`relative z-10 min-h-10 flex-1 px-1.5 py-2.5 font-body text-[0.625rem] font-semibold tracking-[0.1em] uppercase focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-obsidian sm:min-h-11 sm:px-3 sm:text-[0.6875rem] md:text-[0.75rem] ${
                  phase === 'before' ? 'text-white' : 'text-obsidian/55 hover:text-obsidian'
                }`}
                style={{ transition: segmentLabelMotion }}
              >
                Before
              </button>
              <button
                type="button"
                aria-pressed={phase === 'after'}
                onClick={() => onSetPhase('after')}
                className={`relative z-10 min-h-10 flex-1 px-1.5 py-2.5 font-body text-[0.625rem] font-semibold tracking-[0.1em] uppercase focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-obsidian sm:min-h-11 sm:px-3 sm:text-[0.6875rem] md:text-[0.75rem] ${
                  phase === 'after' ? 'text-white' : 'text-obsidian/55 hover:text-obsidian'
                }`}
                style={{ transition: segmentLabelMotion }}
              >
                After
              </button>
            </div>

            <FrameNavButton label="Next client" direction="next" onClick={() => onNavigate(1)} />
          </>
        ) : (
          <div className="h-10 w-full rounded-sm bg-[#E8E7E4] sm:h-11" aria-hidden="true" />
        )}
      </div>
    </div>
  );
}

function FrameNavButton({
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
      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-[#E8E7E4] text-obsidian transition-colors duration-200 hover:bg-obsidian hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-obsidian sm:h-11 sm:w-11"
    >
      <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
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
