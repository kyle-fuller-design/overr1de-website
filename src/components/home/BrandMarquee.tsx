import { useEffect, useId, useRef, useState } from 'react';

type BrandMarqueeProps = {
  statement?: string;
  /** Visual surface. Default `ice` matches the hero marquee. */
  variant?: 'ice' | 'ivory';
  /** `strong` is ~15–20% taller/bolder — used for the Excuses intro marquee. */
  emphasis?: 'default' | 'strong';
  /** Accessible section title (sr-only). */
  title?: string;
};

const REPEAT_COUNT = 8;

export default function BrandMarquee({
  statement = "OUTLIERS DON'T SETTLE.",
  variant = 'ice',
  emphasis = 'default',
  title = 'Brand statement',
}: BrandMarqueeProps) {
  const labelId = useId();
  const rootRef = useRef<HTMLElement | null>(null);
  const [userPaused, setUserPaused] = useState(false);
  const [offscreen, setOffscreen] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const paused = userPaused || offscreen || reduceMotion;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setReduceMotion(mq.matches);
      if (mq.matches) setUserPaused(true);
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Pause off-screen marquees so infinite transforms don’t keep compositing while scrolling.
  useEffect(() => {
    if (reduceMotion) return;
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return;

    const io = new IntersectionObserver(
      ([entry]) => {
        setOffscreen(!entry?.isIntersecting);
      },
      { rootMargin: '20% 0px', threshold: 0 },
    );
    io.observe(root);
    return () => io.disconnect();
  }, [reduceMotion]);

  const surfaceClass =
    variant === 'ivory' ? 'bg-ivory text-obsidian' : 'bg-ice text-obsidian';
  const viewportHeight =
    emphasis === 'strong'
      ? 'h-12 md:h-[3.25rem] lg:h-14'
      : 'h-10 items-center md:h-11 lg:h-12';
  const rootClass = [
    'brand-marquee relative w-full overflow-hidden',
    surfaceClass,
    emphasis === 'strong' ? 'brand-marquee--strong' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const item = (keyPrefix: string) =>
    Array.from({ length: REPEAT_COUNT }, (_, i) => (
      <span key={`${keyPrefix}-${i}`} className="brand-marquee-item">
        <span className="brand-marquee-text">{statement}</span>
        <span className="brand-marquee-sep" aria-hidden="true">
          |
        </span>
      </span>
    ));

  return (
    <section ref={rootRef} className={rootClass} aria-labelledby={labelId}>
      <h2 id={labelId} className="sr-only">
        {title}
      </h2>
      <p className="sr-only">{statement}</p>

      {/*
        Height ~30% below the prior Glacier banner (was h-14 / md:h-16 / lg:4.5rem).
        Compare: BrandMarquee.pre-ice-refine.tsx
        Strong emphasis: ~15–20% taller for the Excuses intro strip.
      */}
      <div
        className={[
          'brand-marquee-viewport flex items-center',
          viewportHeight,
          paused ? 'is-paused' : '',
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
                |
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
          className="absolute top-1/2 right-1.5 z-10 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center text-obsidian/45 transition-colors hover:text-obsidian focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-obsidian md:right-2.5"
          aria-pressed={userPaused}
          aria-label={userPaused ? 'Resume scrolling banner' : 'Pause scrolling banner'}
          onClick={() => setUserPaused((value) => !value)}
        >
          <span aria-hidden="true" className="inline-flex h-3.5 w-3.5 items-center justify-center">
            {paused ? (
              <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
                <path d="M3 1.6v8.8L10.2 6 3 1.6Z" fill="currentColor" />
              </svg>
            ) : (
              <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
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
          align-items: baseline;
          white-space: nowrap;
        }

        .brand-marquee-text {
          font-family: var(--font-display);
          font-weight: 650;
          font-stretch: 106%;
          font-variation-settings: "wght" 650, "wdth" 106;
          font-size: clamp(0.8125rem, 1.25vw, 1.0625rem);
          line-height: 1;
          letter-spacing: 0.055em;
          text-transform: uppercase;
          color: #08090b;
        }

        .brand-marquee-sep {
          flex-shrink: 0;
          padding-inline: clamp(0.85rem, 1.8vw, 1.35rem);
          font-family: var(--font-display);
          font-weight: 500;
          font-stretch: 100%;
          font-variation-settings: "wght" 500, "wdth" 100;
          font-size: clamp(0.8125rem, 1.25vw, 1.0625rem);
          line-height: 1;
          letter-spacing: 0;
          color: color-mix(in srgb, #08090b 42%, transparent);
        }

        .brand-marquee--strong .brand-marquee-text {
          font-weight: 750;
          font-stretch: 110%;
          font-variation-settings: "wght" 750, "wdth" 110;
          font-size: clamp(0.9375rem, 1.45vw, 1.25rem);
          letter-spacing: 0.05em;
        }

        .brand-marquee--strong .brand-marquee-sep {
          font-size: clamp(0.9375rem, 1.45vw, 1.25rem);
          padding-inline: clamp(1rem, 2vw, 1.5rem);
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
