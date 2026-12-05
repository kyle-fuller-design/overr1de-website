import type { ReactElement, ReactNode } from 'react';
import type { ExcuseVisualId } from '../../data/excuses.brochure';

type VisualProps = {
  active: boolean;
  reduceMotion: boolean;
};

function PanelShell({
  label,
  title,
  children,
}: {
  label: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="flex h-full min-h-[22rem] flex-col bg-obsidian px-5 pt-6 pb-5 text-white md:min-h-[24rem] md:px-6 md:pt-7 md:pb-6">
      <p className="font-body text-[0.625rem] font-medium tracking-[0.18em] text-white/40 uppercase">
        {label}
      </p>
      <h4 className="mt-2 font-display text-[1.0625rem] leading-none tracking-[-0.03em] text-white md:text-[1.125rem]">
        {title}
      </h4>
      <div className="mt-6 min-h-0 flex-1">{children}</div>
      <p className="mt-5 font-body text-[0.5625rem] tracking-[0.12em] text-white/28 uppercase">
        Illustrative preview
      </p>
    </div>
  );
}

function fadeStyle(active: boolean, reduceMotion: boolean, delayMs: number) {
  if (reduceMotion || !active) return undefined;
  return { animation: `excuse-fade-up 420ms cubic-bezier(0.22,1,0.36,1) both ${delayMs}ms` };
}

export function ScheduleVisual({ active, reduceMotion }: VisualProps) {
  const days = [
    { day: 'Mon', focus: 'Upper A', mins: '45m' },
    { day: 'Tue', focus: 'Rest / steps', mins: '—' },
    { day: 'Wed', focus: 'Lower A', mins: '50m' },
    { day: 'Thu', focus: 'Upper B', mins: '40m' },
    { day: 'Fri', focus: 'Rest', mins: '—' },
    { day: 'Sat', focus: 'Lower B', mins: '45m' },
    { day: 'Sun', focus: 'Optional', mins: '30m' },
  ];

  return (
    <PanelShell label="Weekly structure" title="Compressed week">
      <ul className="space-y-0 border-t border-white/10">
        {days.map((row, i) => (
          <li
            key={row.day}
            className="grid grid-cols-[2.75rem_1fr_auto] items-baseline gap-3 border-b border-white/10 py-2.5"
            style={fadeStyle(active, reduceMotion, 60 + i * 45)}
          >
            <span className="font-body text-[0.6875rem] tracking-[0.08em] text-ice uppercase">
              {row.day}
            </span>
            <span className="font-body text-[0.8125rem] text-white/88">{row.focus}</span>
            <span className="font-body text-[0.6875rem] tabular-nums text-white/40">{row.mins}</span>
          </li>
        ))}
      </ul>
    </PanelShell>
  );
}

export function AccountabilityVisual({ active, reduceMotion }: VisualProps) {
  const messages = [
    { who: 'Coach', text: 'Check-in reviewed. Keep rest periods tight on accessories.' },
    { who: 'You', text: 'Noted — energy was better this week.' },
    { who: 'Coach', text: 'Good. We refine volume after Thursday.' },
  ];

  return (
    <PanelShell label="Accountability" title="Check-in thread">
      <div className="space-y-3">
        {messages.map((m, i) => (
          <div
            key={`${m.who}-${i}`}
            className={`max-w-[92%] border px-3.5 py-3 ${
              m.who === 'Coach' ? 'border-ice/35 bg-white/[0.03]' : 'ml-auto border-white/12 bg-white/[0.02]'
            }`}
            style={fadeStyle(active, reduceMotion, 80 + i * 90)}
          >
            <p className="font-body text-[0.625rem] tracking-[0.14em] text-ice uppercase">{m.who}</p>
            <p className="mt-1.5 font-body text-[0.8125rem] leading-snug text-white/85">{m.text}</p>
          </div>
        ))}
      </div>
      <p
        className="mt-5 font-body text-[0.6875rem] tracking-[0.1em] text-white/40 uppercase"
        style={fadeStyle(active, reduceMotion, 380)}
      >
        Response window · same day
      </p>
    </PanelShell>
  );
}

export function NutritionVisual({ active, reduceMotion }: VisualProps) {
  const macros = [
    { label: 'Protein', value: '168g' },
    { label: 'Carbs', value: '210g' },
    { label: 'Fat', value: '62g' },
  ];

  return (
    <PanelShell label="Nutrition" title="Daily targets">
      <div style={fadeStyle(active, reduceMotion, 40)}>
        <p className="font-display text-[2.75rem] leading-none tracking-[-0.04em] text-ice md:text-[3rem]">
          2,450
        </p>
        <p className="mt-2 font-body text-[0.6875rem] tracking-[0.16em] text-white/45 uppercase">
          Kcal · example target
        </p>
      </div>
      <ul className="mt-8 space-y-0 border-t border-white/10">
        {macros.map((m, i) => (
          <li
            key={m.label}
            className="flex items-baseline justify-between border-b border-white/10 py-3"
            style={fadeStyle(active, reduceMotion, 120 + i * 70)}
          >
            <span className="font-body text-[0.8125rem] text-white/70">{m.label}</span>
            <span className="font-body text-[0.9375rem] font-medium tabular-nums text-white">
              {m.value}
            </span>
          </li>
        ))}
      </ul>
    </PanelShell>
  );
}

