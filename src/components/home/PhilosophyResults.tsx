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
const AXIS_LOCK_PX = 10;
/** Suppress a second toggle from ghost click / double pointer end on iOS. */
const TOGGLE_GUARD_MS = 450;
const MOTION_MS = 420;
const REVEAL_MS = 420;
const SEGMENT_MS = 280;
const EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';
const SEGMENT_EASING = 'cubic-bezier(0.4, 0, 0.2, 1)';

/**
 * Rotation stays proportional to horizontal travel for the full drag + exit.
 * ~12° across one stage-width keeps early drag subtle (~3–5°) and continues
 * rotating while the card leaves the viewport — no early hard plateau.
 */
const DRAG_ROT_PER_WIDTH = 12;
/** Soft safety ceiling only for extreme flings; well above typical exit travel. */
const DRAG_ROT_MAX = 18;
/** Enter settle starts from this fraction of stage width (angled, then straightens). */
const ENTER_X_FACTOR = 0.55;

const HEADLINE = 'OUTLIER.';
const TYPEWRITER_MS = 800;
const CURSOR_HOLD_MS = 720;

/** Resting poses for the visible card stack (front → back). Desktop only. */
const STACK_POSE = [
  { x: 0, y: 0, rot: 0, scale: 1, opacity: 1 },
  { x: 30, y: 22, rot: 3.75, scale: 0.96, opacity: 0.97 },
  { x: -26, y: 44, rot: -3.35, scale: 0.92, opacity: 0.88 },
] as const;

/** Mobile: single centred photograph — no layered background cards. */
const STACK_POSE_MOBILE = [{ x: 0, y: 0, rot: 0, scale: 1, opacity: 1 }] as const;

const DESKTOP_MQ = '(min-width: 1024px)';

