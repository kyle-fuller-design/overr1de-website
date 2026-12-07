import { useEffect, useRef } from 'react';

type Props = {
  open: boolean;
  onContinue: () => void;
  onExit: () => void;
};

export default function ApplyExitDialog({ open, onContinue, onExit }: Props) {
  const continueRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const previous = document.activeElement as HTMLElement | null;
    continueRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onContinue();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      previous?.focus?.();
    };
  }, [open, onContinue]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-obsidian/80 px-5"
      role="presentation"
      onClick={onContinue}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="apply-exit-title"
        aria-describedby="apply-exit-desc"
        className="w-full max-w-md rounded-sm border border-white/10 bg-[#121417] px-6 py-7 shadow-none sm:px-8 sm:py-8"
        onClick={(event) => event.stopPropagation()}
      >
        <h2
          id="apply-exit-title"
          className="font-display text-[1.375rem] leading-none tracking-[-0.02em] text-white uppercase sm:text-[1.5rem]"
        >
          Leave your application?
        </h2>
        <p
          id="apply-exit-desc"
          className="mt-4 font-body text-[0.9375rem] leading-relaxed text-white/55"
        >
          Your progress will be lost if you leave now.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <button
            ref={continueRef}
            type="button"
            onClick={onContinue}
            className="btn-ice-fill inline-flex min-h-11 flex-1 items-center justify-center rounded-sm bg-ice px-5 font-body text-[0.75rem] font-semibold tracking-[0.06em] text-obsidian uppercase focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice"
          >
            <span className="btn-ice-fill__label">Continue application</span>
          </button>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex min-h-11 flex-1 items-center justify-center rounded-sm border border-white/15 px-5 font-body text-[0.75rem] font-semibold tracking-[0.06em] text-white/75 uppercase transition-colors hover:border-white/35 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice"
          >
            Exit application
          </button>
        </div>
      </div>
    </div>
  );
}