export function ProgressVisual({ active, reduceMotion }: VisualProps) {
  const rows = [
    { label: 'Check-ins completed', value: '11 / 12' },
    { label: 'Waist (illustrative)', value: '−6.0 cm' },
    { label: 'Training adherence', value: '94%' },
    { label: 'Next review', value: 'Thu' },
  ];

  return (
    <PanelShell label="12-week review" title="Progress signals">
      <div
        className="mb-6 h-24 border border-white/10 bg-[linear-gradient(180deg,transparent_0%,transparent_calc(100%-1px),rgba(255,255,255,0.08)_calc(100%-1px))] relative"
        style={fadeStyle(active, reduceMotion, 40)}
        aria-hidden="true"
      >
        <svg viewBox="0 0 200 80" className="h-full w-full" preserveAspectRatio="none">
          <path
            d="M8 58 C40 54, 55 40, 80 42 S120 58, 145 28 S175 22, 192 18"
            fill="none"
            stroke="#59fffc"
            strokeWidth="2"
            className={active && !reduceMotion ? 'excuse-draw' : undefined}
          />
        </svg>
      </div>
      <ul className="space-y-0 border-t border-white/10">
        {rows.map((row, i) => (
          <li
            key={row.label}
            className="flex items-baseline justify-between gap-4 border-b border-white/10 py-3"
            style={fadeStyle(active, reduceMotion, 100 + i * 60)}
          >
            <span className="font-body text-[0.8125rem] text-white/65">{row.label}</span>
            <span className="font-body text-[0.875rem] font-medium tabular-nums text-white">
              {row.value}
            </span>
          </li>
        ))}
      </ul>
    </PanelShell>
  );
}

export function FlexibilityVisual({ active, reduceMotion }: VisualProps) {
  const blocks = [
    { title: 'Standard week', detail: '4 sessions · full volume' },
    { title: 'Travel week', detail: '3 sessions · hotel / minimal kit' },
    { title: 'Peak work week', detail: '2 priority sessions · steps held' },
    { title: 'Return week', detail: 'Resume volume · no restart' },
  ];

  return (
    <PanelShell label="Adaptive plan" title="Life-proof structure">
      <ul className="grid gap-2.5">
        {blocks.map((b, i) => (
          <li
            key={b.title}
            className="border border-white/12 px-3.5 py-3"
            style={fadeStyle(active, reduceMotion, 70 + i * 70)}
          >
            <p className="font-body text-[0.8125rem] font-medium text-white">{b.title}</p>
            <p className="mt-1 font-body text-[0.75rem] text-white/45">{b.detail}</p>
          </li>
        ))}
      </ul>
    </PanelShell>
  );
}

export function RestartVisual({ active, reduceMotion }: VisualProps) {
  const phases = [
    { name: 'SHRED', state: 'Complete' },
    { name: 'BUILD', state: 'In progress' },
    { name: 'REFINE', state: 'Next' },
  ];

  return (
    <PanelShell label="Programme path" title="Beyond the restart">
      <ol className="space-y-0 border-t border-white/10">
        {phases.map((p, i) => (
          <li
            key={p.name}
            className="flex items-center justify-between border-b border-white/10 py-4"
            style={fadeStyle(active, reduceMotion, 80 + i * 90)}
          >
            <span className="font-display text-[1.25rem] tracking-[-0.03em] text-white">{p.name}</span>
            <span
              className={`font-body text-[0.6875rem] tracking-[0.12em] uppercase ${
                p.state === 'In progress' ? 'text-ice' : 'text-white/40'
              }`}
            >
              {p.state}
            </span>
          </li>
        ))}
      </ol>
      <p
        className="mt-6 max-w-xs font-body text-[0.8125rem] leading-relaxed text-white/55"
        style={fadeStyle(active, reduceMotion, 360)}
      >
        Individualised programming with ongoing review — not another short-term template.
      </p>
    </PanelShell>
  );
}

const visualMap: Record<ExcuseVisualId, (props: VisualProps) => ReactElement> = {
  schedule: ScheduleVisual,
  accountability: AccountabilityVisual,
  nutrition: NutritionVisual,
  progress: ProgressVisual,
  flexibility: FlexibilityVisual,
  restart: RestartVisual,
};

export function ExcuseVisual({
  visual,
  active,
  reduceMotion,
}: {
  visual: ExcuseVisualId;
  active: boolean;
  reduceMotion: boolean;
}) {
  const Comp = visualMap[visual];
  return <Comp active={active} reduceMotion={reduceMotion} />;
}
