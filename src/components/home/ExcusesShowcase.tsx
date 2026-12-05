import { useEffect, useId, useState, type KeyboardEvent } from 'react';
import type { ExcuseItem } from '../../data/excuses';
import { ExcuseVisual } from './ExcuseVisuals';
import ExcusesMobileCarousel from './ExcusesMobileCarousel';

type Props = {
  items: readonly ExcuseItem[];
};

const DESKTOP_MQ = '(min-width: 1024px)';

export default function ExcusesShowcase({ items }: Props) {
  const baseId = useId();
  const [index, setIndex] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [isDesktop, setIsDesktop] = useState<boolean | null>(null);
  const active = items[index] ?? items[0];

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
    };
  }, []);

  if (!items.length || !active) return null;

  // Avoid mounting both experiences (heavy visuals) — wait for breakpoint
  if (isDesktop === null) {
    return <div className="excuses-showcase min-h-[28rem]" aria-hidden="true" />;
  }

  if (!isDesktop) {
    return (
      <div className="excuses-showcase">
        <ExcusesMobileCarousel items={items} reduceMotion={reduceMotion} />
      </div>
    );
  }

  const select = (next: number) => {
    const clamped = ((next % items.length) + items.length) % items.length;
    setIndex(clamped);
  };

  const onKeyDown = (event: KeyboardEvent, i: number) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      event.preventDefault();
      select(i + 1);
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      event.preventDefault();
      select(i - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      select(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      select(items.length - 1);
    }
  };

  const ctaClassName =
    'group excuse-cta inline-flex items-center justify-center gap-3 rounded-sm bg-obsidian px-7 py-3.5 font-body text-[0.8125rem] font-semibold tracking-[0.04em] text-white uppercase md:px-9 md:py-4';

  const ctaInner = (
    <span className="excuse-cta__label inline-flex items-center gap-3">
      Start your transformation
      <span className="btn-arrow excuse-cta__arrow" aria-hidden="true">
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
  );

  return (
    <div className="excuses-showcase">
      <div className="grid grid-cols-[minmax(0,0.42fr)_minmax(0,0.58fr)] grid-rows-[auto_1fr_auto] items-stretch gap-x-10 gap-y-0 xl:gap-x-12">
        <div className="col-start-1 row-start-1 min-w-0">
          <p className="mb-3 font-body text-[0.6875rem] font-medium tracking-[0.18em] text-obsidian/55 uppercase md:mb-3.5 md:text-[0.75rem] md:tracking-[0.2em]">
            The ØVERR1DE approach
          </p>
          <h2
            id="excuses-heading"
            className="font-display-section text-[clamp(2rem,3.6vw,3.15rem)] leading-[0.94] text-obsidian xl:text-[clamp(2.15rem,3.2vw,3.35rem)]"
          >
            <span className="block">OVERRIDE YOUR</span>
            <span className="mt-1 block md:mt-1.5">EXCUSES.</span>
          </h2>
        </div>

        <div className="col-start-1 row-start-2 mt-8 min-w-0">
          <div
            className="border-t border-obsidian/[0.06]"
            role="tablist"
            aria-label="Common roadblocks"
            aria-orientation="vertical"
          >
            {items.map((item, i) => {
              const selected = i === index;
              const tabId = `${baseId}-tab-${item.id}`;
              const panelId = `${baseId}-panel`;
              return (
                <button
                  key={item.id}
                  id={tabId}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={panelId}
                  tabIndex={selected ? 0 : -1}
                  className={`excuse-tab group grid w-full grid-cols-[auto_1fr_auto] items-center gap-x-4 border-b border-obsidian/[0.06] py-5 text-left transition-[color,background-color,font-weight] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] md:gap-x-5 md:py-6 ${
                    selected
                      ? 'bg-[#E4E2DE] text-obsidian'
                      : 'bg-transparent text-obsidian/55 hover:bg-obsidian/[0.035]'
                  }`}
                  onClick={() => select(i)}
                  onKeyDown={(e) => onKeyDown(e, i)}
                >
                  <span
                    className={`pl-4 pt-px font-body text-[0.6875rem] tracking-[0.14em] tabular-nums uppercase transition-colors duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] md:pl-5 ${
                      selected ? 'font-semibold text-obsidian' : 'font-medium text-obsidian/35'
                    }`}
                    aria-hidden="true"
                  >
                    {item.number}
                  </span>
                  <span
                    className={`font-functional text-[1.0625rem] leading-snug transition-[color,font-weight] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] md:text-[1.125rem] ${
                      selected ? 'font-semibold text-obsidian' : 'font-medium text-obsidian/55'
                    }`}
                  >
                    {item.excuse}
                  </span>
                  <span
                    className={`pr-4 text-obsidian transition-opacity duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] md:pr-5 ${
                      selected ? 'opacity-100' : 'opacity-0'
                    }`}
                    aria-hidden="true"
                  >
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="block">
                      <path
                        d="M2 6h8M7 3l3 3-3 3"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="square"
                        strokeLinejoin="miter"
                      />
                    </svg>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="col-start-2 row-span-3 row-start-1 min-w-0 self-stretch">
          <div
            id={`${baseId}-panel`}
            role="tabpanel"
            aria-labelledby={`${baseId}-tab-${active.id}`}
            className="flex h-full min-h-[30rem] flex-col overflow-hidden rounded-[6px] border border-obsidian/10"
          >
            <div className="min-h-[30rem] flex-1">
              <ExcuseVisual
                visual={active.visual}
                playKey={active.id}
                reduceMotion={reduceMotion}
              />
            </div>

            {active.visual !== 'clock' &&
            active.visual !== 'calendar' &&
            active.visual !== 'macros' &&
            active.visual !== 'graph' &&
            active.visual !== 'roadmap' ? (
              <div
                key={`copy-${active.id}`}
                className={`border-t border-obsidian/10 bg-ivory px-6 py-6 md:px-8 md:py-7 ${
                  reduceMotion ? '' : 'excuse-copy-in'
                }`}
              >
                <h3 className="font-functional text-[1.25rem] leading-snug text-obsidian md:text-[1.375rem]">
                  {active.headline}
                </h3>
                <p className="mt-2 max-w-lg font-body text-[0.9875rem] leading-[1.6] text-obsidian/70 md:text-[1.0625rem] md:leading-[1.65]">
                  {active.support}
                </p>
              </div>
            ) : null}
          </div>
        </div>

        <div className="col-start-1 row-start-3 mt-8 min-w-0 self-end">
          <a href="/apply" className={`${ctaClassName} w-full sm:w-auto`}>
            {ctaInner}
          </a>
        </div>
      </div>

      <style>{`
        .excuse-tab:focus-visible {
          outline: 2px solid color-mix(in srgb, var(--color-obsidian) 42%, transparent);
          outline-offset: -2px;
        }

        .excuse-cta {
          position: relative;
          overflow: hidden;
          isolation: isolate;
          background-color: var(--color-obsidian);
          color: var(--color-white);
        }

        .excuse-cta__label {
          position: relative;
          z-index: 2;
        }

        .excuse-cta__arrow {
          color: var(--color-ice);
          transition: color var(--duration-med) var(--ease-out);
        }

        .excuse-cta::before {
          content: '';
          position: absolute;
          inset: 0;
          z-index: 1;
          pointer-events: none;
          background-color: var(--color-ice);
          transform: translateX(-101%) skewX(-12deg);
          transform-origin: center;
          width: 120%;
          left: -10%;
          transition: transform var(--duration-med) var(--ease-out);
        }

        .excuse-cta:hover,
        .excuse-cta:focus-visible {
          color: var(--color-obsidian);
        }

        .excuse-cta:hover .excuse-cta__arrow,
        .excuse-cta:focus-visible .excuse-cta__arrow {
          color: var(--color-obsidian);
        }

        .excuse-cta:hover::before,
        .excuse-cta:focus-visible::before {
          transform: translateX(0) skewX(-12deg);
        }

        .excuse-cta:focus-visible {
          outline: 2px solid var(--color-ice);
          outline-offset: 3px;
        }

        .excuse-copy-in {
          animation: excuse-copy-in 380ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        @keyframes excuse-copy-in {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .excuses-showcase.is-reduced .excuse-copy-in {
          animation: none !important;
        }

        @media (prefers-reduced-motion: reduce) {
          .excuse-copy-in {
            animation: none !important;
          }

          .excuse-cta::before {
            transition: none;
            transform: none;
            opacity: 0;
            width: 100%;
            left: 0;
          }

          .excuse-cta:hover::before,
          .excuse-cta:focus-visible::before {
            opacity: 1;
          }

          .excuse-cta__arrow {
            transition: none;
          }
        }
      `}</style>
    </div>
  );
}
