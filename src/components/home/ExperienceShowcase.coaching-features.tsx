import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import type { ExperienceFeature } from '../../data/experience';
import { ExperienceVisual } from './ExperienceVisuals';

type Props = {
  features: readonly ExperienceFeature[];
};

export default function ExperienceShowcase({ features }: Props) {
  const baseId = useId();
  const [index, setIndex] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);
  const tablistRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number | null>(null);
  const active = features[index] ?? features[0];

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduceMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const root = tablistRef.current;
    if (!root) return;
    const selected = root.querySelector<HTMLElement>('[aria-selected="true"]');
    selected?.scrollIntoView({
      inline: 'center',
      block: 'nearest',
      behavior: reduceMotion ? 'auto' : 'smooth',
    });
  }, [index, reduceMotion]);

  if (!features.length || !active) return null;

  const select = (next: number) => {
    const clamped = ((next % features.length) + features.length) % features.length;
    setIndex(clamped);
  };

  const onFeatureKeyDown = (event: KeyboardEvent, i: number) => {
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
      select(features.length - 1);
    }
  };

  const transitionClass = reduceMotion
    ? ''
    : 'transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]';

  return (
    <div className="experience-showcase grid items-start gap-10 lg:grid-cols-12 lg:gap-8 xl:gap-9">
      {/* Intro + desktop feature list */}
      <div className="min-w-0 lg:col-span-5">
        <p className="mb-3 font-body text-[0.6875rem] font-medium tracking-[0.18em] text-obsidian/55 uppercase md:mb-3.5 md:text-[0.75rem] md:tracking-[0.2em]">
          The coaching experience
        </p>
        <h2
          id="experience-heading"
          className="font-display-section text-[clamp(2.35rem,6.5vw,4.75rem)] leading-[0.92] text-obsidian"
        >
          <span className="block lg:whitespace-nowrap">EVERY DETAIL.</span>
          <span className="mt-1 block md:mt-1.5 lg:whitespace-nowrap">DIALED IN.</span>
        </h2>
        <p className="mt-3.5 max-w-md font-body text-[1.0625rem] leading-[1.65] text-obsidian/75 md:mt-4 md:text-[1.125rem] md:leading-[1.7]">
          Premium online physique coaching delivered through a dedicated coaching experience —
          precise, accountable and continually refined.
        </p>

        <div className="mt-6 hidden border-t border-obsidian/10 lg:mt-7 lg:block" role="list">
          {features.map((feature, i) => {
            const expanded = i === index;
            const panelId = `${baseId}-panel-${feature.id}`;
            const buttonId = `${baseId}-button-${feature.id}`;
            return (
              <div key={feature.id} className="border-b border-obsidian/10" role="listitem">
                <h3>
                  <button
                    id={buttonId}
                    type="button"
                    className="grid w-full grid-cols-[auto_1fr] gap-x-4 py-3.5 text-left md:gap-x-5 md:py-4"
                    aria-expanded={expanded}
                    aria-controls={panelId}
                    aria-label={`${feature.number}. ${feature.title}`}
                    onClick={() => select(i)}
                    onKeyDown={(e) => onFeatureKeyDown(e, i)}
                  >
                    <span
                      className={`pt-0.5 font-body text-[0.6875rem] tracking-[0.14em] tabular-nums uppercase transition-colors ${
                        expanded ? 'text-obsidian' : 'text-obsidian/40'
                      }`}
                      aria-hidden="true"
                    >
                      {feature.number}
                    </span>
                    <span className="min-w-0">
                      <span
                        className={`font-functional block text-[1.0625rem] leading-snug transition-colors md:text-[1.125rem] ${
                          expanded ? 'text-obsidian' : 'text-obsidian/72'
                        }`}
                      >
                        {feature.title}
                      </span>
                    </span>
                  </button>
                </h3>
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  aria-hidden={!expanded}
                  className={`grid overflow-hidden ${transitionClass} ${
                    expanded
                      ? 'grid-rows-[1fr] opacity-100'
                      : 'pointer-events-none grid-rows-[0fr] opacity-0'
                  }`}
                >
                  <div className="min-h-0">
                    <p className="max-w-md pb-3.5 font-body text-[0.9375rem] leading-[1.65] text-obsidian/68 md:pb-4 md:text-[1rem] md:leading-[1.7]">
                      {feature.description}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop: CTA sits under the accordion, not below the tall device column */}
        <div className="mt-7 hidden lg:mt-8 lg:block">
          <a
            href="/online-coaching/"
            className="group inline-flex items-center justify-center gap-3 rounded-sm border border-obsidian/25 bg-transparent px-7 py-3.5 font-body text-[0.8125rem] font-semibold tracking-[0.04em] text-obsidian uppercase transition-[color,background-color,border-color] duration-[var(--duration-hover)] ease-[var(--ease-out)] hover:border-obsidian hover:bg-obsidian hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-obsidian md:px-9 md:py-4"
          >
            <span className="inline-flex items-center gap-3">
              Explore online coaching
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

      {/* Device + controls */}
      <div className="min-w-0 lg:col-span-7">
        {/*
          Desktop: offset past the eyebrow + headline so the phone top
          meets the supporting paragraph, keeping both columns cohesive.
        */}
        <div
          data-experience-device
          className="mx-auto flex w-full max-w-[20rem] flex-col items-center md:max-w-[22rem] lg:mt-[clamp(7.75rem,9.5vw,9.25rem)] lg:ml-auto lg:mr-0 xl:max-w-[23rem]"
        >
          <div
            className="relative w-full touch-pan-y rounded-[2rem] border border-obsidian/12 bg-obsidian px-3 pt-3 pb-3 md:rounded-[2.25rem] md:px-3.5 md:pt-3.5 md:pb-3.5"
            aria-live="polite"
            aria-atomic="true"
            onTouchStart={(e) => {
              touchStartX.current = e.changedTouches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              const start = touchStartX.current;
              const end = e.changedTouches[0]?.clientX;
              touchStartX.current = null;
              if (start == null || end == null) return;
              const delta = end - start;
              if (Math.abs(delta) < 48) return;
              select(delta < 0 ? index + 1 : index - 1);
            }}
          >
            <div className="relative overflow-hidden rounded-[1.5rem] bg-[#0c0e10] md:rounded-[1.75rem]">
              <div className="relative aspect-[9/19.5] w-full">
                {features.map((feature, i) => {
                  const isActive = i === index;
                  return (
                    <div
                      key={feature.id}
                      className={`absolute inset-0 ${transitionClass} ${
                        isActive ? 'opacity-100' : 'pointer-events-none opacity-0'
                      }`}
                      aria-hidden={!isActive}
                    >
                      <ExperienceVisual
                        featureId={feature.id}
                        active={isActive}
                        reduceMotion={reduceMotion}
                      />
                    </div>
                  );
                })}
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-center pt-3"
                  aria-hidden="true"
                >
                  <span className="h-5 w-24 rounded-full bg-black/55" />
                </div>
              </div>
            </div>
          </div>

          <div
            data-experience-controls
            className="mt-2.5 flex w-full items-center justify-between gap-3 md:mt-3"
          >
            <p className="font-body text-[0.6875rem] tracking-[0.14em] text-obsidian/40 tabular-nums uppercase">
              {active.number} / {String(features.length).padStart(2, '0')}
            </p>
            <div className="flex items-center gap-2">
              <NavButton
                label="Previous coaching feature"
                direction="prev"
                onClick={() => select(index - 1)}
              />
              <NavButton
                label="Next coaching feature"
                direction="next"
                onClick={() => select(index + 1)}
              />
            </div>
          </div>

          <div className="mt-7 w-full lg:hidden">
            <div
              ref={tablistRef}
              role="tablist"
              aria-label="Coaching features"
              className="flex snap-x snap-mandatory gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {features.map((feature, i) => {
                const selected = i === index;
                return (
                  <button
                    key={feature.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    tabIndex={selected ? 0 : -1}
                    className={`snap-center shrink-0 border px-3.5 py-2 font-body text-[0.75rem] tracking-[0.06em] uppercase transition-colors ${
                      selected
                        ? 'border-obsidian bg-obsidian text-white'
                        : 'border-obsidian/15 text-obsidian/65'
                    }`}
                    onClick={() => select(i)}
                    onKeyDown={(e) => onFeatureKeyDown(e, i)}
                  >
                    {feature.tabLabel}
                  </button>
                );
              })}
            </div>

            <div
              role="tabpanel"
              aria-label={active.title}
              className="mt-5 min-h-[5.5rem] border-t border-obsidian/10 pt-5"
            >
              <p className="font-functional text-[1.0625rem] leading-snug text-obsidian md:text-[1.125rem]">
                {active.title}
              </p>
              <p className="mt-2 font-body text-[0.9375rem] leading-[1.65] text-obsidian/68">
                {active.description}
              </p>
            </div>

            <div className="mt-6 lg:hidden">
              <a
                href="/online-coaching/"
                className="group inline-flex w-full items-center justify-center gap-3 rounded-sm border border-obsidian/25 bg-transparent px-7 py-3.5 font-body text-[0.8125rem] font-semibold tracking-[0.04em] text-obsidian uppercase transition-[color,background-color,border-color] duration-[var(--duration-hover)] ease-[var(--ease-out)] hover:border-obsidian hover:bg-obsidian hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-obsidian sm:w-auto"
              >
                <span className="inline-flex items-center gap-3">
                  Explore online coaching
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
      </div>

      <style>{`
        @keyframes exp-fade-up {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes exp-draw-line {
          from { stroke-dashoffset: 220; }
          to { stroke-dashoffset: 0; }
        }
        .experience-showcase .exp-line {
          stroke-dasharray: 220;
          animation: exp-draw-line 700ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        @media (prefers-reduced-motion: reduce) {
          .experience-showcase .exp-line,
          .experience-showcase [style*='exp-fade-up'] {
            animation: none !important;
          }
        }
      `}</style>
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
      className="inline-flex h-10 w-10 items-center justify-center border border-obsidian/20 text-obsidian transition-colors duration-200 hover:border-obsidian hover:bg-obsidian hover:text-white"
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
