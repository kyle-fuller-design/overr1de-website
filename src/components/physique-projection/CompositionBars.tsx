type Props = {
  currentWeightKg: number;
  leanBodyMassKg: number;
  currentFatMassKg: number;
  projectedWeightKg: number;
  projectedFatMassKg: number;
};

function Bar({
  label,
  leanPct,
  fatPct,
}: {
  label: string;
  leanPct: number;
  fatPct: number;
}) {
  return (
    <div>
      <p className="mb-1 font-body text-[0.625rem] font-medium tracking-[0.12em] text-white/45 uppercase tabular-nums">
        {label} — {Math.round(leanPct)}% lean · {Math.round(fatPct)}% fat
      </p>
      <div className="flex h-2 w-full overflow-hidden bg-white/[0.08]">
        <div className="h-full bg-ice" style={{ width: `${leanPct}%` }} />
        <div className="h-full bg-white/25" style={{ width: `${fatPct}%` }} />
      </div>
    </div>
  );
}

export default function CompositionBars({
  currentWeightKg,
  leanBodyMassKg,
  currentFatMassKg,
  projectedWeightKg,
  projectedFatMassKg,
}: Props) {
  const currentLeanPct = (leanBodyMassKg / currentWeightKg) * 100;
  const currentFatPct = (currentFatMassKg / currentWeightKg) * 100;
  const projectedLeanPct = (leanBodyMassKg / projectedWeightKg) * 100;
  const projectedFatPct = (projectedFatMassKg / projectedWeightKg) * 100;

  return (
    <div className="space-y-1.5 border-t border-white/10 pt-2.5">
      <Bar label="Current" leanPct={currentLeanPct} fatPct={currentFatPct} />
      <Bar label="Projected" leanPct={projectedLeanPct} fatPct={projectedFatPct} />
    </div>
  );
}
