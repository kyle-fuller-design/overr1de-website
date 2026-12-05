import { useEffect, useRef, useState, type ReactElement } from 'react';
import type { ExcuseVisualId } from '../../data/excuses';

type VisualProps = {
  /** Remount key from parent — animations play once per selection */
  playKey: string;
  reduceMotion: boolean;
};

/**
 * Large, minimal SVG motion graphics for the excuses panel.
 * Obsidian field · white / muted grey / Ice Teal strokes.
 * Animations are one-shot (no loops). Reduced motion → static end state.
 */

/** Illustrative session options - not fixed programme requirements */
const SESSION_DURATIONS = [30, 45, 60] as const;
const SESSION_DEFAULT = 45;
const WEEK_MINUTES = 7 * 24 * 60; // 10,080
const SESSIONS_PER_WEEK = 3;

type ScheduleSegment =
  | { kind: 'life'; h: string; tone: string }
  | { kind: 'gap'; h: string }
  | { kind: 'train' };

/**
 * Abstract day stacks - intentionally not time-scaled.
 * Sparse grey blocks suggest a normal week; teal marks illustrative sessions only.
 */
const WEEK_DAYS: readonly {
  key: string;
  label: string;
  train: boolean;
  segments: readonly ScheduleSegment[];
}[] = [
  {
    key: 'mon',
    label: 'Mon',
    train: true,
    segments: [
      { kind: 'life', h: '1.15rem', tone: 'bg-white/[0.14]' },
      { kind: 'gap', h: '0.35rem' },
      { kind: 'life', h: '0.7rem', tone: 'bg-white/[0.12]' },
      { kind: 'train' },
    ],
  },
  {
    key: 'tue',
    label: 'Tue',
    train: false,
    segments: [
      { kind: 'gap', h: '0.25rem' },
      { kind: 'life', h: '0.85rem', tone: 'bg-white/[0.13]' },
      { kind: 'life', h: '1.35rem', tone: 'bg-white/[0.16]' },
      { kind: 'gap', h: '0.3rem' },
      { kind: 'life', h: '0.55rem', tone: 'bg-white/[0.11]' },
    ],
  },
  {
    key: 'wed',
    label: 'Wed',
    train: true,
    segments: [
      { kind: 'life', h: '0.95rem', tone: 'bg-white/[0.15]' },
      { kind: 'train' },
      { kind: 'gap', h: '0.25rem' },
      { kind: 'life', h: '0.65rem', tone: 'bg-white/[0.12]' },
    ],
  },
  {
    key: 'thu',
    label: 'Thu',
    train: false,
    segments: [
      { kind: 'life', h: '0.6rem', tone: 'bg-white/[0.12]' },
      { kind: 'life', h: '1.2rem', tone: 'bg-white/[0.15]' },
      { kind: 'gap', h: '0.35rem' },
      { kind: 'life', h: '0.75rem', tone: 'bg-white/[0.13]' },
    ],
  },
  {
    key: 'fri',
    label: 'Fri',
    train: true,
    segments: [
      { kind: 'life', h: '1.05rem', tone: 'bg-white/[0.14]' },
      { kind: 'gap', h: '0.2rem' },
      { kind: 'life', h: '0.55rem', tone: 'bg-white/[0.11]' },
      { kind: 'train' },
    ],
  },
  {
    key: 'sat',
    label: 'Sat',
    train: false,
    segments: [
      { kind: 'gap', h: '0.45rem' },
      { kind: 'life', h: '0.8rem', tone: 'bg-white/[0.12]' },
      { kind: 'life', h: '1.25rem', tone: 'bg-white/[0.16]' },
    ],
  },
  {
    key: 'sun',
    label: 'Sun',
    train: false,
    segments: [
      { kind: 'life', h: '0.7rem', tone: 'bg-white/[0.11]' },
      { kind: 'gap', h: '0.4rem' },
      { kind: 'life', h: '1.1rem', tone: 'bg-white/[0.14]' },
      { kind: 'life', h: '0.5rem', tone: 'bg-white/[0.12]' },
    ],
  },
];

function easeOutCubic(t: number) {
  return 1 - (1 - t) ** 3;
}

function sessionBlockHeight(minutes: number) {
  if (minutes <= 30) return 'var(--schedule-train-sm)';
  if (minutes <= 45) return 'var(--schedule-train-md)';
  return 'var(--schedule-train-lg)';
}

function weekPercentLabel(weeklyMinutes: number) {
  return ((weeklyMinutes / WEEK_MINUTES) * 100).toFixed(1);
}

/** Entrance timeline (~1.35s). Opacity/transform only - no layout thrash. */
const SCHEDULE_COUNT_DELAY_MS = 680;
const SCHEDULE_COUNT_DURATION_MS = 520;
const SCHEDULE_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

/**
 * 1 - Weekly schedule diagram: training blocks fitted into a normal week.
 * Illustrative only - block heights are not a literal time scale.
 * Entrance plays once when ~30% visible; replays when navigating back to this excuse.
 */
