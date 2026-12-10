import { useEffect, useId, useState, type KeyboardEvent } from 'react';
import type { ExcuseItem } from '../../data/excuses';
import { ExcuseVisual } from './ExcuseVisuals';

type Props = {
  items: readonly ExcuseItem[];
};

export default function ExcusesShowcase({ items }: Props) {
  const baseId = useId();
  const [index, setIndex] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);
  const active = items[index] ?? items[0];

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduceMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  if (!items.length || !active) return null;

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

  const panelTransition = reduceMotion
    ? ''
    : 'transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]';

  return (
    <div className="excuses-showcase">
      <div className="max-w-3xl">
        <p className="mb-3 font-body text-[0.6875rem] font-medium tracking-[0.18em] text-obsidian/55 uppercase md:mb-3.5 md:text-[0.75rem] md:tracking-[0.2em]">
          The ØVERR1DE approach
        </p>
        <h2
          id="excuses-heading"
          className="font-display-section text-[clamp(2.35rem,6.5vw,4.75rem)] leading-[0.92] text-obsidian"
        >
          <span className="block">OVERRIDE YOUR</span>
          <span className="mt-1 block text-obsidian md:mt-1.5">EXCUSES.</span>
        </h2>
        <p className="mt-4 max-w-xl font-body text-[1.0625rem] leading-[1.65] text-obsidian/75 md:mt-5 md:text-[1.125rem] md:leading-[1.7]">
          Select what’s been holding you back and see how our coaching solves it.
        </p>
      </div>

      <div className="mt-10 grid items-start gap-8 lg:mt-14 lg:grid-cols-12 lg:gap-10 xl:gap-12">
        {/* Excuse list */}
        <div className="min-w-0 lg:col-span-5">
          <div
            className="border-t border-obsidian/10"
            role="tablist"
            aria-label="Common blockers"
            aria-orientation="vertical"
          >
            {items.map((item, i) => {
              const selected = i === index;
              const tabId = `${baseId}-tab-${item.id}`;
              const panelId = `${baseId}-panel-${item.id}`;
              return (
                <button
                  key={item.id}
                  id={tabId}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={panelId}
                  tabIndex={selected ? 0 : -1}
                  className={`group grid w-full grid-cols-[auto_1fr_auto] items-baseline gap-x-4 border-b border-obsidian/10 border-l-2 py-4 text-left transition-[color,background-color,border-color] duration-[var(--duration-hover)] ease-[var(--ease-out)] md:gap-x-5 md:py-5 ${
                    selected
                      ? 'border-l-ice bg-obsidian/[0.03]'
                      : 'border-l-transparent hover:bg-obsidian/[0.02]'
                  }`}
                  onClick={() => select(i)}
                  onKeyDown={(e) => onKeyDown(e, i)}
                >
                  <span
                    className={`pt-0.5 font-body text-[0.6875rem] tracking-[0.14em] tabular-nums uppercase transition-colors ${
                      selected ? 'text-obsidian' : 'text-obsidian/35'
                    }`}
                    aria-hidden="true"
                  >
                    {item.number}
                  </span>
                  <span
                    className={`font-functional text-[1.0625rem] leading-snug transition-colors md:text-[1.125rem] ${
                      selected ? 'text-obsidian' : 'text-obsidian/70'
                    }`}
                  >
                    {item.excuse}
                  </span>
                  <span
                    className={`inline-block h-1.5 w-1.5 rounded-full transition-colors ${
                      selected ? 'bg-ice' : 'bg-transparent'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>

          <div className="mt-8 hidden lg:block">
            <a
              href="/apply/"
              className="group btn-ice-fill inline-flex items-center justify-center gap-3 rounded-sm bg-ice px-7 py-3.5 font-body text-[0.8125rem] font-semibold tracking-[0.04em] text-obsidian uppercase md:px-9 md:py-4"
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
        </div>

        {/* Solution panel */}
        <div className="min-w-0 lg:col-span-7">
          <div
            id={`${baseId}-panel-${active.id}`}
            role="tabpanel"
            aria-labelledby={`${baseId}-tab-${active.id}`}
            className="overflow-hidden border border-obsidian/10 bg-ivory"
          >
            <div
              key={active.id}
              className={`grid gap-0 md:grid-cols-[1.05fr_0.95fr] ${panelTransition}`}
            >
              <div className="flex flex-col px-5 py-6 md:px-7 md:py-8">
                <p className="font-body text-[0.6875rem] font-medium tracking-[0.16em] text-obsidian/45 uppercase">
                  How coaching solves it
                </p>
                <h3 className="font-functional mt-3 text-[1.25rem] leading-snug text-obsidian md:text-[1.375rem] md:leading-[1.3]">
                  {active.solutionTitle}
                </h3>
                <p className="mt-3.5 font-body text-[0.9875rem] leading-[1.65] text-obsidian/72 md:mt-4 md:text-[1.0625rem] md:leading-[1.7]">
                  {active.solutionBody}
                </p>
                <ul className="mt-5 space-y-2.5 md:mt-6">
                  {active.bullets.map((bullet) => (
                    <li key={bullet} className="flex gap-3">
                      <span className="mt-2 h-1 w-1 shrink-0 bg-ice" aria-hidden="true" />
                      <span className="font-body text-[0.9375rem] leading-snug text-obsidian/80 md:text-[1rem]">
                        {bullet}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="min-h-[22rem] border-t border-obsidian/10 md:min-h-full md:border-t-0 md:border-l">
                <ExcuseVisual
                  visual={active.visual}
                  active
                  reduceMotion={reduceMotion}
                />
              </div>
            </div>
          </div>

          <div className="mt-6 lg:hidden">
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
        </div>
      </div>

      <style>{`
        @keyframes excuse-fade-up {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes excuse-draw-line {
          from { stroke-dashoffset: 220; }
          to { stroke-dashoffset: 0; }
        }
        .excuses-showcase .excuse-draw {
          stroke-dasharray: 220;
          animation: excuse-draw-line 700ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        @media (prefers-reduced-motion: reduce) {
          .excuses-showcase .excuse-draw,
          .excuses-showcase [style*='excuse-fade-up'] {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}