type Direction = 1 | -1;
type RevealPhase = 'after' | 'before';
type AxisLock = 'x' | 'y' | null;
type InputMode = 'touch' | 'mouse' | null;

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
  const [isDesktop, setIsDesktop] = useState(false);

  const pointerId = useRef<number | null>(null);
  const touchId = useRef<number | null>(null);
  const inputMode = useRef<InputMode>(null);
  const startX = useRef(0);
  const startY = useRef(0);
  const dragXRef = useRef(0);
  /** Peak movement during the gesture — iOS cancel often reports clientX/Y as 0. */
  const peakMoveRef = useRef(0);
  const axisLock = useRef<AxisLock>(null);
  /** After a horizontal swipe, suppress the compatibility click so we don't also toggle. */
  const suppressPhotoClick = useRef(false);
  const lastToggleAt = useRef(0);
  const animating = useRef(false);
  const clearTimer = useRef<number | null>(null);
  const indexRef = useRef(index);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const galleryRef = useRef<HTMLDivElement | null>(null);
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const typePlayed = useRef(false);
  const detachTrackedMouseListeners = useRef<(() => void) | null>(null);
  const navigateRef = useRef<(dir: Direction, releaseX?: number) => void>(() => {});
  const total = slides.length;

  useEffect(() => {
    indexRef.current = index;
  }, [index]);

  useEffect(() => {
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const desktopMq = window.matchMedia(DESKTOP_MQ);
    const syncMotion = () => setReduceMotion(motionMq.matches);
    const syncDesktop = () => setIsDesktop(desktopMq.matches);
    syncMotion();
    syncDesktop();
    motionMq.addEventListener('change', syncMotion);
    desktopMq.addEventListener('change', syncDesktop);
    return () => {
      motionMq.removeEventListener('change', syncMotion);
      desktopMq.removeEventListener('change', syncDesktop);
      if (clearTimer.current) window.clearTimeout(clearTimer.current);
      detachTrackedMouseListeners.current?.();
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

  const wrap = (value: number) => ((value % total) + total) % total;

  const stageWidth = () => stageRef.current?.offsetWidth ?? 520;

  /** Continuous horizontal→rotation mapping shared by drag, exit and enter. */
  const dragRotation = (x: number) => {
    const width = Math.max(stageWidth(), 1);
    const rot = (x / width) * DRAG_ROT_PER_WIDTH;
    return Math.max(-DRAG_ROT_MAX, Math.min(DRAG_ROT_MAX, rot));
  };

  /** Continue off-screen in the drag direction from the release point (px, not %). */
  const exitTravelPx = (fromX: number) => {
    const width = stageWidth();
    return Math.max(width * 1.18, Math.abs(fromX) + width * 0.7);
  };

  const enterTravelPx = () => stageWidth() * ENTER_X_FACTOR;

  const resetGestureTracking = () => {
    pointerId.current = null;
    touchId.current = null;
    inputMode.current = null;
    axisLock.current = null;
    peakMoveRef.current = 0;
    dragXRef.current = 0;
    setDragging(false);
    setDragX(0);
    detachTrackedMouseListeners.current?.();
    detachTrackedMouseListeners.current = null;
  };

  const navigate = (dir: Direction, releaseX = 0) => {
    if (animating.current || total < 2) return;

    const fromX = releaseX;
    // Arrow clicks start with a light tilt; finger release keeps the live drag angle.
    const fromRot = fromX !== 0 ? dragRotation(fromX) : dragRotation(dir * -stageWidth() * 0.2);
    const travel = exitTravelPx(fromX);
    const exitX = dir * -travel;
    // Exit rotation continues on the same curve as drag — keeps spinning while leaving.
    const exitRot = dragRotation(exitX);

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

    setDirection(dir);
    setOutgoing({
      slide: leaving,
      x: fromX,
      rot: fromRot,
      scale: 1,
      opacity: 1,
      exitX,
      exitY: dir * 12,
      exitRot,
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

  navigateRef.current = navigate;

  const toggleReveal = () => {
    const now = performance.now();
    if (now - lastToggleAt.current < TOGGLE_GUARD_MS) return;
    lastToggleAt.current = now;
    setPhase((current) => (current === 'after' ? 'before' : 'after'));
  };

  /**
   * Native TouchEvents are required on iOS Safari.
   * PointerEvents alone are cancelled during scroll arbitration before axis lock,
   * which is why simulated pointer swipes can pass while real finger swipes fail.
   */
  useEffect(() => {
    const gallery = galleryRef.current;
    if (!gallery) return;

    const isControlTarget = (target: EventTarget | null) =>
      target instanceof Element && Boolean(target.closest('button, a'));

    const beginTouch = (event: TouchEvent) => {
      if (animating.current || inputMode.current === 'mouse') return;
      if (event.touches.length !== 1) return;
      const touch = event.touches[0];
      if (!touch || isControlTarget(event.target)) return;

      inputMode.current = 'touch';
      touchId.current = touch.identifier;
      startX.current = touch.clientX;
      startY.current = touch.clientY;
      axisLock.current = null;
      peakMoveRef.current = 0;
      suppressPhotoClick.current = false;
      dragXRef.current = 0;
      setDragX(0);
      setDragging(false);
    };

    const moveTouch = (event: TouchEvent) => {
      if (inputMode.current !== 'touch' || touchId.current === null) return;
      const touch = [...event.touches].find((item) => item.identifier === touchId.current);
      if (!touch) return;

      const dx = touch.clientX - startX.current;
      const dy = touch.clientY - startY.current;
      const dist = Math.hypot(dx, dy);
      if (dist > peakMoveRef.current) peakMoveRef.current = dist;

      if (!axisLock.current) {
        if (Math.abs(dx) < AXIS_LOCK_PX && Math.abs(dy) < AXIS_LOCK_PX) return;

        axisLock.current = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';

        if (axisLock.current === 'y') {
          // Yield immediately so Safari can scroll the page.
          touchId.current = null;
          inputMode.current = null;
          axisLock.current = null;
          peakMoveRef.current = 0;
          dragXRef.current = 0;
          setDragging(false);
          setDragX(0);
          return;
        }

        setDragging(true);
        suppressPhotoClick.current = true;
      }

      if (axisLock.current !== 'x') return;

      // Non-passive listener — reclaim horizontal gesture from Safari.
      if (event.cancelable) event.preventDefault();
      dragXRef.current = dx;
      setDragX(dx);
    };

    const endTouch = (event: TouchEvent, cancelled: boolean) => {
      if (inputMode.current !== 'touch' || touchId.current === null) return;

      const ended =
        [...event.changedTouches].find((item) => item.identifier === touchId.current) ?? null;
      const dx = ended ? ended.clientX - startX.current : dragXRef.current;
      const locked = axisLock.current;
      const releaseX = dragXRef.current || dx;

      touchId.current = null;
      inputMode.current = null;
      axisLock.current = null;
      peakMoveRef.current = 0;

      if (cancelled) {
        setDragging(false);
        dragXRef.current = 0;
        setDragX(0);
        return;
      }

      if (locked === 'x') {
        suppressPhotoClick.current = true;
        if (Math.abs(releaseX) >= SWIPE_THRESHOLD) {
          navigateRef.current(releaseX < 0 ? 1 : -1, releaseX);
          return;
        }
        setDragging(false);
        dragXRef.current = 0;
        setDragX(0);
        return;
      }

      setDragging(false);
      dragXRef.current = 0;
      setDragX(0);
    };

    const onTouchEnd = (event: TouchEvent) => endTouch(event, false);
    const onTouchCancel = (event: TouchEvent) => endTouch(event, true);

    gallery.addEventListener('touchstart', beginTouch, { passive: true });
    // Critical for iOS: non-passive so preventDefault can claim horizontal swipes.
    gallery.addEventListener('touchmove', moveTouch, { passive: false });
    gallery.addEventListener('touchend', onTouchEnd, { passive: true });
    gallery.addEventListener('touchcancel', onTouchCancel, { passive: true });

    return () => {
      gallery.removeEventListener('touchstart', beginTouch);
      gallery.removeEventListener('touchmove', moveTouch);
      gallery.removeEventListener('touchend', onTouchEnd);
      gallery.removeEventListener('touchcancel', onTouchCancel);
    };
  }, []);

  if (!total) return null;

  const active = slides[index]!;
  const stackPose = isDesktop ? STACK_POSE : STACK_POSE_MOBILE;
  const stackDepths = isDesktop ? [0, 1, 2] : [0];
  const stack = stackDepths.map((depth) => {
    const slideIndex = wrap(index + depth);
    return { depth, slide: slides[slideIndex]!, slideIndex };
  });

  /** Mouse / trackpad only — touch is owned by native TouchEvents above. */
  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (animating.current) return;
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    if (inputMode.current === 'touch') return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('button, a')) return;

    inputMode.current = 'mouse';
    pointerId.current = event.pointerId;
    startX.current = event.clientX;
    startY.current = event.clientY;
    axisLock.current = null;
    peakMoveRef.current = 0;
    suppressPhotoClick.current = false;
    dragXRef.current = 0;
    setDragX(0);
    setDragging(false);

    detachTrackedMouseListeners.current?.();

    const handleTrackedPointerMove = (moveEvent: PointerEvent) => {
      if (pointerId.current !== moveEvent.pointerId) return;

      const dx = moveEvent.clientX - startX.current;
      const dy = moveEvent.clientY - startY.current;
      const dist = Math.hypot(dx, dy);
      if (dist > peakMoveRef.current) peakMoveRef.current = dist;

      if (!axisLock.current) {
        if (Math.abs(dx) < AXIS_LOCK_PX && Math.abs(dy) < AXIS_LOCK_PX) return;
        axisLock.current = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';

        if (axisLock.current === 'y') {
          resetGestureTracking();
          return;
        }

        setDragging(true);
        suppressPhotoClick.current = true;
      }

      if (axisLock.current !== 'x') return;
      if (moveEvent.cancelable) moveEvent.preventDefault();
      dragXRef.current = dx;
      setDragX(dx);
    };

    const finishTrackedPointer = (endEvent: PointerEvent) => {
      if (pointerId.current !== endEvent.pointerId) return;

      const dx = dragXRef.current;
      const locked = axisLock.current;

      pointerId.current = null;
      inputMode.current = null;
      axisLock.current = null;
      peakMoveRef.current = 0;
      detachTrackedMouseListeners.current?.();
      detachTrackedMouseListeners.current = null;

      if (locked === 'x') {
        suppressPhotoClick.current = true;
        if (Math.abs(dx) >= SWIPE_THRESHOLD) {
          navigate(dx < 0 ? 1 : -1, dx);
          return;
        }
        setDragging(false);
        dragXRef.current = 0;
        setDragX(0);
        return;
      }

      setDragging(false);
      dragXRef.current = 0;
      setDragX(0);
    };

    window.addEventListener('pointermove', handleTrackedPointerMove, { passive: false });
    window.addEventListener('pointerup', finishTrackedPointer, { passive: true });
    window.addEventListener('pointercancel', finishTrackedPointer, { passive: true });

    detachTrackedMouseListeners.current = () => {
      window.removeEventListener('pointermove', handleTrackedPointerMove);
      window.removeEventListener('pointerup', finishTrackedPointer);
      window.removeEventListener('pointercancel', finishTrackedPointer);
    };
  };

  const onPhotoActivate = () => {
    if (suppressPhotoClick.current) {
      suppressPhotoClick.current = false;
      return;
    }
    toggleReveal();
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
    <div className="philosophy-layout grid items-center gap-9 md:gap-11 lg:grid-cols-12 lg:gap-x-10 xl:gap-x-14">
      <div className="order-1 min-w-0 lg:col-span-5">
        <p className="philosophy-eyebrow mb-3 font-body text-[0.6875rem] font-medium tracking-[0.18em] uppercase md:mb-3.5 md:text-[0.75rem] md:tracking-[0.2em]">
          The outlier philosophy
        </p>

        <h2
          ref={headingRef}
          id="philosophy-heading"
          className="philosophy-results-heading relative font-display-hero"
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

        <p className="philosophy-pronunciation mt-2.5 font-body text-[0.9375rem] leading-none tracking-[0.02em] md:mt-3 md:text-[1.0625rem]">
          <span className="italic">/ˈaʊt.laɪ.ə/</span>
          <span className="philosophy-pronunciation-rule mx-2" aria-hidden="true">
            —
          </span>
          <span className="tracking-[0.08em] uppercase">noun</span>
        </p>

        <p className="philosophy-definition mt-3.5 max-w-sm font-body text-[clamp(1.125rem,1.8vw,1.375rem)] leading-snug tracking-[-0.015em] md:mt-4 md:leading-[1.4]">
          An individual who deviates from the norm.
        </p>

        <p className="philosophy-support mt-4 max-w-sm font-body text-[0.9375rem] leading-[1.65] md:mt-5 md:text-[1rem] md:leading-[1.65]">
          Different starting points. Same standard.
        </p>

        {/* Desktop CTA stays with the copy column */}
        <a
          href="/results/"
          className="group mt-10 hidden items-center justify-center gap-3 rounded-sm border border-white bg-white px-8 py-3.5 font-body text-[0.8125rem] font-semibold tracking-[0.08em] text-obsidian uppercase transition-[color,background-color,border-color] duration-200 ease-[var(--ease-out)] hover:border-ice hover:bg-ice hover:text-obsidian focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice lg:inline-flex"
        >
          <span className="inline-flex items-center gap-3">
            Explore results
            <span className="btn-arrow" aria-hidden="true">
              →
            </span>
          </span>
        </a>
      </div>

      <div className="order-2 min-w-0 lg:col-span-7">
        <div
          ref={galleryRef}
          className="philosophy-gallery relative mx-auto w-full max-w-[34rem] select-none lg:ml-auto lg:max-w-none"
          role="region"
          tabIndex={0}
          aria-roledescription="carousel"
          aria-labelledby="philosophy-heading"
          onPointerDown={onPointerDown}
          onKeyDown={onKeyDown}
        >
          {/* Soft depth behind the stack — desktop layered gallery only */}
          <div
            className="pointer-events-none absolute inset-[-8%_-6%] -z-0 hidden opacity-90 lg:block"
            aria-hidden="true"
          >
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_42%,rgba(38,40,44,0.55)_0%,rgba(8,9,11,0)_68%)]" />
          </div>

          <div className="philosophy-stack-frame relative z-[1] overflow-visible px-0 pb-0 pt-0 lg:px-7 lg:pb-2 lg:pt-4">
            <div className="philosophy-motion-shell">
            <div
              ref={stageRef}
              className="philosophy-stage relative aspect-[3/4] w-full overflow-visible sm:aspect-[4/5]"
            >
              {[...stack].reverse().map(({ depth, slide, slideIndex }) => {
                const isFront = depth === 0;
                const pose = stackPose[depth] ?? STACK_POSE[Math.min(depth, STACK_POSE.length - 1)]!;
                const drag = isFront && !outgoing ? dragX : 0;
                const dragRotate = isFront && !outgoing ? dragRotation(drag) : 0;

                let x = pose.x + (isFront ? drag : 0);
                let y = pose.y;
                let rot = pose.rot + dragRotate;
                let scale = pose.scale;
                let opacity = pose.opacity;

                if (isFront && incomingSettling && !reduceMotion) {
                  if (isDesktop) {
                    const back = STACK_POSE[1]!;
                    x = direction * 42 + back.x;
                    y = back.y;
                    rot = dragRotation(x);
                    scale = back.scale;
                    opacity = 1;
                  } else {
                    // Single resting card, but enter angled from the swipe side.
                    x = direction * enterTravelPx();
                    y = direction * 8;
                    rot = dragRotation(x);
                    scale = 0.985;
                    opacity = 1;
                  }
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
                      transformOrigin: 'center center',
                      opacity,
                      // Hold the angled enter pose for one paint, then ease to centre.
                      // No transition while dragging so the card tracks the finger 1:1.
                      ...(isFront && incomingSettling
                        ? { transition: 'none' }
                        : !dragging || !isFront
                          ? motionStyle
                          : undefined),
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
                      onToggleReveal={isFront ? onPhotoActivate : undefined}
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
                    transformOrigin: 'center center',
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
          </div>

          <div className="philosophy-gallery-meta relative z-30 mt-3.5 flex flex-col items-center gap-2.5 px-0 lg:mt-5 lg:gap-3.5 lg:px-7">
            <p
              className="philosophy-counter flex items-baseline justify-center gap-2 font-body tabular-nums tracking-[0.08em] uppercase"
              aria-live="polite"
            >
              <span className="philosophy-counter-active text-[1.375rem] font-semibold leading-none md:text-[1.5rem]">
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className="philosophy-counter-rule text-[0.75rem] md:text-[0.8125rem]">/</span>
              <span className="philosophy-counter-total text-[0.75rem] md:text-[0.8125rem]">
                {String(total).padStart(2, '0')}
              </span>
            </p>

            <p className="philosophy-hint text-center font-body text-[0.625rem] tracking-[0.16em] uppercase md:text-[0.6875rem]">
              Tap to transform · Swipe to explore
            </p>
          </div>

          <p id={liveId} className="sr-only" aria-live="polite">
            Showing {active.label}, outlier {active.outlierId},{' '}
            {phase === 'after' ? 'after photograph' : 'starting point photograph'}, transformation{' '}
            {index + 1} of {total}.
          </p>
        </div>

        {/* Mobile: CTA beneath gallery, full-width to content gutters */}
        <a
          href="/results/"
          className="group philosophy-mobile-cta mt-8 flex w-full items-center justify-center gap-3 rounded-sm border border-white bg-white px-7 py-3.5 font-body text-[0.75rem] font-semibold tracking-[0.08em] text-obsidian uppercase transition-[color,background-color,border-color] duration-200 ease-[var(--ease-out)] hover:border-ice hover:bg-ice hover:text-obsidian focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice lg:hidden"
        >
          <span className="inline-flex items-center gap-3">
            Explore results
            <span className="btn-arrow" aria-hidden="true">
              →
            </span>
          </span>
        </a>
      </div>

      <style>{`
        /* Obsidian campaign colours — explicit so mobile never inherits dark-on-dark */
        .philosophy-eyebrow {
          color: #59fffc;
        }
        .philosophy-results-heading {
          max-width: 100%;
          color: #ffffff;
          font-size: clamp(2.75rem, 8.5vw, 6.25rem);
          line-height: 0.88;
          letter-spacing: -0.045em;
          white-space: nowrap;
        }
        .philosophy-pronunciation {
          color: rgba(255, 255, 255, 0.5);
        }
        .philosophy-pronunciation-rule {
          color: rgba(255, 255, 255, 0.22);
        }
        .philosophy-definition {
          color: #ffffff;
        }
        .philosophy-support {
          color: rgba(255, 255, 255, 0.7);
        }
        .philosophy-counter-active {
          color: #59fffc;
        }
        .philosophy-counter-rule {
          color: rgba(255, 255, 255, 0.28);
        }
        .philosophy-counter-total {
          color: rgba(255, 255, 255, 0.45);
        }
        .philosophy-hint {
          color: rgba(255, 255, 255, 0.62);
        }

        /*
          Horizontal swipes are owned by JS; vertical page scroll remains browser-owned.
          Applied on the gallery AND the photo surface so Safari intersects the correct value
          from the actual touch target upward.
        */
        .philosophy-gallery,
        .philosophy-photo {
          touch-action: pan-y;
          -webkit-user-select: none;
          user-select: none;
        }

        .philosophy-photo {
          -webkit-tap-highlight-color: transparent;
          -webkit-touch-callout: none;
        }

        .philosophy-photo-card {
          box-shadow:
            0 10px 28px rgba(0, 0, 0, 0.28),
            0 3px 10px rgba(0, 0, 0, 0.16);
        }

        @media (max-width: 1023px) {
          .philosophy-layout {
            gap: 1.6875rem;
          }

          /*
            Motion shell: resting photo stays gutter-aligned, but angled transitions
            may travel into the gutter/viewport. The Philosophy section already uses
            overflow:hidden, so cards clip at the viewport edge — not the inset frame.
          */
          .philosophy-gallery {
            width: 100vw;
            max-width: 100vw;
            margin-left: calc(50% - 50vw);
            padding-inline: var(--gutter);
            box-sizing: border-box;
            overflow: visible;
          }

          .philosophy-stack-frame,
          .philosophy-motion-shell,
          .philosophy-stage {
            overflow: visible;
          }

          /*
            Vertical rotation room (~7°) without changing stationary spacing or
            photo aspect: padding expands the paint box; matching negative margin
            cancels layout gap above/below the resting gallery.
          */
          .philosophy-motion-shell {
            /* Room for continued rotation during exit (~12°+), cancelled from layout gap */
            margin-block: -2.25rem;
            padding-block: 2.25rem;
          }

          .philosophy-photo-card {
            box-shadow:
              0 6px 18px rgba(0, 0, 0, 0.22),
              0 2px 6px rgba(0, 0, 0, 0.12);
          }

          .philosophy-hint {
            color: rgba(255, 255, 255, 0.68);
          }
        }

        @media (min-width: 1024px) {
          .philosophy-hint {
            color: rgba(255, 255, 255, 0.4);
          }

          .philosophy-photo-card {
            box-shadow:
              0 18px 48px rgba(0, 0, 0, 0.48),
              0 6px 16px rgba(0, 0, 0, 0.28);
          }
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
  onToggleReveal,
}: {
  slide: TransformationPair;
  phase: RevealPhase;
  interactive: boolean;
  revealMs: number;
  reduceMotion: boolean;
  onNavigate?: (dir: Direction) => void;
  onSetPhase?: (phase: RevealPhase) => void;
  onToggleReveal?: () => void;
}) {
  const showingAfter = phase === 'after';
  const segmentMotion = reduceMotion
    ? undefined
    : `transform ${SEGMENT_MS}ms ${SEGMENT_EASING}`;
  const segmentLabelMotion = reduceMotion
    ? undefined
    : `color ${SEGMENT_MS}ms ${SEGMENT_EASING}`;

  return (
    <div className="philosophy-photo-card flex h-full w-full flex-col bg-white p-1.5 sm:p-2 md:p-3">
      <div
        data-photo-surface={interactive ? 'true' : undefined}
        className={`philosophy-photo relative min-h-0 flex-1 overflow-hidden bg-[#0c0e10] ${
          interactive ? 'cursor-pointer' : ''
        }`}
        role={interactive ? 'button' : undefined}
        tabIndex={interactive ? 0 : undefined}
        aria-label={
          interactive
            ? showingAfter
              ? 'Show before photograph'
              : 'Show after photograph'
            : undefined
        }
        onClick={interactive && onToggleReveal ? onToggleReveal : undefined}
        onKeyDown={
          interactive && onToggleReveal
            ? (event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  event.stopPropagation();
                  onToggleReveal();
                }
              }
            : undefined
        }
      >
        <img
          src={slide.afterSrc}
          alt={showingAfter ? slide.afterAlt : ''}
          width={612}
          height={955}
          draggable={false}
          decoding="async"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-top"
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
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-top"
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