export function ClockVisual({ playKey, reduceMotion }: VisualProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<number>(SESSION_DEFAULT);
  const [displayMinutes, setDisplayMinutes] = useState(reduceMotion ? SESSION_DEFAULT : 0);
  const [phase, setPhase] = useState<'pending' | 'playing' | 'done'>(
    reduceMotion ? 'done' : 'pending',
  );
  const displayRef = useRef(reduceMotion ? SESSION_DEFAULT : 0);
  const selectedRef = useRef(SESSION_DEFAULT);
  const phaseRef = useRef<'pending' | 'playing' | 'done'>(reduceMotion ? 'done' : 'pending');
  const animRaf = useRef(0);
  const countTimer = useRef(0);
  const doneTimer = useRef(0);
  const playedRef = useRef(false);
  const countStartedRef = useRef(false);

  const animateMinutesTo = (target: number, durationMs: number) => {
    window.cancelAnimationFrame(animRaf.current);
    if (reduceMotion || durationMs <= 0) {
      displayRef.current = target;
      setDisplayMinutes(target);
      return;
    }

    const from = displayRef.current;
    const t0 = performance.now();

    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / durationMs);
      const next = Math.round(from + (target - from) * easeOutCubic(t));
      displayRef.current = next;
      setDisplayMinutes(next);
      if (t < 1) animRaf.current = window.requestAnimationFrame(tick);
      else {
        displayRef.current = target;
        setDisplayMinutes(target);
      }
    };

    animRaf.current = window.requestAnimationFrame(tick);
  };

  const beginEntrance = () => {
    if (playedRef.current || reduceMotion) return;
    playedRef.current = true;
    phaseRef.current = 'playing';
    setPhase('playing');

    window.clearTimeout(countTimer.current);
    window.clearTimeout(doneTimer.current);
    countTimer.current = window.setTimeout(() => {
      countStartedRef.current = true;
      animateMinutesTo(selectedRef.current, SCHEDULE_COUNT_DURATION_MS);
      doneTimer.current = window.setTimeout(() => {
        phaseRef.current = 'done';
        setPhase('done');
      }, SCHEDULE_COUNT_DURATION_MS + 40);
    }, SCHEDULE_COUNT_DELAY_MS);
  };

  useEffect(() => {
    selectedRef.current = SESSION_DEFAULT;
    setSelected(SESSION_DEFAULT);
    window.cancelAnimationFrame(animRaf.current);
    window.clearTimeout(countTimer.current);
    window.clearTimeout(doneTimer.current);
    playedRef.current = false;
    countStartedRef.current = false;

    if (reduceMotion) {
      phaseRef.current = 'done';
      setPhase('done');
      displayRef.current = SESSION_DEFAULT;
      setDisplayMinutes(SESSION_DEFAULT);
      return;
    }

    phaseRef.current = 'pending';
    setPhase('pending');
    displayRef.current = 0;
    setDisplayMinutes(0);

    const el = stageRef.current;
    if (!el) return;

    const visibleEnough = (ratio?: number) => {
      if (typeof ratio === 'number') return ratio >= 0.3;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight || 0;
      if (rect.height <= 0 || vh <= 0) return false;
      const visible = Math.max(0, Math.min(rect.bottom, vh) - Math.max(rect.top, 0));
      return visible / rect.height >= 0.3;
    };

    const tryStart = (ratio?: number) => {
      if (!visibleEnough(ratio)) return false;
      beginEntrance();
      return true;
    };

    if (typeof IntersectionObserver === 'undefined') {
      tryStart();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting && tryStart(entry.intersectionRatio)) {
          observer.disconnect();
        }
      },
      { threshold: [0, 0.3, 0.45, 0.6, 1] },
    );

    observer.observe(el);

    // Catch "already in view" on mount / excuse remount without waiting for a scroll.
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        if (tryStart()) observer.disconnect();
      });
    });

    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      window.cancelAnimationFrame(animRaf.current);
      window.clearTimeout(countTimer.current);
      window.clearTimeout(doneTimer.current);
    };
    // Entrance restarts on playKey; selection is read from refs at count time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playKey, reduceMotion]);

  const selectDuration = (minutes: number) => {
    if (minutes === selected) return;
    selectedRef.current = minutes;
    setSelected(minutes);

    // Before the count-up starts, only update the target for the entrance sequence.
    if (phaseRef.current === 'pending' || !countStartedRef.current) return;

    animateMinutesTo(minutes, reduceMotion ? 0 : 340);
  };

  const weeklyTotal = displayMinutes * SESSIONS_PER_WEEK;
  const weekPercent = weekPercentLabel(weeklyTotal);
  const trainHeight = sessionBlockHeight(selected);
  let trainOrder = 0;

  const stageClass = [
    reduceMotion ? 'is-reduced' : '',
    phase === 'playing' || phase === 'done' ? 'is-entered' : '',
    phase === 'done' ? 'is-done' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      ref={stageRef}
      className={`excuse-stage excuse-schedule-stage relative flex h-full min-h-[25rem] flex-col items-center justify-center overflow-hidden bg-obsidian px-4 py-6 sm:px-5 md:min-h-[30rem] md:px-7 md:py-8 ${stageClass}`}
    >
      <div className="relative z-[1] flex w-full max-w-[22rem] flex-col items-center md:max-w-[24rem]">
        <div
          className="excuse-schedule-week w-full grid grid-cols-7 gap-1.5 sm:gap-2"
          aria-hidden="true"
        >
          {WEEK_DAYS.map((day, dayIndex) => {
            let lifeOrder = 0;
            const dayDelay = 40 + dayIndex * 48;
            return (
              <div
                key={day.key}
                className="excuse-schedule-day flex min-w-0 flex-col items-center"
                style={{ transitionDelay: `${dayDelay}ms` }}
              >
                <div className="excuse-schedule-column relative flex h-[7.25rem] w-full flex-col justify-start gap-[0.22rem] rounded-[2px] bg-[#141618] px-1 pb-1.5 pt-1.5 sm:h-[8rem] sm:gap-1 sm:px-1.5 sm:pb-2 sm:pt-2">
                  {day.segments.map((segment, segmentIndex) => {
                    if (segment.kind === 'gap') {
                      return (
                        <span
                          key={`${day.key}-gap-${segmentIndex}`}
                          className="block w-full shrink-0"
                          style={{ height: segment.h }}
                        />
                      );
                    }

                    if (segment.kind === 'train') {
                      const order = trainOrder;
                      trainOrder += 1;
                      return (
                        <span
                          key={`${day.key}-train`}
                          className="excuse-schedule-train block w-full shrink-0 rounded-[1px] bg-ice"
                          style={{
                            height: trainHeight,
                            transitionDelay: phase === 'done' || reduceMotion ? '0ms' : `${620 + order * 90}ms`,
                          }}
                        />
                      );
                    }

                    const order = lifeOrder;
                    lifeOrder += 1;
                    return (
                      <span
                        key={`${day.key}-life-${segmentIndex}`}
                        className={`excuse-schedule-life block w-full shrink-0 rounded-[1px] ${segment.tone}`}
                        style={{
                          height: segment.h,
                          transitionDelay: `${160 + dayIndex * 72 + order * 32}ms`,
                        }}
                      />
                    );
                  })}
                </div>
                <p
                  className={`excuse-schedule-day-label mt-1.5 font-body text-[0.5625rem] font-semibold tracking-[0.12em] uppercase sm:mt-2 sm:text-[0.625rem] ${
                    day.train ? 'text-ice' : 'text-white/35'
                  }`}
                >
                  {day.label}
                </p>
              </div>
            );
          })}
        </div>

        <div className="excuse-schedule-legend mt-3.5 flex w-full items-center justify-center gap-5 sm:mt-4">
          <span className="inline-flex items-center gap-2 font-body text-[0.5625rem] font-medium tracking-[0.14em] text-white/40 uppercase sm:text-[0.625rem]">
            <span className="h-2 w-2 rounded-[1px] bg-white/20" aria-hidden="true" />
            Daily life
          </span>
          <span className="inline-flex items-center gap-2 font-body text-[0.5625rem] font-medium tracking-[0.14em] text-white/40 uppercase sm:text-[0.625rem]">
            <span className="h-2 w-2 rounded-[1px] bg-ice" aria-hidden="true" />
            Training
          </span>
        </div>

        <div
          className="excuse-schedule-selector mt-4 grid w-full grid-cols-3 overflow-hidden rounded-[2px] border border-white/10 bg-[#1b1d21] md:mt-5"
          role="radiogroup"
          aria-label="Illustrative training duration"
          data-excuse-no-swipe
        >
          {SESSION_DURATIONS.map((minutes) => {
            const isActive = minutes === selected;
            return (
              <button
                key={minutes}
                type="button"
                role="radio"
                aria-checked={isActive}
                className={`px-2 py-2.5 font-body text-[0.625rem] font-semibold tracking-[0.14em] uppercase transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] md:text-[0.6875rem] ${
                  isActive
                    ? 'bg-ice text-obsidian'
                    : 'bg-transparent text-white/45 hover:text-white/70'
                }`}
                onClick={() => selectDuration(minutes)}
              >
                {minutes} MIN
              </button>
            );
          })}
        </div>

        <div className="excuse-schedule-copy mx-auto mt-5 max-w-[20rem] text-center md:mt-6">
          <h3 className="excuse-schedule-percent font-display text-[1.125rem] leading-none tracking-[-0.02em] text-white uppercase md:text-[1.25rem]">
            Just <span className="text-ice tabular-nums">{weekPercent}%</span> of your week.
          </h3>
          <p className="mt-2 font-body text-[0.9375rem] leading-[1.55] text-white/55 md:text-[1rem]">
            Training built around your life.
          </p>
        </div>
      </div>

      <style>{`
        .excuse-schedule-stage {
          --schedule-train-sm: 1.05rem;
          --schedule-train-md: 1.35rem;
          --schedule-train-lg: 1.65rem;
        }
        @media (min-width: 640px) {
          .excuse-schedule-stage {
            --schedule-train-sm: 1.2rem;
            --schedule-train-md: 1.55rem;
            --schedule-train-lg: 1.9rem;
          }
        }

        /* Pending: reserve layout, hide motion layers */
        .excuse-schedule-legend,
        .excuse-schedule-selector,
        .excuse-schedule-copy {
          opacity: 0;
          transform: translateY(6px);
        }

        .excuse-schedule-day {
          opacity: 0;
          transform: translateY(10px);
        }

        .excuse-schedule-life {
          opacity: 0;
          transform: scaleY(0.45);
          transform-origin: top center;
        }

        .excuse-schedule-train {
          opacity: 0;
          transform: scaleY(0.2);
          transform-origin: center;
        }

        /* Playing / complete */
        .excuse-schedule-stage.is-entered .excuse-schedule-day {
          opacity: 1;
          transform: none;
          transition:
            opacity 340ms ${SCHEDULE_EASE},
            transform 340ms ${SCHEDULE_EASE};
        }

        .excuse-schedule-stage.is-entered .excuse-schedule-life {
          opacity: 1;
          transform: none;
          transition:
            opacity 280ms ${SCHEDULE_EASE},
            transform 280ms ${SCHEDULE_EASE};
        }

        .excuse-schedule-stage.is-entered .excuse-schedule-train {
          opacity: 1;
          transform: none;
          transition:
            opacity 360ms ${SCHEDULE_EASE},
            transform 360ms ${SCHEDULE_EASE},
            height 340ms ${SCHEDULE_EASE};
        }

        .excuse-schedule-stage.is-entered .excuse-schedule-legend {
          opacity: 1;
          transform: none;
          transition:
            opacity 360ms ${SCHEDULE_EASE} 780ms,
            transform 360ms ${SCHEDULE_EASE} 780ms;
        }

        .excuse-schedule-stage.is-entered .excuse-schedule-selector {
          opacity: 1;
          transform: none;
          transition:
            opacity 360ms ${SCHEDULE_EASE} 860ms,
            transform 360ms ${SCHEDULE_EASE} 860ms;
        }

        .excuse-schedule-stage.is-entered .excuse-schedule-copy {
          opacity: 1;
          transform: none;
          transition:
            opacity 380ms ${SCHEDULE_EASE} 980ms,
            transform 380ms ${SCHEDULE_EASE} 980ms;
        }

        /* After entrance, duration toggles only animate height / numbers */
        .excuse-schedule-stage.is-done .excuse-schedule-train {
          transition:
            height 340ms ${SCHEDULE_EASE};
          transition-delay: 0ms;
        }

        .excuse-schedule-stage.is-reduced .excuse-schedule-day,
        .excuse-schedule-stage.is-reduced .excuse-schedule-life,
        .excuse-schedule-stage.is-reduced .excuse-schedule-train,
        .excuse-schedule-stage.is-reduced .excuse-schedule-legend,
        .excuse-schedule-stage.is-reduced .excuse-schedule-selector,
        .excuse-schedule-stage.is-reduced .excuse-schedule-copy {
          opacity: 1 !important;
          transform: none !important;
          transition: none !important;
        }

        @media (prefers-reduced-motion: reduce) {
          .excuse-schedule-day,
          .excuse-schedule-life,
          .excuse-schedule-train,
          .excuse-schedule-legend,
          .excuse-schedule-selector,
          .excuse-schedule-copy {
            opacity: 1 !important;
            transform: none !important;
            transition: none !important;
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}

/** 12 weeks × 7 days — horizontal habit field (illustrative, not adherence data) */
const HABIT_WEEKS = 12;
const HABIT_DAYS = 7;
const HABIT_TOTAL = HABIT_WEEKS * HABIT_DAYS; // 84
const HABIT_CELL = 14;
const HABIT_GAP = 4;

/** 0 miss · 1 imperfect · 2 on track */
type HabitLevel = 0 | 1 | 2;

const HABIT_MISS = 0 as const;
const HABIT_PARTIAL = 1 as const;
const HABIT_FULL = 2 as const;

/**
 * Final grid: ~55% Ice Teal (46), ~30% muted teal (25), ~15% charcoal (13).
 * Hand-scattered so imperfect days still read as contribution — no stripes/checkerboard.
 * Index = week * 7 + day (week → column).
 */
const HABIT_MISS_SET = new Set<number>([
  5, 11, 18, 26, 33, 40, 47, 52, 59, 66, 73, 79, 83,
]);
const HABIT_PARTIAL_SET = new Set<number>([
  1, 3, 8, 10, 14, 17, 20, 23, 27, 30, 34, 37, 41, 44, 48, 51, 55, 58, 61, 64, 68, 71, 75, 78, 81,
]);

function habitLevel(i: number): HabitLevel {
  if (HABIT_MISS_SET.has(i)) return HABIT_MISS;
  if (HABIT_PARTIAL_SET.has(i)) return HABIT_PARTIAL;
  return HABIT_FULL;
}

const HABIT_LEVELS: HabitLevel[] = Array.from({ length: HABIT_TOTAL }, (_, i) => habitLevel(i));

/** Reveal order: soft diagonal wave across weeks (organic, not left-to-right stripes). */
const HABIT_REVEAL_ORDER = Array.from({ length: HABIT_TOTAL }, (_, i) => i).sort((a, b) => {
  const wa = Math.floor(a / HABIT_DAYS);
  const da = a % HABIT_DAYS;
  const wb = Math.floor(b / HABIT_DAYS);
  const db = b % HABIT_DAYS;
  const scoreA = wa * 1.15 + da * 0.55 + ((wa * 3 + da * 5) % 7) * 0.08;
  const scoreB = wb * 1.15 + db * 0.55 + ((wb * 3 + db * 5) % 7) * 0.08;
  return scoreA - scoreB;
});

const HABIT_ANIM_MS = 1320;
const HABIT_CELL_EASE_MS = 180;

/** 2 — Three-state habit field (consistency over perfection) */
export function CalendarVisual({ playKey, reduceMotion }: VisualProps) {
  const [shown, setShown] = useState<(HabitLevel | null)[]>(() =>
    Array.from({ length: HABIT_TOTAL }, (_, i) => (reduceMotion ? HABIT_LEVELS[i]! : null)),
  );

  useEffect(() => {
    if (reduceMotion) {
      setShown([...HABIT_LEVELS]);
      return;
    }

    setShown(Array.from({ length: HABIT_TOTAL }, () => null));

    const t0 = performance.now();
    let raf = 0;

    const frame = (now: number) => {
      const elapsed = now - t0;
      const progress = Math.min(1, elapsed / HABIT_ANIM_MS);
      // Ease-out so the last cells still arrive crisply inside the window
      const eased = 1 - (1 - progress) ** 1.55;
      const count = Math.min(HABIT_TOTAL, Math.ceil(eased * HABIT_TOTAL));

      const next: (HabitLevel | null)[] = Array.from({ length: HABIT_TOTAL }, () => null);
      for (let i = 0; i < count; i++) {
        const idx = HABIT_REVEAL_ORDER[i]!;
        next[idx] = HABIT_LEVELS[idx]!;
      }
      setShown(next);

      if (progress < 1) {
        raf = window.requestAnimationFrame(frame);
      } else {
        setShown([...HABIT_LEVELS]);
      }
    };

    raf = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(raf);
  }, [playKey, reduceMotion]);

  const gridW = HABIT_WEEKS * HABIT_CELL + (HABIT_WEEKS - 1) * HABIT_GAP;
  const gridH = HABIT_DAYS * HABIT_CELL + (HABIT_DAYS - 1) * HABIT_GAP;

  return (
    <div
      key={playKey}
      className={`excuse-stage excuse-habit-stage relative flex h-full min-h-[26rem] flex-col items-center justify-center overflow-hidden bg-obsidian px-6 py-8 md:min-h-[32rem] md:px-8 md:py-10 ${
        reduceMotion ? 'is-reduced' : ''
      }`}
    >
      <div className="relative z-[1] w-full max-w-[20rem] md:max-w-[22.5rem]">
        <div className="flex items-baseline justify-between gap-3">
          <p className="font-body text-[0.625rem] font-medium tracking-[0.16em] text-white/35 uppercase md:text-[0.6875rem]">
            Week 01
          </p>
          <p className="font-body text-[0.625rem] font-medium tracking-[0.16em] text-white/35 uppercase md:text-[0.6875rem]">
            Week 12
          </p>
        </div>

        <svg
          viewBox={`0 0 ${gridW} ${gridH}`}
          className="excuse-habit-grid mt-4 h-auto w-full md:mt-5"
          role="img"
          aria-label="Illustrative twelve-week habit field with on-track, imperfect and missed days"
        >
          {Array.from({ length: HABIT_TOTAL }, (_, i) => {
            const week = Math.floor(i / HABIT_DAYS);
            const day = i % HABIT_DAYS;
            const x = week * (HABIT_CELL + HABIT_GAP);
            const y = day * (HABIT_CELL + HABIT_GAP);
            const level = shown[i];
            const stateClass =
              level === HABIT_FULL
                ? ' is-full'
                : level === HABIT_PARTIAL
                  ? ' is-partial'
                  : level === HABIT_MISS
                    ? ' is-miss'
                    : '';
            return (
              <rect
                key={i}
                x={x}
                y={y}
                width={HABIT_CELL}
                height={HABIT_CELL}
                className={`excuse-habit-cell${stateClass}`}
              />
            );
          })}
        </svg>

        <ul
          className="excuse-habit-legend mt-3.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 md:mt-4"
          aria-label="Habit day states"
        >
          <li className="flex items-center gap-1.5">
            <span className="inline-block size-2 shrink-0 bg-[#59fffc]" aria-hidden="true" />
            <span className="font-body text-[0.5625rem] tracking-[0.12em] text-white/40 uppercase md:text-[0.625rem]">
              On track
            </span>
          </li>
          <li className="flex items-center gap-1.5">
            <span className="inline-block size-2 shrink-0 bg-[#246b6b]" aria-hidden="true" />
            <span className="font-body text-[0.5625rem] tracking-[0.12em] text-white/40 uppercase md:text-[0.625rem]">
              Imperfect
            </span>
          </li>
          <li className="flex items-center gap-1.5">
            <span
              className="inline-block size-2 shrink-0 bg-[#1b1d21] ring-1 ring-white/15"
              aria-hidden="true"
            />
            <span className="font-body text-[0.5625rem] tracking-[0.12em] text-white/40 uppercase md:text-[0.625rem]">
              Missed
            </span>
          </li>
        </ul>

        <div className="excuse-habit-copy mx-auto mt-7 max-w-[20rem] text-center md:mt-8">
          <h3 className="font-display text-[1.125rem] leading-none tracking-[-0.02em] text-white md:text-[1.25rem]">
            CONSISTENCY OVER PERFECTION.
          </h3>
          <p className="mt-2.5 font-body text-[0.9375rem] leading-[1.55] text-white/55 md:text-[1rem]">
            You don't need perfect days. You need habits you can return to.
          </p>
        </div>
      </div>

      <style>{`
        .excuse-habit-cell {
          fill: #121416;
          opacity: 0.35;
          transition:
            fill ${HABIT_CELL_EASE_MS}ms cubic-bezier(0.22, 1, 0.36, 1),
            opacity ${HABIT_CELL_EASE_MS}ms cubic-bezier(0.22, 1, 0.36, 1);
        }
        .excuse-habit-cell.is-full {
          fill: #59fffc;
          opacity: 1;
        }
        .excuse-habit-cell.is-partial {
          fill: #246b6b;
          opacity: 1;
        }
        .excuse-habit-cell.is-miss {
          fill: #1b1d21;
          opacity: 1;
        }

        .excuse-habit-legend {
          opacity: 0;
          animation: excuse-habit-fade-in 360ms cubic-bezier(0.22, 1, 0.36, 1) 980ms both;
        }
        .excuse-habit-copy {
          opacity: 0;
          animation: excuse-habit-fade-in 400ms cubic-bezier(0.22, 1, 0.36, 1) 1100ms both;
        }
        @keyframes excuse-habit-fade-in {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .excuse-habit-stage.is-reduced .excuse-habit-cell {
          transition: none !important;
        }
        .excuse-habit-stage.is-reduced .excuse-habit-legend,
        .excuse-habit-stage.is-reduced .excuse-habit-copy {
          animation: none !important;
          opacity: 1;
          transform: none;
        }

        @media (prefers-reduced-motion: reduce) {
          .excuse-habit-cell {
            transition: none !important;
          }
          .excuse-habit-legend,
          .excuse-habit-copy {
            animation: none !important;
            opacity: 1;
            transform: none;
          }
        }
      `}</style>
    </div>
  );
}

/** Segment proportions — visual only, no gram/% callouts */
const RING_R = 42;
const RING_C = 2 * Math.PI * RING_R;
const RING_P = RING_C * 0.4;
const RING_CARBS = RING_C * 0.35;
const RING_FAT = RING_C * 0.25;

const MACRO_COLORS = {
  protein: '#59fffc',
  carbs: 'rgba(255,255,255,0.78)',
  fats: 'rgba(184,192,199,0.55)',
} as const;

const MACRO_LABELS = [
  { key: 'protein', label: 'Protein', color: MACRO_COLORS.protein },
  { key: 'carbs', label: 'Carbs', color: MACRO_COLORS.carbs },
  { key: 'fats', label: 'Fats', color: MACRO_COLORS.fats },
] as const;

/** Illustrative P / C / F segment weights per meal — no numeric callouts */
const MEAL_BARS = [
  { slot: 'Breakfast', segments: [0.34, 0.42, 0.24] },
  { slot: 'Lunch', segments: [0.42, 0.36, 0.22] },
  { slot: 'Dinner', segments: [0.38, 0.32, 0.3] },
  { slot: 'Snack', segments: [0.28, 0.4, 0.32] },
] as const;

/**
 * 3 — Compact macros summary + segmented meal bars.
 * Previous ring→branches treatment preserved conceptually in git history;
 * bars+list archive: ExcuseVisuals.nutrition-bars.tsx
 */
export function MacrosVisual({ playKey, reduceMotion }: VisualProps) {
  return (
    <div
      key={playKey}
      className={`excuse-stage excuse-nutrition-stage relative flex h-full min-h-[26rem] flex-col items-center justify-center overflow-hidden bg-obsidian px-5 py-8 md:min-h-[32rem] md:px-7 md:py-10 ${
        reduceMotion ? 'is-reduced' : ''
      }`}
    >
      <div className="relative z-[1] w-full max-w-[19.5rem] md:max-w-[21rem]">
        {/* Macro summary card */}
        <div className="excuse-nutrition-card flex items-center gap-5 rounded-[10px] border border-white/[0.1] bg-[#1b1d21] px-4 py-4 md:gap-6 md:px-5 md:py-5">
          <div className="relative size-[5.75rem] shrink-0 md:size-[6.25rem]">
            <svg viewBox="0 0 112 112" className="absolute inset-0 h-full w-full" aria-hidden="true">
              <circle
                cx="56"
                cy="56"
                r={RING_R}
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="7"
              />
              <circle
                className="excuse-nutrition-seg excuse-nutrition-seg-p"
                cx="56"
                cy="56"
                r={RING_R}
                fill="none"
                stroke={MACRO_COLORS.protein}
                strokeWidth="7"
                strokeDasharray={`0 ${RING_C}`}
                transform="rotate(-90 56 56)"
                style={{ ['--len' as string]: RING_P, ['--gap' as string]: RING_C - RING_P }}
              />
              <circle
                className="excuse-nutrition-seg excuse-nutrition-seg-c"
                cx="56"
                cy="56"
                r={RING_R}
                fill="none"
                stroke={MACRO_COLORS.carbs}
                strokeWidth="7"
                strokeDasharray={`0 ${RING_C}`}
                strokeDashoffset={-RING_P}
                transform="rotate(-90 56 56)"
                style={{ ['--len' as string]: RING_CARBS, ['--gap' as string]: RING_C - RING_CARBS }}
              />
              <circle
                className="excuse-nutrition-seg excuse-nutrition-seg-f"
                cx="56"
                cy="56"
                r={RING_R}
                fill="none"
                stroke={MACRO_COLORS.fats}
                strokeWidth="7"
                strokeDasharray={`0 ${RING_C}`}
                strokeDashoffset={-(RING_P + RING_CARBS)}
                transform="rotate(-90 56 56)"
                style={{ ['--len' as string]: RING_FAT, ['--gap' as string]: RING_C - RING_FAT }}
              />
            </svg>
            <div className="excuse-nutrition-core pointer-events-none absolute inset-0 flex items-center justify-center">
              <p className="font-display text-[0.6875rem] leading-none tracking-[-0.02em] text-white md:text-[0.75rem]">
                MACROS
              </p>
            </div>
          </div>

          <ul className="excuse-nutrition-labels flex min-w-0 flex-1 flex-col gap-2.5" aria-label="Macro categories">
            {MACRO_LABELS.map((item, i) => (
              <li
                key={item.key}
                className={`excuse-nutrition-label excuse-nutrition-label-${i} flex items-center gap-2.5`}
              >
                <span
                  className="size-1.5 shrink-0 rounded-[1px]"
                  style={{ backgroundColor: item.color }}
                  aria-hidden="true"
                />
                <span className="font-body text-[0.6875rem] font-medium tracking-[0.12em] text-white/70 uppercase md:text-[0.75rem]">
                  {item.label}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Meal bars */}
        <ul className="mt-5 flex flex-col gap-2.5 md:mt-6 md:gap-3" aria-label="Illustrative meal composition">
          {MEAL_BARS.map((meal, i) => (
            <li
              key={meal.slot}
              className={`excuse-nutrition-meal excuse-nutrition-meal-${i} grid grid-cols-[4.75rem_1fr] items-center gap-3 md:grid-cols-[5.25rem_1fr] md:gap-3.5`}
            >
              <span className="font-body text-[0.625rem] font-medium tracking-[0.12em] text-white/45 uppercase md:text-[0.6875rem]">
                {meal.slot}
              </span>
              <div
                className="flex h-[5px] w-full overflow-hidden rounded-[1px] md:h-1.5"
                aria-hidden="true"
              >
                <span
                  className="h-full"
                  style={{ width: `${meal.segments[0] * 100}%`, backgroundColor: MACRO_COLORS.protein }}
                />
                <span
                  className="h-full"
                  style={{ width: `${meal.segments[1] * 100}%`, backgroundColor: MACRO_COLORS.carbs }}
                />
                <span
                  className="h-full"
                  style={{ width: `${meal.segments[2] * 100}%`, backgroundColor: MACRO_COLORS.fats }}
                />
              </div>
            </li>
          ))}
        </ul>

        <div className="excuse-nutrition-copy mx-auto mt-8 max-w-[18rem] text-center md:mt-9">
          <h3 className="font-display text-[1.125rem] leading-none tracking-[-0.02em] text-white md:text-[1.25rem]">
            NUTRITION. SIMPLIFIED.
          </h3>
          <p className="mt-2.5 font-body text-[0.9375rem] leading-[1.55] text-white/55 md:text-[1rem]">
            Personalised nutrition targets and meal plans.
          </p>
        </div>
      </div>

      <style>{`
        .excuse-nutrition-card {
          opacity: 0;
          animation: excuse-nutrition-fade 380ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        .excuse-nutrition-seg {
          animation: excuse-nutrition-seg 520ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .excuse-nutrition-seg-p { animation-delay: 40ms; }
        .excuse-nutrition-seg-c { animation-delay: 90ms; }
        .excuse-nutrition-seg-f { animation-delay: 140ms; }
        @keyframes excuse-nutrition-seg {
          from { stroke-dasharray: 0 999; }
          to { stroke-dasharray: var(--len) var(--gap); }
        }

        .excuse-nutrition-core {
          opacity: 0;
          animation: excuse-nutrition-fade 320ms cubic-bezier(0.22, 1, 0.36, 1) 120ms both;
        }

        .excuse-nutrition-label {
          opacity: 0;
          animation: excuse-nutrition-fade 320ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .excuse-nutrition-label-0 { animation-delay: 140ms; }
        .excuse-nutrition-label-1 { animation-delay: 180ms; }
        .excuse-nutrition-label-2 { animation-delay: 220ms; }

        .excuse-nutrition-meal {
          opacity: 0;
          animation: excuse-nutrition-fade 280ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .excuse-nutrition-meal-0 { animation-delay: 520ms; }
        .excuse-nutrition-meal-1 { animation-delay: 620ms; }
        .excuse-nutrition-meal-2 { animation-delay: 720ms; }
        .excuse-nutrition-meal-3 { animation-delay: 820ms; }

        .excuse-nutrition-copy {
          opacity: 0;
          animation: excuse-nutrition-fade 360ms cubic-bezier(0.22, 1, 0.36, 1) 960ms both;
        }

        @keyframes excuse-nutrition-fade {
          from { opacity: 0; transform: translateY(5px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .excuse-nutrition-stage.is-reduced .excuse-nutrition-card,
        .excuse-nutrition-stage.is-reduced .excuse-nutrition-seg,
        .excuse-nutrition-stage.is-reduced .excuse-nutrition-core,
        .excuse-nutrition-stage.is-reduced .excuse-nutrition-label,
        .excuse-nutrition-stage.is-reduced .excuse-nutrition-meal,
        .excuse-nutrition-stage.is-reduced .excuse-nutrition-copy {
          animation: none !important;
        }
        .excuse-nutrition-stage.is-reduced .excuse-nutrition-seg {
          stroke-dasharray: var(--len) var(--gap);
        }
        .excuse-nutrition-stage.is-reduced .excuse-nutrition-card,
        .excuse-nutrition-stage.is-reduced .excuse-nutrition-core,
        .excuse-nutrition-stage.is-reduced .excuse-nutrition-label,
        .excuse-nutrition-stage.is-reduced .excuse-nutrition-meal,
        .excuse-nutrition-stage.is-reduced .excuse-nutrition-copy {
          opacity: 1;
          transform: none;
        }

        @media (prefers-reduced-motion: reduce) {
          .excuse-nutrition-card,
          .excuse-nutrition-seg,
          .excuse-nutrition-core,
          .excuse-nutrition-label,
          .excuse-nutrition-meal,
          .excuse-nutrition-copy {
            animation: none !important;
          }
          .excuse-nutrition-seg {
            stroke-dasharray: var(--len) var(--gap);
          }
          .excuse-nutrition-card,
          .excuse-nutrition-core,
          .excuse-nutrition-label,
          .excuse-nutrition-meal,
          .excuse-nutrition-copy {
            opacity: 1;
            transform: none;
          }
        }
      `}</style>
    </div>
  );
}

/**
 * 4 — Horizontal system-alignment tracks (conceptual, not scored).
 * Uneven pillars → coordinated system under coaching.
 */
const SYSTEM_SEGMENTS = 12;

type SystemFill = { ice: number; muted: number };

const SYSTEM_ROWS = [
  {
    label: 'Training',
    start: { ice: 9, muted: 1 },
    end: { ice: 10, muted: 1 },
  },
  {
    label: 'Nutrition',
    start: { ice: 1, muted: 3 },
    end: { ice: 8, muted: 2 },
  },
  {
    label: 'Sleep',
    start: { ice: 0, muted: 3 },
    end: { ice: 8, muted: 2 },
  },
  {
    label: 'Recovery',
    start: { ice: 1, muted: 4 },
    end: { ice: 9, muted: 1 },
  },
  {
    label: 'Structure',
    start: { ice: 0, muted: 2 },
    end: { ice: 9, muted: 2 },
  },
] as const;

type SystemSegmentTone = 'ice' | 'muted' | 'off';

function systemSegmentTone(fill: SystemFill, index: number): SystemSegmentTone {
  if (index < fill.ice) return 'ice';
  if (index < fill.ice + fill.muted) return 'muted';
  return 'off';
}

function lerpFill(a: SystemFill, b: SystemFill, t: number): SystemFill {
  return {
    ice: Math.round(a.ice + (b.ice - a.ice) * t),
    muted: Math.round(a.muted + (b.muted - a.muted) * t),
  };
}

export function GraphVisual({ playKey, reduceMotion }: VisualProps) {
  const [fills, setFills] = useState<SystemFill[]>(() =>
    SYSTEM_ROWS.map((row) => (reduceMotion ? { ...row.end } : { ...row.start })),
  );

  useEffect(() => {
    if (reduceMotion) {
      setFills(SYSTEM_ROWS.map((row) => ({ ...row.end })));
      return;
    }

    setFills(SYSTEM_ROWS.map((row) => ({ ...row.start })));

    const t0 = performance.now();
    let raf = 0;

    const HOLD_END = 480;
    const ROW_STAGGER = 145;
    const ROW_DURATION = 520;
    const MORPH_END = HOLD_END + (SYSTEM_ROWS.length - 1) * ROW_STAGGER + ROW_DURATION;

    const frame = (now: number) => {
      const elapsed = now - t0;

      if (elapsed < HOLD_END) {
        setFills(SYSTEM_ROWS.map((row) => ({ ...row.start })));
      } else if (elapsed < MORPH_END) {
        setFills(
          SYSTEM_ROWS.map((row, i) => {
            const local = (elapsed - HOLD_END - i * ROW_STAGGER) / ROW_DURATION;
            if (local <= 0) return { ...row.start };
            if (local >= 1) return { ...row.end };
            return lerpFill(row.start, row.end, easeOutCubic(local));
          }),
        );
      } else {
        setFills(SYSTEM_ROWS.map((row) => ({ ...row.end })));
        return;
      }

      raf = window.requestAnimationFrame(frame);
    };

    raf = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(raf);
  }, [playKey, reduceMotion]);

  return (
    <div
      key={playKey}
      className={`excuse-stage excuse-system-stage relative flex h-full min-h-[26rem] flex-col items-center justify-center overflow-hidden bg-obsidian px-5 py-8 md:min-h-[32rem] md:px-7 md:py-10 ${
        reduceMotion ? 'is-reduced' : ''
      }`}
    >
      {/* Subtle technical grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.022]"
        aria-hidden="true"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.9) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.9) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      <div className="relative z-[1] w-full max-w-[20.5rem] md:max-w-[22.5rem]">
        <ul
          className="excuse-system-list flex flex-col gap-4 md:gap-5"
          aria-label="Conceptual system alignment across training, nutrition, sleep, recovery and structure"
        >
          {SYSTEM_ROWS.map((row, rowIndex) => {
            const fill = fills[rowIndex] ?? row.start;
            return (
              <li
                key={row.label}
                className={`excuse-system-row excuse-system-row-${rowIndex} grid grid-cols-[4.75rem_minmax(0,1fr)] items-center gap-x-3 sm:grid-cols-[5.5rem_minmax(0,1fr)] sm:gap-x-4`}
              >
                <span className="truncate font-body text-[0.625rem] font-medium tracking-[0.12em] text-white/55 uppercase sm:text-[0.6875rem]">
                  {row.label}
                </span>
                <div
                  className="grid h-2 w-full grid-cols-12 gap-[2px] sm:h-2.5"
                  aria-hidden="true"
                >
                  {Array.from({ length: SYSTEM_SEGMENTS }, (_, i) => {
                    const tone = systemSegmentTone(fill, i);
                    return (
                      <span
                        key={i}
                        className={`excuse-system-seg excuse-system-seg--${tone} min-w-0`}
                      />
                    );
                  })}
                </div>
              </li>
            );
          })}
        </ul>

        <div className="excuse-system-copy mx-auto mt-8 max-w-[20rem] text-center md:mt-9">
          <h3 className="font-display text-[1.125rem] leading-none tracking-[-0.02em] text-white md:text-[1.25rem]">
            EVERY ELEMENT. ALIGNED.
          </h3>
          <p className="mt-2.5 font-body text-[0.9375rem] leading-[1.55] text-white/55 md:text-[1rem]">
            Training hard is only part of the equation.
          </p>
        </div>
      </div>

      <style>{`
        .excuse-system-row {
          opacity: 0;
          animation: excuse-system-fade 360ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .excuse-system-row-0 { animation-delay: 40ms; }
        .excuse-system-row-1 { animation-delay: 80ms; }
        .excuse-system-row-2 { animation-delay: 120ms; }
        .excuse-system-row-3 { animation-delay: 160ms; }
        .excuse-system-row-4 { animation-delay: 200ms; }

        .excuse-system-seg {
          display: block;
          height: 100%;
          border-radius: 1px;
          transition: background-color 180ms cubic-bezier(0.22, 1, 0.36, 1);
        }
        .excuse-system-seg--ice { background-color: #59fffc; }
        .excuse-system-seg--muted { background-color: #246b6b; }
        .excuse-system-seg--off { background-color: #1b1d21; }

        .excuse-system-copy {
          opacity: 0;
          animation: excuse-system-fade 400ms cubic-bezier(0.22, 1, 0.36, 1) 1620ms both;
        }

        @keyframes excuse-system-fade {
          from { opacity: 0; transform: translateY(5px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .excuse-system-stage.is-reduced .excuse-system-row,
        .excuse-system-stage.is-reduced .excuse-system-copy {
          animation: none !important;
          opacity: 1;
          transform: none;
        }
        .excuse-system-stage.is-reduced .excuse-system-seg {
          transition: none !important;
        }

        @media (prefers-reduced-motion: reduce) {
          .excuse-system-row,
          .excuse-system-copy {
            animation: none !important;
            opacity: 1;
            transform: none;
          }
          .excuse-system-seg {
            transition: none !important;
          }
        }
      `}</style>
    </div>
  );
}

/**
 * 5 — Navigation diagram: confusion → clear direction (conceptual).
 * Charcoal false routes, then a single Ice Teal path from START to GOAL.
 */
const NAV_FALSE_PATHS = [
  {
    id: 'a',
    d: 'M40 176 H96 V132 H64 V96 H108',
    len: 220,
  },
  {
    id: 'b',
    d: 'M40 176 V140 H128 V168 H176 V148',
    len: 240,
  },
  {
    id: 'c',
    d: 'M40 176 H72 V112 H148 V88 H124 V56',
    len: 260,
  },
] as const;

const NAV_TRUE_PATH = {
  d: 'M40 176 H92 V128 H152 V76 H208 V40 H248',
  len: 340,
} as const;

const NAV_TRUE_MARKERS = [
  { x: 92, y: 176 },
  { x: 92, y: 128 },
  { x: 152, y: 128 },
  { x: 152, y: 76 },
  { x: 208, y: 76 },
  { x: 208, y: 40 },
] as const;

export function RoadmapVisual({ playKey, reduceMotion }: VisualProps) {
  return (
    <div
      key={playKey}
      className={`excuse-stage excuse-nav-stage relative flex h-full min-h-[26rem] flex-col items-center justify-center overflow-hidden bg-obsidian px-5 py-8 md:min-h-[32rem] md:px-7 md:py-10 ${
        reduceMotion ? 'is-reduced' : ''
      }`}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.028]"
        aria-hidden="true"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.9) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.9) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />

      <div className="relative z-[1] w-full max-w-[20.5rem] md:max-w-[22.5rem]">
        <svg
          viewBox="0 0 288 220"
          className="excuse-nav-svg mx-auto h-auto w-full"
          role="img"
          aria-label="Conceptual navigation diagram: false routes give way to a clear path from start to goal"
        >
          {/* False routes */}
          <g className="excuse-nav-false" aria-hidden="true">
            {NAV_FALSE_PATHS.map((path, i) => (
              <path
                key={path.id}
                className={`excuse-nav-false-path excuse-nav-false-path-${i}`}
                d={path.d}
                fill="none"
                stroke="#2a2e33"
                strokeWidth="1.75"
                strokeLinecap="square"
                strokeLinejoin="miter"
                style={{ ['--path-len' as string]: path.len }}
              />
            ))}
            {/* Dead-end ticks */}
            <g className="excuse-nav-dead">
              <path d="M102 96 H114 M108 90 V102" stroke="#2a2e33" strokeWidth="1.25" />
              <path d="M170 148 H182 M176 142 V154" stroke="#2a2e33" strokeWidth="1.25" />
              <path d="M118 56 H130 M124 50 V62" stroke="#2a2e33" strokeWidth="1.25" />
            </g>
          </g>

          {/* True route */}
          <path
            className="excuse-nav-true-path"
            d={NAV_TRUE_PATH.d}
            fill="none"
            stroke="#59fffc"
            strokeWidth="2"
            strokeLinecap="square"
            strokeLinejoin="miter"
            style={{ ['--path-len' as string]: NAV_TRUE_PATH.len }}
            aria-hidden="true"
          />

          {NAV_TRUE_MARKERS.map((m, i) => (
            <circle
              key={`${m.x}-${m.y}`}
              className={`excuse-nav-marker excuse-nav-marker-${i}`}
              cx={m.x}
              cy={m.y}
              r="2.25"
              fill="#59fffc"
              aria-hidden="true"
            />
          ))}

          {/* Start */}
          <g className="excuse-nav-start">
            <circle cx="40" cy="176" r="4.5" fill="#59fffc" />
            <circle cx="40" cy="176" r="8" fill="none" stroke="rgba(89,255,252,0.35)" strokeWidth="1" />
            <text
              x="40"
              y="198"
              textAnchor="middle"
              fill="rgba(255,255,255,0.5)"
              style={{
                fontFamily: 'var(--font-body)',
                fontSize: '9px',
                fontWeight: 500,
                letterSpacing: '0.16em',
              }}
            >
              START
            </text>
          </g>

          {/* Goal / target */}
          <g className="excuse-nav-goal">
            <circle
              className="excuse-nav-goal-ring"
              cx="248"
              cy="40"
              r="11"
              fill="none"
              stroke="#59fffc"
              strokeWidth="1.25"
            />
            <circle
              className="excuse-nav-goal-ring-inner"
              cx="248"
              cy="40"
              r="6.5"
              fill="none"
              stroke="rgba(89,255,252,0.45)"
              strokeWidth="1"
            />
            <circle className="excuse-nav-goal-core" cx="248" cy="40" r="3" fill="#59fffc" />
            <text
              x="248"
              y="22"
              textAnchor="middle"
              fill="rgba(255,255,255,0.5)"
              style={{
                fontFamily: 'var(--font-body)',
                fontSize: '9px',
                fontWeight: 500,
                letterSpacing: '0.16em',
              }}
            >
              GOAL
            </text>
          </g>
        </svg>

        <div className="excuse-nav-copy mx-auto mt-7 max-w-[18rem] text-center md:mt-8">
          <h3 className="font-display text-[1.125rem] leading-none tracking-[-0.02em] text-white md:text-[1.25rem]">
            CLARITY OVER CONFUSION.
          </h3>
          <p className="mt-2.5 font-body text-[0.9375rem] leading-[1.55] text-white/55 md:text-[1rem]">
            A clear plan from day one.
          </p>
        </div>
      </div>

      <style>{`
        .excuse-nav-start,
        .excuse-nav-goal {
          opacity: 0;
          animation: excuse-nav-fade 360ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .excuse-nav-start { animation-delay: 40ms; }
        .excuse-nav-goal { animation-delay: 120ms; }

        .excuse-nav-false-path {
          stroke-dasharray: var(--path-len);
          stroke-dashoffset: var(--path-len);
          animation: excuse-nav-draw 420ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .excuse-nav-false-path-0 { animation-delay: 280ms; }
        .excuse-nav-false-path-1 { animation-delay: 340ms; }
        .excuse-nav-false-path-2 { animation-delay: 400ms; }

        .excuse-nav-dead {
          opacity: 0;
          animation: excuse-nav-fade 280ms cubic-bezier(0.22, 1, 0.36, 1) 620ms both;
        }

        .excuse-nav-true-path {
          stroke-dasharray: var(--path-len);
          stroke-dashoffset: var(--path-len);
          animation: excuse-nav-draw 720ms cubic-bezier(0.22, 1, 0.36, 1) 680ms both;
        }

        .excuse-nav-marker {
          opacity: 0;
          animation: excuse-nav-fade 240ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .excuse-nav-marker-0 { animation-delay: 780ms; }
        .excuse-nav-marker-1 { animation-delay: 860ms; }
        .excuse-nav-marker-2 { animation-delay: 940ms; }
        .excuse-nav-marker-3 { animation-delay: 1040ms; }
        .excuse-nav-marker-4 { animation-delay: 1140ms; }
        .excuse-nav-marker-5 { animation-delay: 1240ms; }

        .excuse-nav-false {
          animation: excuse-nav-dim 400ms cubic-bezier(0.22, 1, 0.36, 1) 1380ms both;
        }

        .excuse-nav-goal-ring {
          transform-box: fill-box;
          transform-origin: center;
          animation: excuse-nav-pulse 520ms cubic-bezier(0.22, 1, 0.36, 1) 1420ms both;
        }

        .excuse-nav-copy {
          opacity: 0;
          animation: excuse-nav-fade 400ms cubic-bezier(0.22, 1, 0.36, 1) 1560ms both;
        }

        @keyframes excuse-nav-draw {
          to { stroke-dashoffset: 0; }
        }
        @keyframes excuse-nav-fade {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes excuse-nav-dim {
          from { opacity: 1; }
          to { opacity: 0.38; }
        }
        @keyframes excuse-nav-pulse {
          0% { opacity: 1; transform: scale(1); }
          45% { opacity: 1; transform: scale(1.12); }
          100% { opacity: 1; transform: scale(1); }
        }

        .excuse-nav-stage.is-reduced .excuse-nav-start,
        .excuse-nav-stage.is-reduced .excuse-nav-goal,
        .excuse-nav-stage.is-reduced .excuse-nav-false-path,
        .excuse-nav-stage.is-reduced .excuse-nav-dead,
        .excuse-nav-stage.is-reduced .excuse-nav-true-path,
        .excuse-nav-stage.is-reduced .excuse-nav-marker,
        .excuse-nav-stage.is-reduced .excuse-nav-false,
        .excuse-nav-stage.is-reduced .excuse-nav-goal-ring,
        .excuse-nav-stage.is-reduced .excuse-nav-copy {
          animation: none !important;
        }
        .excuse-nav-stage.is-reduced .excuse-nav-false-path,
        .excuse-nav-stage.is-reduced .excuse-nav-true-path {
          stroke-dashoffset: 0;
        }
        .excuse-nav-stage.is-reduced .excuse-nav-start,
        .excuse-nav-stage.is-reduced .excuse-nav-goal,
        .excuse-nav-stage.is-reduced .excuse-nav-dead,
        .excuse-nav-stage.is-reduced .excuse-nav-marker,
        .excuse-nav-stage.is-reduced .excuse-nav-copy {
          opacity: 1;
        }
        .excuse-nav-stage.is-reduced .excuse-nav-false {
          opacity: 0.38;
        }
        .excuse-nav-stage.is-reduced .excuse-nav-goal-ring {
          opacity: 1;
          transform: none;
        }

        @media (prefers-reduced-motion: reduce) {
          .excuse-nav-start,
          .excuse-nav-goal,
          .excuse-nav-false-path,
          .excuse-nav-dead,
          .excuse-nav-true-path,
          .excuse-nav-marker,
          .excuse-nav-false,
          .excuse-nav-goal-ring,
          .excuse-nav-copy {
            animation: none !important;
          }
          .excuse-nav-false-path,
          .excuse-nav-true-path {
            stroke-dashoffset: 0;
          }
          .excuse-nav-start,
          .excuse-nav-goal,
          .excuse-nav-dead,
          .excuse-nav-marker,
          .excuse-nav-copy {
            opacity: 1;
          }
          .excuse-nav-false { opacity: 0.38; }
          .excuse-nav-goal-ring { opacity: 1; transform: none; }
        }
      `}</style>
    </div>
  );
}

const visualMap: Record<ExcuseVisualId, (props: VisualProps) => ReactElement> = {
  clock: ClockVisual,
  calendar: CalendarVisual,
  macros: MacrosVisual,
  graph: GraphVisual,
  roadmap: RoadmapVisual,
};

export function ExcuseVisual({
  visual,
  playKey,
  reduceMotion,
}: {
  visual: ExcuseVisualId;
  playKey: string;
  reduceMotion: boolean;
}) {
  const Comp = visualMap[visual];
  return <Comp playKey={playKey} reduceMotion={reduceMotion} />;
}
