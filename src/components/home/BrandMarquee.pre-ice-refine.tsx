import { useEffect, useId, useState } from 'react';

type BrandMarqueeProps = {
  statement?: string;
};

const REPEAT_COUNT = 8;

export default function BrandMarquee({
  statement = "OUTLIERS DON'T SETTLE.",
}: BrandMarqueeProps) {
  const labelId = useId();
  const [paused, setPaused] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setReduceMotion(mq.matches);
      if (mq.matches) setPaused(true);
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const item = (keyPrefix: string) =>
    Array.from({ length: REPEAT_COUNT }, (_, i) => (
      <span key={`${keyPrefix}-${i}`} className="brand-marquee-item">
        <span className="brand-marquee-text">{statement}</span>
        <span className="brand-marquee-sep" aria-hidden="true">
          <span className="brand-marquee-dot" />
        </span>
      </span>
    ));

  return (
    <section
      className="brand-marquee relative w-full overflow-hidden bg-glacier text-obsidian"
      aria-labelledby={labelId}
    >
      <h2 id={labelId} className="sr-only">
        Brand statement
      </h2>
      <p className="sr-only">{statement}</p>

      <div
        className={[
          'brand-marquee-viewport flex h-14 items-center md:h-16 lg:h-[4.5rem]',
          paused || reduceMotion ? 'is-paused' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        aria-hidden="true"
      >
        {reduceMotion ? (
          <div className="brand-marquee-static flex w-full items-center justify-center px-6">
            <span className="brand-marquee-item">
              <span className="brand-marquee-text">{statement}</span>
              <span className="brand-marquee-sep" aria-hidden="true">
                <span className="brand-marquee-dot" />
              </span>
            </span>
            <span className="brand-marquee-text">{statement}</span>
          </div>
        ) : (
          <div className="brand-marquee-track">
            <div className="brand-marquee-group">{item('a')}</div>
            <div className="brand-marquee-group">{item('b')}</div>
          </div>
        )}
      </div>

      {!reduceMotion ? (
        <button
          type="button"
          className="absolute top-1/2 right-2 z-10 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center text-obsidian/45 transition-colors hover:text-obsidian focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-obsidian md:right-3"
          aria-pressed={paused}
          aria-label={paused ? 'Resume scrolling banner' : 'Pause scrolling banner'}
          onClick={() => setPaused((value) => !value)}
        >
          <span aria-hidden="true" className="inline-flex h-4 w-4 items-center justify-center">
            {paused ? (
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M3 1.6v8.8L10.2 6 3 1.6Z" fill="currentColor" />
              </svg>
            ) : (
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M2.6 1.6h2v8.8h-2V1.6Zm4.8 0h2v8.8h-2V1.6Z" fill="currentColor" />
              </svg>
            )}
          </span>
        </button>
      ) : null}

      <style>{`
        .brand-marquee-track {
          display: flex;
          width: max-content;
          will-change: transform;
          animation: brand-marquee-scroll 42s linear infinite;
        }

        .brand-marquee-viewport.is-paused .brand-marquee-track {
          animation-play-state: paused;
        }

        .brand-marquee-group {
          display: flex;
          align-items: center;
          flex-shrink: 0;
        }

        .brand-marquee-item {
          display: inline-flex;
          align-items: center;
          white-space: nowrap;
        }

        .brand-marquee-text {
          font-family: var(--font-display);
          font-weight: 900;
          font-stretch: 125%;
          font-variation-settings: "wght" 900, "wdth" 125;
          font-size: clamp(0.95rem, 1.55vw, 1.3125rem);
          line-height: 1;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          color: #08090b;
        }

        .brand-marquee-sep {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          padding-inline: clamp(1.25rem, 2.6vw, 2.25rem);
        }

        .brand-marquee-dot {
          display: block;
          width: 0.3125rem;
          height: 0.3125rem;
          border-radius: 9999px;
          background: #08090b;
        }

        @keyframes brand-marquee-scroll {
          from {
            transform: translate3d(0, 0, 0);
          }
          to {
            transform: translate3d(-50%, 0, 0);
          }
        }
      `}</style>
    </section>
  );
}
