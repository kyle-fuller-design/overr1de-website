import { useEffect, useRef, useState } from 'react';

type Props = {
  value: number;
  decimals?: number;
  className?: string;
  reduceMotion?: boolean;
};

/**
 * Subtle display tween — never delays the underlying calculated value used elsewhere.
 */
export default function AnimatedNumber({
  value,
  decimals = 0,
  className,
  reduceMotion = false,
}: Props) {
  const [display, setDisplay] = useState(value);
  const frame = useRef<number | null>(null);
  const fromRef = useRef(value);

  useEffect(() => {
    if (reduceMotion) {
      setDisplay(value);
      fromRef.current = value;
      return;
    }

    const from = fromRef.current;
    const to = value;
    if (from === to) {
      setDisplay(to);
      return;
    }

    const duration = 220;
    const start = performance.now();

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(from + (to - from) * eased);
      if (t < 1) {
        frame.current = requestAnimationFrame(tick);
      } else {
        fromRef.current = to;
      }
    };

    if (frame.current) cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(tick);

    return () => {
      if (frame.current) cancelAnimationFrame(frame.current);
    };
  }, [value, reduceMotion]);

  const formatted =
    decimals > 0 ? display.toFixed(decimals) : String(Math.round(display));

  return (
    <span className={className} aria-valuenow={value}>
      {formatted}
    </span>
  );
}
