import { applyConfig } from '../../../data/apply/config';

type Props = {
  onStart: () => void;
};

export default function IntroScreen({ onStart }: Props) {
  const { estimatedMinutesMin, estimatedMinutesMax } = applyConfig;

  return (
    <div className="flex flex-1 flex-col justify-center py-8 sm:py-10 md:py-12">
      <p className="font-body text-[0.6875rem] font-medium tracking-[0.18em] text-white/45 uppercase sm:text-[0.75rem] md:tracking-[0.2em]">
        Online coaching application
      </p>

      <h1 className="apply-intro-heading mt-5 font-display text-[clamp(2rem,8vw,3.25rem)] leading-[0.92] tracking-[-0.03em] text-white uppercase sm:mt-6 md:mt-7 md:font-display-hero md:text-[clamp(2.75rem,5vw,4.35rem)] md:leading-[0.9] md:tracking-[-0.035em]">
        <span className="block md:whitespace-nowrap">Your transformation.</span>
        <span className="mt-1 block text-ice sm:mt-1.5 md:mt-2 md:whitespace-nowrap">
          Starts here.
        </span>
      </h1>

      <p className="mt-6 max-w-md font-body text-[1rem] leading-[1.65] text-white/60 sm:mt-7 sm:text-[1.0625rem] md:mt-8 md:max-w-lg md:text-[1.125rem] md:leading-[1.7]">
        Tell us about yourself, your goals and what you want to achieve. Let&apos;s find out how we
        can help.
      </p>

      <div className="mt-10 sm:mt-12 md:mt-14">
        <button
          type="button"
          onClick={onStart}
          className="btn-ice-fill inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-sm bg-ice px-7 font-body text-[0.8125rem] font-semibold tracking-[0.05em] text-obsidian uppercase focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice sm:w-auto sm:min-w-[14rem]"
        >
          <span className="btn-ice-fill__label inline-flex items-center gap-3">
            Get started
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
        </button>
        <p className="mt-4 font-body text-[0.75rem] tracking-[0.04em] text-white/55 md:text-[0.8125rem] md:text-white/60">
          Takes approximately {estimatedMinutesMin}–{estimatedMinutesMax} minutes. For adults aged
          18+.
        </p>
      </div>
    </div>
  );
}
