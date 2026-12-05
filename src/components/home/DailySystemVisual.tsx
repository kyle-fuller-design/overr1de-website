import { useEffect, useMemo, useRef, useState } from 'react';

/**
 * Ascending column heights (left → right).
 * Stepped / compounding growth — accumulation of actions, not a linear promise.
 */
const COLUMN_HEIGHTS = [
  1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 5, 5, 6, 6, 7, 8, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 19, 21,
] as const;

const CELL = 14;
const GAP = 4;
const PILLARS = ['TRAIN', 'FUEL', 'RECOVER', 'REPEAT'] as const;

type Block = {
  id: number;
  col: number;
  level: number;
  x: number;
  y: number; // SVG y from top
};

function buildBlocks(stageH: number): Block[] {
  const blocks: Block[] = [];
  let id = 0;
  COLUMN_HEIGHTS.forEach((height, col) => {
    for (let level = 0; level < height; level++) {
      const x = col * (CELL + GAP);
      const bottom = level * (CELL + GAP);
      blocks.push({
        id: id++,
        col,
        level,
        x,
        y: stageH - bottom - CELL,
      });
    }
  });
  return blocks;
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

type Props = {
  className?: string;
};

export default function DailySystemVisual({ className = '' }: Props) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [progress, setProgress] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);

  const cols = COLUMN_HEIGHTS.length;
  const maxHeight = Math.max(...COLUMN_HEIGHTS);
  const stageW = cols * CELL + (cols - 1) * GAP;
  const stageH = maxHeight * CELL + (maxHeight - 1) * GAP;

  const blocks = useMemo(() => buildBlocks(stageH), [stageH]);
  const total = blocks.length;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduceMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      setProgress(1);
      return;
    }

    const stage = stageRef.current;
    if (!stage) return;

    let raf = 0;

    const measure = () => {
      raf = 0;
      const rect = stage.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      // Natural scroll window — no sticky capture / scroll hijacking.
      const start = vh * 0.85;
      const end = vh * 0.3;
      const raw = (start - rect.top) / (start - end);
      setProgress(clamp(raw, 0, 1));
    };

    const onScroll = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    window.addEventListener('resize', onScroll, { passive: true });

    // Backup trigger when scroll events are sparse (embedded browsers / programmatic scroll)
    const io = new IntersectionObserver(() => onScroll(), {
      threshold: [0, 0.1, 0.25, 0.5, 0.75, 1],
    });
    io.observe(stage);

    return () => {
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onScroll);
      io.disconnect();
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [reduceMotion]);

  const eased = 1 - Math.pow(1 - progress, 2.2);
  const visible = reduceMotion ? total : Math.round(eased * total);

  return (
    <div className={`daily-system ${className}`} aria-labelledby="daily-system-heading">
      <div className="mx-auto max-w-5xl text-center">
        <p className="mb-4 font-body text-[0.6875rem] font-medium tracking-[0.2em] text-white/50 uppercase md:mb-5 md:text-[0.75rem] md:tracking-[0.22em]">
          The ØVERR1DE mentality
        </p>

        <h2
          id="daily-system-heading"
          className="font-display-hero daily-system-headline mx-auto text-balance"
        >
          <span className="block text-white">BUILT DAILY.</span>
          <span className="mt-1 block text-ice md:mt-1.5">NOT OVERNIGHT.</span>
        </h2>

        <p className="mx-auto mt-5 max-w-xl font-body text-[1.0625rem] leading-[1.65] text-white/65 md:mt-6 md:text-[1.125rem] md:leading-[1.7]">
          Small decisions. Repeated actions. Extraordinary change.
        </p>
      </div>

      <div className="relative mx-auto mt-14 w-full max-w-3xl md:mt-16 lg:mt-20" ref={stageRef}>
        <svg
          viewBox={`0 0 ${stageW} ${stageH}`}
          className="daily-system-svg mx-auto block h-auto w-full"
          role="img"
          aria-label={`Accumulation of daily actions — ${visible} of ${total} blocks`}
        >
          {blocks.map((block) => {
            const on = block.id < visible;
            const nearFrontier = block.id >= visible - 12 && block.id < visible;
            const lateCol = block.col >= cols - 5;
            const ice = on && (nearFrontier || (lateCol && block.level >= Math.floor(maxHeight * 0.45)));

            return (
              <rect
                key={block.id}
                x={block.x}
                y={block.y}
                width={CELL}
                height={CELL}
                className={`daily-system-block${on ? ' is-on' : ''}${ice ? ' is-ice' : ''}`}
              />
            );
          })}
        </svg>

        <div className="mt-4 flex items-center justify-between md:mt-5">
          <p className="font-body text-[0.625rem] font-medium tracking-[0.16em] text-white/35 uppercase md:text-[0.6875rem]">
            Day 01
          </p>
          <p className="font-body text-[0.625rem] font-medium tracking-[0.16em] text-ice/85 uppercase md:text-[0.6875rem]">
            Day 84
          </p>
        </div>
      </div>

      <div className="mx-auto mt-14 max-w-2xl text-center md:mt-16">
        <p
          className="font-body text-[0.6875rem] font-medium tracking-[0.2em] text-white/40 uppercase md:text-[0.75rem] md:tracking-[0.22em]"
          aria-label={PILLARS.join(', ')}
        >
          {PILLARS.map((label, i) => (
            <span key={label}>
              {i > 0 ? (
                <span className="mx-2.5 text-white/20 md:mx-3.5" aria-hidden="true">
                  |
                </span>
              ) : null}
              <span>{label}</span>
            </span>
          ))}
        </p>

        <p className="mt-5 font-functional text-[1.0625rem] leading-snug tracking-[-0.01em] text-white/85 md:mt-6 md:text-[1.125rem]">
          Build the system. Trust the process.
        </p>
      </div>

      <style>{`
        .daily-system-headline {
          font-size: clamp(2.85rem, 9.5vw, 6.75rem);
          line-height: 0.9;
          letter-spacing: -0.045em;
        }

        @media (min-width: 768px) {
          .daily-system-headline {
            font-size: clamp(4.25rem, 8.2vw, 7rem);
          }
        }

        .daily-system-svg {
          overflow: visible;
        }

        .daily-system-block {
          fill: transparent;
          opacity: 0;
          transition:
            opacity 260ms cubic-bezier(0.22, 1, 0.36, 1),
            fill 260ms cubic-bezier(0.22, 1, 0.36, 1);
        }

        .daily-system-block.is-on {
          opacity: 1;
          fill: #2a2e33;
        }

        .daily-system-block.is-on.is-ice {
          fill: #59fffc;
        }

        @media (prefers-reduced-motion: reduce) {
          .daily-system-block {
            transition: none !important;
          }
        }
      `}</style>
    </div>
  );
}
