import type { ReactNode } from 'react';

type Props = {
  title: string;
  instruction?: string;
  support?: string;
  error?: string;
  children: ReactNode;
};

export default function QuestionFrame({
  title,
  instruction,
  support,
  error,
  children,
}: Props) {
  return (
    <div className="w-full">
      <h2 className="font-display text-[clamp(1.5rem,5.5vw,2.125rem)] leading-[1.05] tracking-[-0.025em] text-white uppercase text-balance">
        {title}
      </h2>
      {instruction ? (
        <p className="mt-3 font-body text-[0.875rem] leading-relaxed text-white/45">{instruction}</p>
      ) : null}
      {support ? (
        <p className="mt-3 max-w-lg font-body text-[0.9375rem] leading-relaxed text-white/55">
          {support}
        </p>
      ) : null}

      <div className="mt-7 sm:mt-8">{children}</div>

      {error ? (
        <p className="mt-4 font-body text-[0.8125rem] text-[#f0c674]" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
