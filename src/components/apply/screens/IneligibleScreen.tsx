import { applyConfig } from '../../../data/apply/config';

export default function IneligibleScreen() {
  return (
    <div className="flex flex-col justify-center py-8 sm:py-12">
      <p className="font-body text-[0.6875rem] font-medium tracking-[0.18em] text-white/45 uppercase">
        Application unavailable
      </p>
      <h1 className="mt-5 font-display text-[clamp(1.75rem,6vw,2.75rem)] leading-[0.94] tracking-[-0.03em] text-white uppercase">
        <span className="block">For adults</span>
        <span className="mt-1 block text-ice">only.</span>
      </h1>
      <p className="mt-6 max-w-md font-body text-[1rem] leading-[1.65] text-white/60">
        Our current online coaching application is intended for applicants aged 18 or over. If you
        are under 18, please speak with a parent or guardian about suitable coaching options.
      </p>
      <div className="mt-10">
        <a
          href={applyConfig.homeHref}
          className="btn-ice-fill inline-flex min-h-12 items-center justify-center gap-3 rounded-sm bg-ice px-7 font-body text-[0.8125rem] font-semibold tracking-[0.05em] text-obsidian uppercase focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice"
        >
          <span className="btn-ice-fill__label">Return home</span>
        </a>
      </div>
    </div>
  );
}
