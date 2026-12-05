import { useEffect, useRef, useState } from 'react';

const DEFAULT_WORDS = ['LIMITATIONS.', 'EXCUSES.', 'DOUBT.', 'PLATEAUS.'] as const;

type Props = {
  words?: readonly string[];
  intervalMs?: number;
  className?: string;
};

export default function RotatingWord({
  words = DEFAULT_WORDS,
  intervalMs = 3200,
  className = '',
}: Props) {
  const rootRef = useRef<HTMLSpanElement | null>(null);
  const [index, setIndex] = useState(0);
  const [reduced, setReduced] = useState(false);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const node = rootRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;

    const io = new IntersectionObserver(
      ([entry]) => {
        setInView(Boolean(entry?.isIntersecting));
      },
      { rootMargin: '10% 0px', threshold: 0 },
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (reduced || !inView || words.length < 2) return;
    const id = window.setInterval(() => {
      setIndex((current) => (current + 1) % words.length);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs, reduced, words.length, inView]);

  // Prefer widest glyph run (expanded display) over character count
  const longest = words.reduce((a, b) => (a.length >= b.length ? a : b));
  const activeWord = words[index];

  if (reduced) {
    return (
      <span ref={rootRef} className={`inline-block text-ice ${className}`}>
        {words[0]}
      </span>
    );
  }

  return (
    <span
      ref={rootRef}
      className={`relative inline-grid max-w-full overflow-x-visible overflow-y-hidden align-baseline ${className}`}
    >
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {activeWord}
      </span>

      {/* Invisible sizer locks width/height to the longest word — no CLS */}
      <span className="invisible col-start-1 row-start-1 whitespace-nowrap" aria-hidden="true">
        {longest}
      </span>

      {words.map((word, i) => {
        const active = i === index;
        return (
          <span
            key={word}
            aria-hidden="true"
            className={`col-start-1 row-start-1 block whitespace-nowrap text-ice transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              active
                ? 'translate-y-0 opacity-100'
                : 'pointer-events-none translate-y-[0.35em] opacity-0'
            }`}
          >
            {word}
          </span>
        );
      })}
    </span>
  );
}
