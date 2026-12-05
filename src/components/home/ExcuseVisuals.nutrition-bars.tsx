/**
 * PRESERVED nutrition visual (macro bars + vertical meal list) for comparison.
 * Active treatment: MacrosVisual in ExcuseVisuals.tsx (connected ring diagram).
 * Not mounted on the homepage.
 */
type VisualProps = {
  playKey: string;
  reduceMotion: boolean;
};

const MACRO_BARS = [
  { id: 'protein', label: 'Protein', value: '180g', width: '88%', tone: 'ice' as const },
  { id: 'carbs', label: 'Carbs', value: '210g', width: '72%', tone: 'white' as const },
  { id: 'fats', label: 'Fats', value: '65g', width: '48%', tone: 'muted' as const },
] as const;

const EXAMPLE_MEALS = [
  { slot: 'Breakfast', meal: 'Eggs on toast with avocado' },
  { slot: 'Lunch', meal: 'Chicken, rice & veg' },
  { slot: 'Snack', meal: 'Greek yoghurt, berries & granola' },
  { slot: 'Evening', meal: 'Protein snack' },
] as const;

/** 3 — Macros → practical example day (illustrative targets / meals) */
export function MacrosVisual({ playKey, reduceMotion }: VisualProps) {
  return (
    <div
      key={playKey}
      className={`excuse-stage excuse-nutrition-stage relative flex h-full min-h-[26rem] flex-col items-center justify-center overflow-hidden bg-obsidian px-6 py-8 md:min-h-[32rem] md:px-8 md:py-10 ${
        reduceMotion ? 'is-reduced' : ''
      }`}
    >
      <div className="relative z-[1] w-full max-w-[20rem] md:max-w-[22.5rem]">
        <p className="font-body text-[0.625rem] font-medium tracking-[0.16em] text-white/35 uppercase md:text-[0.6875rem]">
          Daily targets
        </p>

        <ul className="mt-4 space-y-3.5 md:mt-5 md:space-y-4" aria-label="Illustrative macro targets">
          {MACRO_BARS.map((bar, i) => (
            <li key={bar.id} className={`excuse-nutrition-bar excuse-nutrition-bar-${i}`}>
              <div className="mb-1.5 flex items-baseline justify-between gap-3">
                <span className="font-body text-[0.75rem] font-medium tracking-[0.04em] text-white/70">
                  {bar.label}
                </span>
                <span
                  className={`font-body text-[0.6875rem] tabular-nums tracking-[0.06em] ${
                    bar.tone === 'ice' ? 'text-ice' : 'text-white/45'
                  }`}
                >
                  {bar.value}
                </span>
              </div>
              <div className="h-[3px] w-full overflow-hidden bg-white/[0.08]">
                <span
                  className={`excuse-nutrition-fill block h-full origin-left ${
                    bar.tone === 'ice'
                      ? 'bg-ice'
                      : bar.tone === 'white'
                        ? 'bg-white/70'
                        : 'bg-white/35'
                  }`}
                  style={{ width: bar.width }}
                />
              </div>
            </li>
          ))}
        </ul>

        <div className="excuse-nutrition-connector my-5 flex flex-col items-center md:my-6" aria-hidden="true">
          <span className="h-4 w-px bg-white/20" />
          <svg width="12" height="10" viewBox="0 0 12 10" fill="none" className="mt-0.5 text-ice">
            <path d="M6 10L0.5 0.5h11L6 10z" fill="currentColor" />
          </svg>
        </div>

        <div className="excuse-nutrition-meals">
          <div className="mb-3 flex items-baseline justify-between gap-3 border-b border-white/10 pb-2">
            <p className="font-body text-[0.625rem] font-medium tracking-[0.16em] text-white/35 uppercase md:text-[0.6875rem]">
              Example day
            </p>
            <p className="font-body text-[0.625rem] tracking-[0.08em] text-white/25 uppercase">
              Illustrative
            </p>
          </div>

          <ul className="space-y-0" aria-label="Illustrative example meals">
            {EXAMPLE_MEALS.map((item, i) => (
              <li
                key={item.slot}
                className={`excuse-nutrition-meal excuse-nutrition-meal-${i} flex items-baseline justify-between gap-4 border-b border-white/[0.07] py-2.5 last:border-b-0`}
              >
                <span className="shrink-0 font-body text-[0.625rem] font-medium tracking-[0.12em] text-white/35 uppercase">
                  {item.slot}
                </span>
                <span className="min-w-0 text-right font-body text-[0.8125rem] leading-snug text-white/80 md:text-[0.875rem]">
                  {item.meal}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="excuse-nutrition-copy mx-auto mt-8 max-w-[20rem] text-center md:mt-9">
          <h3 className="font-display text-[1.125rem] leading-none tracking-[-0.02em] text-white md:text-[1.25rem]">
            MACROS, MADE SIMPLE.
          </h3>
          <p className="mt-2.5 font-body text-[0.9375rem] leading-[1.55] text-white/55 md:text-[1rem]">
            Clear targets, example meals and a plan you can actually follow.
          </p>
        </div>
      </div>

      <style>{`
        .excuse-nutrition-bar {
          opacity: 0;
          animation: excuse-nutrition-in 420ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .excuse-nutrition-bar-0 { animation-delay: 60ms; }
        .excuse-nutrition-bar-1 { animation-delay: 160ms; }
        .excuse-nutrition-bar-2 { animation-delay: 260ms; }

        .excuse-nutrition-fill {
          transform: scaleX(0);
          animation: excuse-nutrition-fill 700ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .excuse-nutrition-bar-0 .excuse-nutrition-fill { animation-delay: 120ms; }
        .excuse-nutrition-bar-1 .excuse-nutrition-fill { animation-delay: 220ms; }
        .excuse-nutrition-bar-2 .excuse-nutrition-fill { animation-delay: 320ms; }

        @keyframes excuse-nutrition-fill {
          to { transform: scaleX(1); }
        }

        .excuse-nutrition-connector {
          opacity: 0;
          animation: excuse-nutrition-in 380ms cubic-bezier(0.22, 1, 0.36, 1) 720ms both;
        }

        .excuse-nutrition-meals {
          opacity: 0;
          animation: excuse-nutrition-in 360ms cubic-bezier(0.22, 1, 0.36, 1) 860ms both;
        }

        .excuse-nutrition-meal {
          opacity: 0;
          animation: excuse-nutrition-in 400ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .excuse-nutrition-meal-0 { animation-delay: 980ms; }
        .excuse-nutrition-meal-1 { animation-delay: 1120ms; }
        .excuse-nutrition-meal-2 { animation-delay: 1260ms; }
        .excuse-nutrition-meal-3 { animation-delay: 1400ms; }

        .excuse-nutrition-copy {
          opacity: 0;
          animation: excuse-nutrition-in 420ms cubic-bezier(0.22, 1, 0.36, 1) 1580ms both;
        }

        @keyframes excuse-nutrition-in {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .excuse-nutrition-stage.is-reduced .excuse-nutrition-bar,
        .excuse-nutrition-stage.is-reduced .excuse-nutrition-fill,
        .excuse-nutrition-stage.is-reduced .excuse-nutrition-connector,
        .excuse-nutrition-stage.is-reduced .excuse-nutrition-meals,
        .excuse-nutrition-stage.is-reduced .excuse-nutrition-meal,
        .excuse-nutrition-stage.is-reduced .excuse-nutrition-copy {
          animation: none !important;
          opacity: 1;
          transform: none;
        }
        .excuse-nutrition-stage.is-reduced .excuse-nutrition-fill {
          transform: scaleX(1);
        }

        @media (prefers-reduced-motion: reduce) {
          .excuse-nutrition-bar,
          .excuse-nutrition-fill,
          .excuse-nutrition-connector,
          .excuse-nutrition-meals,
          .excuse-nutrition-meal,
          .excuse-nutrition-copy {
            animation: none !important;
            opacity: 1;
            transform: none;
          }
          .excuse-nutrition-fill {
            transform: scaleX(1);
          }
        }
      `}</style>
    </div>
  );
}


export default MacrosVisual;
