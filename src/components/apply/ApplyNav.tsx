type Props = {
  showBack: boolean;
  showContinue: boolean;
  showSkip?: boolean;
  continueLabel?: string;
  continueDisabled?: boolean;
  submitting?: boolean;
  onBack: () => void;
  onContinue: () => void;
  onSkip?: () => void;
};

export default function ApplyNav({
  showBack,
  showContinue,
  showSkip = false,
  continueLabel = 'Continue',
  continueDisabled = false,
  submitting = false,
  onBack,
  onContinue,
  onSkip,
}: Props) {
  return (
    <div className="flex flex-wrap items-center gap-3 pt-2 sm:gap-4">
      {showBack ? (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-11 items-center justify-center rounded-sm border border-white/15 px-5 font-body text-[0.75rem] font-semibold tracking-[0.06em] text-white/80 uppercase transition-colors hover:border-white/35 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice"
        >
          Back
        </button>
      ) : (
        <span className="hidden sm:block sm:min-w-[5.5rem]" aria-hidden="true" />
      )}

      <div className="ml-auto flex flex-wrap items-center justify-end gap-3">
        {showSkip && onSkip ? (
          <button
            type="button"
            onClick={onSkip}
            className="inline-flex min-h-11 items-center justify-center px-2 font-body text-[0.75rem] font-medium tracking-[0.08em] text-white/45 uppercase transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice"
          >
            Skip
          </button>
        ) : null}

        {showContinue ? (
          <button
            type="button"
            onClick={onContinue}
            disabled={continueDisabled || submitting}
            className="btn-ice-fill inline-flex min-h-11 items-center justify-center gap-2 rounded-sm bg-ice px-6 font-body text-[0.75rem] font-semibold tracking-[0.06em] text-obsidian uppercase focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span className="btn-ice-fill__label inline-flex items-center gap-2">
              {submitting ? 'Submitting…' : continueLabel}
              {!submitting ? (
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path
                    d="M3 8h10M9 4l4 4-4 4"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="square"
                    strokeLinejoin="miter"
                  />
                </svg>
              ) : null}
            </span>
          </button>
        ) : null}
      </div>
    </div>
  );
}
