import { applyConfig } from '../../../data/apply/config';

type Props = {
  isDevPreview: boolean;
};

export default function ConfirmationScreen({ isDevPreview }: Props) {
  return (
    <div className="flex flex-col items-start justify-center py-8 sm:py-12">
      <div
        className="apply-confirm-tick mb-7 inline-flex size-14 items-center justify-center rounded-full border border-ice/40 text-ice sm:mb-8 sm:size-16"
        aria-hidden="true"
      >
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none" className="apply-confirm-tick__mark">
          <path
            d="M6 14.5L11.5 20L22 8"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
        </svg>
      </div>

      <p className="font-body text-[0.6875rem] font-medium tracking-[0.18em] text-white/45 uppercase">
        Application received
      </p>
      <h1 className="mt-5 font-display text-[clamp(1.875rem,7vw,3rem)] leading-[0.92] tracking-[-0.03em] text-white uppercase">
        <span className="block">The first step.</span>
        <span className="mt-1 block text-ice">Taken.</span>
      </h1>
      <p className="mt-6 max-w-md font-body text-[1rem] leading-[1.65] text-white/60">
        We&apos;ll review your application and be in touch to discuss your goals and the next steps.
      </p>

      {isDevPreview ? (
        <p className="mt-5 max-w-md rounded-sm border border-ice/25 bg-ice/5 px-4 py-3 font-body text-[0.8125rem] leading-relaxed text-ice/90">
          Development preview only. No application was sent to our coaching team or stored in a live
          system.
        </p>
      ) : null}

      <div className="mt-10">
        <a
          href={applyConfig.resultsHref}
          className="btn-ice-fill inline-flex min-h-12 items-center justify-center gap-3 rounded-sm bg-ice px-7 font-body text-[0.8125rem] font-semibold tracking-[0.05em] text-obsidian uppercase focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice"
        >
          <span className="btn-ice-fill__label inline-flex items-center gap-3">
            Explore client results
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M3 8h10M9 4l4 4-4 4"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="square"
                strokeLinejoin="miter"
              />
            </svg>
          </span>
        </a>
      </div>

      <style>{`
        .apply-confirm-tick__mark {
          stroke-dasharray: 36;
          stroke-dashoffset: 36;
          animation: apply-tick-draw 520ms cubic-bezier(0.22, 1, 0.36, 1) 120ms forwards;
        }
        @keyframes apply-tick-draw {
          to { stroke-dashoffset: 0; }
        }
        @media (prefers-reduced-motion: reduce) {
          .apply-confirm-tick__mark {
            animation: none;
            stroke-dashoffset: 0;
          }
        }
      `}</style>
    </div>
  );
}
