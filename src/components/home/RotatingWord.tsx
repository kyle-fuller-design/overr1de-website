import { useEffect, useRef, useState } from 'react';

const DEFAULT_WORDS = ['LIMITATIONS.', 'EXCUSES.', 'DOUBT.', 'PLATEAUS.'] as const;

const TYPE_MS = 65;
const HOLD_MS = 2000;
const DELETE_MS = 40;
const GAP_MS = 150;

type Props = {
  words?: readonly string[];
  /** @deprecated Unused — typewriter timings are fixed for brand consistency. */
  intervalMs?: number;
  className?: string;
};

type Phase = 'typing' | 'holding' | 'deleting' | 'gap';

export default function RotatingWord({
  words = DEFAULT_WORDS,
  className = '',
}: Props) {
  const rootRef = useRef<HTMLSpanElement | null>(null);
  const [wordIndex, setWordIndex] = useState(0);
  const [charCount, setCharCount] = useState(() => words[0]?.length ?? 0);
  const [phase, setPhase] = useState<Phase>('holding');
  const [reduced, setReduced] = useState(false);
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const [hydrated, setHydrated] = useState(false);
  const [announced, setAnnounced] = useState(words[0] ?? '');

  const activeWord = words[wordIndex] ?? words[0] ?? '';
  const visibleText = activeWord.slice(0, charCount);
  const longest = words.reduce((a, b) => (a.length >= b.length ? a : b), words[0] ?? '');

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (phase === 'holding' && charCount === activeWord.length) {
      setAnnounced(activeWord);
    }
  }, [phase, charCount, activeWord]);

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
    const onVisibility = () => setTabVisible(document.visibilityState === 'visible');
    onVisibility();
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    if (!hydrated || reduced || !inView || !tabVisible || words.length === 0) return;

    let timeoutId = 0;

    if (phase === 'typing') {
      if (charCount < activeWord.length) {
        timeoutId = window.setTimeout(() => setCharCount((count) => count + 1), TYPE_MS);
      } else {
        timeoutId = window.setTimeout(() => setPhase('holding'), 0);
      }
    } else if (phase === 'holding') {
      timeoutId = window.setTimeout(() => {
        if (words.length < 2) return;
        setPhase('deleting');
      }, HOLD_MS);
    } else if (phase === 'deleting') {
      if (charCount > 0) {
        timeoutId = window.setTimeout(() => setCharCount((count) => count - 1), DELETE_MS);
      } else {
        timeoutId = window.setTimeout(() => setPhase('gap'), 0);
      }
    } else if (phase === 'gap') {
      timeoutId = window.setTimeout(() => {
        setWordIndex((current) => (current + 1) % words.length);
        setCharCount(0);
        setPhase('typing');
      }, GAP_MS);
    }

    return () => window.clearTimeout(timeoutId);
  }, [
    activeWord,
    charCount,
    hydrated,
    inView,
    phase,
    reduced,
    tabVisible,
    words.length,
  ]);

  if (reduced) {
    return (
      <span ref={rootRef} className={`inline-block text-left text-ice ${className}`}>
        {words[0]}
      </span>
    );
  }

  return (
    <span
      ref={rootRef}
      className={`relative inline-grid max-w-full overflow-x-visible overflow-y-hidden align-baseline text-left ${className}`}
    >
      {/* Announce complete words only — never each keystroke */}
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {announced}
      </span>

      {/* Invisible sizer locks width/height to the longest word — no CLS */}
      <span className="invisible col-start-1 row-start-1 whitespace-nowrap" aria-hidden="true">
        {longest}
      </span>

      <span
        aria-hidden="true"
        className="col-start-1 row-start-1 block whitespace-nowrap text-ice"
      >
        {visibleText}
      </span>
    </span>
  );
}
