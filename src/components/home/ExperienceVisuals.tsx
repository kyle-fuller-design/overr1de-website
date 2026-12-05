import type { ReactNode } from 'react';
import type { ExperienceFeature } from '../../data/experience';

type VisualProps = {
  active: boolean;
  reduceMotion: boolean;
};

function ScreenShell({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="flex h-full flex-col bg-[#0c0e10] px-5 pt-12 pb-6 text-white">
      <p className="font-body text-[0.625rem] font-medium tracking-[0.18em] text-white/40 uppercase">
        {eyebrow}
      </p>
      <h4 className="mt-2 font-display text-[1.125rem] leading-none tracking-[-0.03em] text-white">
        {title}
      </h4>
      <div className="mt-6 min-h-0 flex-1">{children}</div>
      <p className="mt-4 font-body text-[0.5625rem] tracking-[0.12em] text-white/28 uppercase">
        Illustrative preview
      </p>
    </div>
  );
}

export function TrainingVisual({ active, reduceMotion }: VisualProps) {
  const exercises = [
    { name: 'Barbell bench press', detail: '4 × 6–8', done: true },
    { name: 'Incline dumbbell press', detail: '3 × 8–10', done: true },
    { name: 'Cable lateral raise', detail: '3 × 12–15', done: false },
    { name: 'Tricep pushdown', detail: '3 × 10–12', done: false },
  ];

  return (
    <ScreenShell eyebrow="Session 03" title="Upper strength">
      <ul className="space-y-0 border-t border-white/10">
        {exercises.map((item, i) => (
          <li
            key={item.name}
            className="grid grid-cols-[1fr_auto] items-center gap-3 border-b border-white/10 py-3.5"
            style={
              reduceMotion || !active
                ? undefined
                : { animation: `exp-fade-up 420ms ease both ${80 + i * 70}ms` }
            }
          >
            <div className="min-w-0">
              <p className="truncate font-body text-[0.8125rem] font-medium tracking-[-0.01em] text-white/90">
                {item.name}
              </p>
              <p className="mt-1 font-body text-[0.6875rem] tracking-[0.04em] text-white/40">
                {item.detail}
              </p>
            </div>
            <span
              className={`inline-flex h-5 w-5 items-center justify-center border ${
                item.done ? 'border-ice bg-ice text-obsidian' : 'border-white/20 text-transparent'
              }`}
              aria-hidden="true"
            >
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                <path
                  d="M2 5.2 4.1 7.2 8 2.8"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="square"
                />
              </svg>
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-5 flex items-baseline justify-between">
        <p className="font-body text-[0.6875rem] tracking-[0.08em] text-white/35 uppercase">
          Completion
        </p>
        <p className="font-display text-[1.25rem] tracking-[-0.03em] text-ice">2 / 4</p>
      </div>
    </ScreenShell>
  );
}

export function NutritionVisual({ active, reduceMotion }: VisualProps) {
  const macros = [
    { label: 'Protein', value: '168g', width: '78%' },
    { label: 'Carbs', value: '210g', width: '64%' },
    { label: 'Fat', value: '62g', width: '48%' },
  ];

  return (
    <ScreenShell eyebrow="Daily targets" title="Nutrition">
      <div className="flex flex-col items-center">
        <div className="relative h-36 w-36">
          <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
            <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
            <circle
              cx="60"
              cy="60"
              r="52"
              fill="none"
              stroke="#59FFFC"
              strokeWidth="6"
              strokeLinecap="butt"
              strokeDasharray="327"
              strokeDashoffset={active ? 86 : 220}
              style={{
                transition: reduceMotion
                  ? undefined
                  : 'stroke-dashoffset 700ms cubic-bezier(0.22,1,0.36,1)',
              }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center rotate-0">
            <p className="font-display text-[1.75rem] leading-none tracking-[-0.04em] text-white">
              2,450
            </p>
            <p className="mt-1 font-body text-[0.625rem] tracking-[0.14em] text-white/40 uppercase">
              kcal
            </p>
          </div>
        </div>
        <p className="mt-3 font-body text-[0.6875rem] text-white/45">Example daily target</p>
      </div>

      <ul className="mt-8 space-y-4">
        {macros.map((macro, i) => (
          <li key={macro.label}>
            <div className="mb-1.5 flex items-baseline justify-between">
              <span className="font-body text-[0.75rem] text-white/70">{macro.label}</span>
              <span className="font-body text-[0.75rem] tabular-nums text-white/45">{macro.value}</span>
            </div>
            <div className="h-px bg-white/10">
              <div
                className="h-px bg-ice origin-left"
                style={{
                  width: macro.width,
                  transform: active ? 'scaleX(1)' : 'scaleX(0.35)',
                  transition: reduceMotion
                    ? undefined
                    : `transform 500ms cubic-bezier(0.22,1,0.36,1) ${i * 80}ms`,
                }}
              />
            </div>
          </li>
        ))}
      </ul>
    </ScreenShell>
  );
}

export function ProgressVisual({ active, reduceMotion }: VisualProps) {
  const points = '4,78 28,70 52,62 76,48 100,42 124,36 148,28';
  const area = `${points} 148,92 4,92`;

  return (
    <ScreenShell eyebrow="12-week review" title="Progress">
      <div className="border-b border-white/10 pb-5">
        <svg viewBox="0 0 152 96" className="h-auto w-full" aria-hidden="true">
          <line x1="0" y1="24" x2="152" y2="24" stroke="rgba(255,255,255,0.06)" />
          <line x1="0" y1="48" x2="152" y2="48" stroke="rgba(255,255,255,0.06)" />
          <line x1="0" y1="72" x2="152" y2="72" stroke="rgba(255,255,255,0.06)" />
          <polygon points={area} fill="rgba(89,255,252,0.08)" />
          <polyline
            points={points}
            fill="none"
            stroke="#59FFFC"
            strokeWidth="2"
            strokeLinejoin="miter"
            strokeLinecap="square"
            className={active && !reduceMotion ? 'exp-line' : undefined}
          />
          {[4, 28, 52, 76, 100, 124, 148].map((x, i) => (
            <circle
              key={x}
              cx={x}
              cy={[78, 70, 62, 48, 42, 36, 28][i]}
              r="2.5"
              fill="#08090b"
              stroke="#59FFFC"
              strokeWidth="1.5"
            />
          ))}
        </svg>
        <div className="mt-2 flex justify-between font-body text-[0.625rem] tracking-[0.08em] text-white/30 uppercase">
          <span>Wk 1</span>
          <span>Wk 6</span>
          <span>Wk 12</span>
        </div>
      </div>

      <ul className="mt-5 space-y-0 border-t border-white/10">
        {[
          { label: 'Check-ins completed', value: '11 / 12' },
          { label: 'Waist (illustrative)', value: '−6.0 cm' },
          { label: 'Training adherence', value: '94%' },
        ].map((row, i) => (
          <li
            key={row.label}
            className="flex items-baseline justify-between gap-3 border-b border-white/10 py-3"
            style={
              reduceMotion || !active
                ? undefined
                : { animation: `exp-fade-up 420ms ease both ${100 + i * 70}ms` }
            }
          >
            <span className="font-body text-[0.75rem] text-white/55">{row.label}</span>
            <span className="font-body text-[0.8125rem] tabular-nums text-white">{row.value}</span>
          </li>
        ))}
      </ul>
    </ScreenShell>
  );
}

export function AccountabilityVisual({ active, reduceMotion }: VisualProps) {
  const notes = [
    {
      from: 'Coach',
      body: 'Strong session. Keep rest periods tight on the accessory work.',
      time: 'Mon',
    },
    {
      from: 'You',
      body: 'Noted — energy was better this week.',
      time: 'Mon',
    },
    {
      from: 'Coach',
      body: 'Good. We will refine volume after Thursday’s check-in.',
      time: 'Tue',
    },
  ];

  return (
    <ScreenShell eyebrow="Coach feedback" title="Support">
      <ul className="space-y-3">
        {notes.map((note, i) => {
          const mine = note.from === 'You';
          return (
            <li
              key={`${note.from}-${i}`}
              className={`max-w-[92%] border border-white/10 px-3.5 py-3 ${
                mine ? 'ml-auto border-ice/25 bg-white/[0.03]' : 'bg-transparent'
              }`}
              style={
                reduceMotion || !active
                  ? undefined
                  : { animation: `exp-fade-up 420ms ease both ${90 + i * 90}ms` }
              }
            >
              <div className="mb-1.5 flex items-baseline justify-between gap-3">
                <span className="font-body text-[0.625rem] tracking-[0.12em] text-ice/80 uppercase">
                  {note.from}
                </span>
                <span className="font-body text-[0.625rem] text-white/30">{note.time}</span>
              </div>
              <p className="font-body text-[0.8125rem] leading-relaxed text-white/75">{note.body}</p>
            </li>
          );
        })}
      </ul>
      <div className="mt-6 border-t border-white/10 pt-4">
        <p className="font-body text-[0.6875rem] tracking-[0.08em] text-white/35 uppercase">
          Response window
        </p>
        <p className="mt-1 font-display text-[1.125rem] tracking-[-0.03em] text-white">Same day</p>
      </div>
    </ScreenShell>
  );
}

export function AdjustmentsVisual({ active, reduceMotion }: VisualProps) {
  const phases = [
    { name: 'Shred', status: 'Complete', active: false },
    { name: 'Build', status: 'In progress', active: true },
    { name: 'Refine', status: 'Next', active: false },
  ];

  return (
    <ScreenShell eyebrow="Programme path" title="Adjustments">
      <ol className="relative space-y-0 border-t border-white/10">
        {phases.map((phase, i) => (
          <li
            key={phase.name}
            className="relative grid grid-cols-[auto_1fr] gap-4 border-b border-white/10 py-4"
            style={
              reduceMotion || !active
                ? undefined
                : { animation: `exp-fade-up 420ms ease both ${80 + i * 90}ms` }
            }
          >
            <span
              className={`mt-1 h-2.5 w-2.5 ${
                phase.active ? 'bg-ice' : i === 0 ? 'bg-white/50' : 'bg-white/15'
              }`}
              aria-hidden="true"
            />
            <div>
              <p
                className={`font-display text-[1rem] tracking-[-0.02em] ${
                  phase.active ? 'text-white' : 'text-white/55'
                }`}
              >
                {phase.name}
              </p>
              <p
                className={`mt-1 font-body text-[0.6875rem] tracking-[0.08em] uppercase ${
                  phase.active ? 'text-ice' : 'text-white/30'
                }`}
              >
                {phase.status}
              </p>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-6 space-y-3">
        <p className="font-body text-[0.6875rem] tracking-[0.1em] text-white/35 uppercase">
          Latest review
        </p>
        <div className="border border-white/10 px-3.5 py-3.5">
          <p className="font-body text-[0.8125rem] leading-relaxed text-white/70">
            Volume increased on pull work. Nutrition held steady through the build phase.
          </p>
        </div>
      </div>
    </ScreenShell>
  );
}

export function ExperienceVisual({
  featureId,
  active,
  reduceMotion,
}: {
  featureId: ExperienceFeature['id'];
  active: boolean;
  reduceMotion: boolean;
}) {
  switch (featureId) {
    case 'training':
      return <TrainingVisual active={active} reduceMotion={reduceMotion} />;
    case 'nutrition':
      return <NutritionVisual active={active} reduceMotion={reduceMotion} />;
    case 'progress':
      return <ProgressVisual active={active} reduceMotion={reduceMotion} />;
    case 'accountability':
      return <AccountabilityVisual active={active} reduceMotion={reduceMotion} />;
    case 'adjustments':
      return <AdjustmentsVisual active={active} reduceMotion={reduceMotion} />;
    default:
      return null;
  }
}
