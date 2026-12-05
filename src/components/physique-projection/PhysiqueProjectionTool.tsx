import { useEffect, useId, useMemo, useState, type ReactNode } from 'react';
import {
  calculateProjection,
  CM_PER_INCH,
  cmToFeetInches,
  feetInchesToCm,
  formatWeightKg,
  INCHES_PER_FOOT,
  KG_PER_LB,
  kgToDisplayWeight,
  kgToStonePounds,
  LIMITS,
  minimumGoalWeightKg,
  roundHeightCm,
  roundWeightDisplay,
  stonePoundsToKg,
  displayWeightToKg,
  targetBodyFatSelectMin,
  type BiologicalSex,
  type GoalMode,
  type HeightUnit,
  type WeightUnit,
} from '../../lib/physique-projection';
import AnimatedNumber from './AnimatedNumber';
import CompositionBars from './CompositionBars';
import ProjectionGraph from './ProjectionGraph';
import ProjectionSlider, {
  formatInstrumentValue,
  ProjectionRange,
} from './ProjectionSlider';
import {
  MeasureInputShell,
  MeasureInputStyles,
  MeasureMicroLabel,
  MeasureNumberField,
  MeasureStaticUnit,
  MeasureUnitSelect,
} from './UnifiedMeasureInput';
import { DEFAULT_UNIT_PREFS, readUnitPrefs, writeUnitPrefs } from './unitPrefs';

const MODE_OPTIONS = [
  { value: 'weight_loss' as const, label: 'By Weight' },
  { value: 'body_composition' as const, label: 'By Body Fat' },
];

const WEIGHT_UNIT_OPTIONS = [
  { value: 'kg' as const, label: 'KG' },
  { value: 'st_lb' as const, label: 'ST/LB' },
  { value: 'lb' as const, label: 'LB' },
];

const HEIGHT_UNIT_OPTIONS = [
  { value: 'cm' as const, label: 'CM' },
  { value: 'ft_in' as const, label: 'FT/IN' },
];

const SEX_OPTIONS = [
  { value: 'male' as const, label: 'MALE' },
  { value: 'female' as const, label: 'FEMALE' },
];

function weightStep(unit: WeightUnit) {
  return unit === 'kg' ? 0.5 : 1;
}

function weightUnitLabel(unit: WeightUnit) {
  if (unit === 'kg') return 'KG';
  if (unit === 'lb') return 'LB';
  return 'ST/LB';
}

export default function PhysiqueProjectionTool() {
  const [mode, setMode] = useState<GoalMode>('weight_loss');
  const [weightUnit, setWeightUnit] = useState<WeightUnit>(DEFAULT_UNIT_PREFS.weightUnit);
  const [heightUnit, setHeightUnit] = useState<HeightUnit>(DEFAULT_UNIT_PREFS.heightUnit);
  const [prefsReady, setPrefsReady] = useState(false);

  const [sex, setSex] = useState<BiologicalSex | null>(null);

  const [heightCm, setHeightCm] = useState<number | null>(null);
  const [currentWeightKg, setCurrentWeightKg] = useState<number | null>(null);
  const [desiredLossKg, setDesiredLossKg] = useState<number | null>(null);
  const [currentBodyFatPct, setCurrentBodyFatPct] = useState<number | null>(null);
  const [targetBodyFatPct, setTargetBodyFatPct] = useState<number | null>(null);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const prefs = readUnitPrefs();
    setWeightUnit(prefs.weightUnit);
    setHeightUnit(prefs.heightUnit);
    setPrefsReady(true);

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduceMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (!prefsReady) return;
    writeUnitPrefs({ weightUnit, heightUnit });
  }, [weightUnit, heightUnit, prefsReady]);

  useEffect(() => {
    if (currentWeightKg == null || heightCm == null || desiredLossKg == null) return;
    const maxLoss = Math.min(
      currentWeightKg * LIMITS.maxLossFraction,
      currentWeightKg - minimumGoalWeightKg(heightCm),
    );
    const cappedMax = Math.max(LIMITS.minLossKg, maxLoss);
    if (desiredLossKg > cappedMax) {
      setDesiredLossKg(roundWeightDisplay(cappedMax, 1));
    }
  }, [currentWeightKg, heightCm, desiredLossKg]);

  const bfSelectMin = sex
    ? targetBodyFatSelectMin(sex)
    : LIMITS.targetBodyFatSelectMinMale;

  useEffect(() => {
    if (currentBodyFatPct == null || targetBodyFatPct == null) return;
    const maxTarget = currentBodyFatPct - LIMITS.minBodyFatDrop;
    if (targetBodyFatPct > maxTarget) {
      setTargetBodyFatPct(Math.max(bfSelectMin, roundWeightDisplay(maxTarget, 1)));
    } else if (targetBodyFatPct < bfSelectMin) {
      setTargetBodyFatPct(bfSelectMin);
    }
  }, [currentBodyFatPct, targetBodyFatPct, bfSelectMin]);

  const measurementsComplete =
    mode === 'weight_loss'
      ? currentWeightKg != null && desiredLossKg != null && heightCm != null
      : currentWeightKg != null &&
        heightCm != null &&
        currentBodyFatPct != null &&
        targetBodyFatPct != null &&
        sex != null;

  const result = useMemo(() => {
    if (!measurementsComplete) return null;
    // Adult eligibility is intentionally omitted here — handled outside this UI
    // and only blocks when a caller explicitly passes isAdultConfirmed: false.
    return calculateProjection({
      mode,
      sex,
      heightCm: heightCm as number,
      currentWeightKg: currentWeightKg as number,
      desiredLossKg: desiredLossKg ?? LIMITS.minLossKg,
      currentBodyFatPct: currentBodyFatPct ?? LIMITS.bodyFatMin,
      targetBodyFatPct: targetBodyFatPct ?? bfSelectMin,
    });
  }, [
    measurementsComplete,
    mode,
    sex,
    heightCm,
    currentWeightKg,
    desiredLossKg,
    currentBodyFatPct,
    targetBodyFatPct,
    bfSelectMin,
  ]);

  const stoneDisplay = currentWeightKg != null ? kgToStonePounds(currentWeightKg) : null;
  const heightFt = heightCm != null ? cmToFeetInches(heightCm) : null;

  const lossDisplayMaxKg =
    currentWeightKg != null && heightCm != null
      ? Math.max(
          LIMITS.minLossKg,
          Math.min(
            currentWeightKg * LIMITS.maxLossFraction,
            Math.max(0, currentWeightKg - minimumGoalWeightKg(heightCm)),
          ),
        )
      : Math.max(LIMITS.minLossKg, LIMITS.weightKgMax * LIMITS.maxLossFraction);

  const displayWeight =
    currentWeightKg == null || weightUnit === 'st_lb'
      ? null
      : roundWeightDisplay(
          kgToDisplayWeight(currentWeightKg, weightUnit),
          weightUnit === 'kg' ? 1 : 0,
        );
  const lossDisplay =
    desiredLossKg == null || weightUnit === 'st_lb'
      ? null
      : roundWeightDisplay(
          kgToDisplayWeight(desiredLossKg, weightUnit),
          weightUnit === 'kg' ? 1 : 0,
        );
  const lossMaxDisplay =
    weightUnit === 'st_lb'
      ? null
      : roundWeightDisplay(kgToDisplayWeight(lossDisplayMaxKg, weightUnit), 1);
  const lossMinDisplay =
    weightUnit === 'st_lb'
      ? null
      : roundWeightDisplay(
          kgToDisplayWeight(LIMITS.minLossKg, weightUnit),
          weightUnit === 'kg' ? 1 : 0,
        );
  const weightSliderMaxKg = Math.min(
    LIMITS.weightKgMax,
    Math.max(
      LIMITS.weightKgSliderDefaultMax,
      currentWeightKg ?? LIMITS.weightKgSliderDefaultMax,
    ),
  );
  const weightMinDisplay =
    weightUnit === 'st_lb'
      ? null
      : roundWeightDisplay(
          kgToDisplayWeight(LIMITS.weightKgMin, weightUnit),
          weightUnit === 'kg' ? 1 : 0,
        );
  const weightMaxDisplay =
    weightUnit === 'st_lb'
      ? null
      : roundWeightDisplay(
          kgToDisplayWeight(weightSliderMaxKg, weightUnit),
          weightUnit === 'kg' ? 1 : 0,
        );
  const weightEntryMaxDisplay =
    weightUnit === 'st_lb'
      ? null
      : roundWeightDisplay(
          kgToDisplayWeight(LIMITS.weightKgMax, weightUnit),
          weightUnit === 'kg' ? 1 : 0,
        );

  const setWeightFromDisplay = (display: number) => {
    if (weightUnit === 'st_lb') return;
    const next = roundWeightDisplay(displayWeightToKg(display, weightUnit), 2);
    setCurrentWeightKg(Math.min(LIMITS.weightKgMax, Math.max(LIMITS.weightKgMin, next)));
  };

  const setLossFromDisplay = (display: number) => {
    if (weightUnit === 'st_lb') return;
    setDesiredLossKg(roundWeightDisplay(displayWeightToKg(display, weightUnit), 2));
  };

  const weightUnitControl = (
    <MeasureUnitSelect
      ariaLabel="Weight unit"
      options={WEIGHT_UNIT_OPTIONS}
      value={weightUnit}
      onChange={setWeightUnit}
      showLabel={weightUnit !== 'st_lb'}
    />
  );

  const projected =
    result?.ok
      ? result.projection.mode === 'weight_loss'
        ? result.projection.goalWeightKg
        : result.projection.projectedWeightKg
      : null;

  const timeframe =
    result?.ok && result.projection.timeframe != null
      ? result.projection.timeframe
      : null;
  /** Illustrative weight / composition maths succeeded (may omit automated timeframe). */
  const metricsReady = Boolean(result?.ok && projected != null);
  const timeframeReady = Boolean(metricsReady && timeframe != null);
  const requiresTimeframeAssessment = Boolean(
    result?.ok &&
      result.projection.mode === 'body_composition' &&
      result.projection.requiresTimeframeAssessment,
  );
  const timeframeAssessmentMessage =
    result?.ok &&
    result.projection.mode === 'body_composition' &&
    result.projection.timeframeAssessmentMessage
      ? result.projection.timeframeAssessmentMessage
      : null;
  /** Hard suitability failure — no composition maths shown. */
  const showAssessment = measurementsComplete && result != null && !result.ok;

  /**
   * Full reveal (value rise, graph draw, CTA) only when entering the ready
   * state — and again if the visitor leaves then returns. Slider tweaks while
   * ready reuse the same epoch so animations stay subtle.
   */
  const [revealEpoch, setRevealEpoch] = useState(0);
  const [readySnapshot, setReadySnapshot] = useState(false);
  /** Mobile: results stay hidden until the visitor commits a calculation. */
  const [mobileResultsRevealed, setMobileResultsRevealed] = useState(false);
  const [mobileCalcTouched, setMobileCalcTouched] = useState(false);

  if (metricsReady !== readySnapshot) {
    setReadySnapshot(metricsReady);
    if (metricsReady) {
      setRevealEpoch((epoch) => epoch + 1);
    }
  }

  const missingMeasurements = useMemo(() => {
    const missing: string[] = [];
    if (currentWeightKg == null) missing.push('current weight');
    if (heightCm == null) missing.push('height');
    if (mode === 'weight_loss') {
      if (desiredLossKg == null) missing.push('desired weight loss');
    } else {
      if (currentBodyFatPct == null) missing.push('current body fat');
      if (targetBodyFatPct == null) missing.push('target body fat');
      if (sex == null) missing.push('sex');
    }
    return missing;
  }, [
    mode,
    currentWeightKg,
    heightCm,
    desiredLossKg,
    currentBodyFatPct,
    targetBodyFatPct,
    sex,
  ]);

  const missingMeasurementsLabel =
    missingMeasurements.length === 0
      ? null
      : missingMeasurements.length === 1
        ? `Enter your ${missingMeasurements[0]} to calculate.`
        : `Enter your ${missingMeasurements.slice(0, -1).join(', ')} and ${
            missingMeasurements[missingMeasurements.length - 1]
          } to calculate.`;

  const handleMobileCalculate = () => {
    setMobileCalcTouched(true);
    if (!measurementsComplete) return;
    setMobileResultsRevealed(true);
  };

  return (
    <div className="physique-projection">
      <MeasureInputStyles />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,0.42fr)_minmax(0,0.58fr)] lg:items-stretch lg:gap-x-10 lg:gap-y-8 xl:gap-x-12">
        <div className="flex min-w-0 flex-col lg:h-full">
          <header className="mb-5 md:mb-6">
            <p className="pp-eyebrow mb-3 font-body text-[0.6875rem] font-medium tracking-[0.18em] text-ice uppercase md:mb-3.5 md:text-[0.75rem] md:tracking-[0.2em] lg:text-obsidian/55">
              THE ØVERR1DE SHRED PLANNER
            </p>
            <h2
              id="physique-projection-heading"
              className="pp-heading font-display-section text-[clamp(2rem,3.6vw,3.15rem)] leading-[0.94] text-white xl:text-[clamp(2.15rem,3.2vw,3.35rem)] lg:text-obsidian"
            >
              <span className="block">CALCULATE YOUR</span>
              <span className="mt-1 block md:mt-1.5">SHRED.</span>
            </h2>
            <p className="mt-3 max-w-sm font-body text-[0.96875rem] leading-[1.55] text-white/70 lg:hidden">
              Find out how long it could take to reach your physique goal.
            </p>
          </header>

          <div
            className="pp-segment mb-4 flex h-11 w-full bg-[#25272A] p-0.5 lg:mb-5 lg:bg-[#E8E7E4]"
            role="radiogroup"
            aria-label="Goal mode"
          >
            {MODE_OPTIONS.map((option) => {
              const selected = mode === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => {
                    setMode(option.value);
                    setMobileResultsRevealed(false);
                    setMobileCalcTouched(false);
                  }}
                  className={`flex h-full flex-1 items-center justify-center px-2 font-body text-[0.6875rem] font-semibold tracking-[0.1em] uppercase focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice lg:focus-visible:outline-obsidian sm:text-[0.75rem] ${
                    selected
                      ? 'bg-ivory text-obsidian lg:bg-obsidian lg:text-white'
                      : 'bg-transparent text-white/38 hover:text-white/70 lg:text-obsidian/50 lg:hover:text-obsidian'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-1 flex-col gap-4 lg:gap-5">
            {weightUnit === 'st_lb' ? (
              <StoneWeightControl
                label="Current weight"
                stones={stoneDisplay?.stones ?? null}
                pounds={
                  stoneDisplay != null ? roundWeightDisplay(stoneDisplay.pounds, 1) : null
                }
                minKg={LIMITS.weightKgMin}
                maxKg={weightSliderMaxKg}
                hardMaxKg={LIMITS.weightKgMax}
                valueKg={currentWeightKg}
                unitControl={weightUnitControl}
                unitDensity="chevron"
                onChangeKg={setCurrentWeightKg}
                onChangeStone={(st, lb) => {
                  const next = roundWeightDisplay(stonePoundsToKg(st, lb), 2);
                  setCurrentWeightKg(
                    Math.min(LIMITS.weightKgMax, Math.max(LIMITS.weightKgMin, next)),
                  );
                }}
              />
            ) : (
              <ProjectionSlider
                label="Current weight"
                value={displayWeight}
                min={weightMinDisplay ?? 0}
                max={weightMaxDisplay ?? 0}
                entryMax={weightEntryMaxDisplay ?? undefined}
                step={weightStep(weightUnit)}
                decimals={weightUnit === 'kg' ? 1 : 0}
                unitControl={weightUnitControl}
                onChange={setWeightFromDisplay}
              />
            )}

            {mode === 'body_composition' ? (
              <ProjectionSlider
                label="Current body fat"
                value={currentBodyFatPct}
                min={LIMITS.bodyFatMin}
                max={LIMITS.bodyFatMax}
                step={1}
                unitLabel="%"
                decimals={0}
                onChange={setCurrentBodyFatPct}
              />
            ) : null}

            {mode === 'weight_loss' ? (
              weightUnit === 'st_lb' ? (
                <StoneWeightControl
                  label="Desired weight loss"
                  stones={
                    desiredLossKg != null ? kgToStonePounds(desiredLossKg).stones : null
                  }
                  pounds={
                    desiredLossKg != null
                      ? roundWeightDisplay(kgToStonePounds(desiredLossKg).pounds, 1)
                      : null
                  }
                  minKg={LIMITS.minLossKg}
                  maxKg={lossDisplayMaxKg}
                  valueKg={desiredLossKg}
                  unitControl={weightUnitControl}
                  unitDensity="chevron"
                  onChangeKg={setDesiredLossKg}
                  onChangeStone={(st, lb) =>
                    setDesiredLossKg(
                      roundWeightDisplay(
                        Math.min(
                          lossDisplayMaxKg,
                          Math.max(LIMITS.minLossKg, stonePoundsToKg(st, lb)),
                        ),
                        2,
                      ),
                    )
                  }
                />
              ) : (
                <ProjectionSlider
                  label="Desired weight loss"
                  value={lossDisplay}
                  min={lossMinDisplay ?? 1}
                  max={Math.max(lossMinDisplay ?? 1, lossMaxDisplay ?? 1)}
                  step={weightStep(weightUnit)}
                  unitLabel={weightUnitLabel(weightUnit)}
                  decimals={weightUnit === 'kg' ? 1 : 0}
                  onChange={setLossFromDisplay}
                />
              )
            ) : (
              <ProjectionSlider
                label="Target body fat"
                value={targetBodyFatPct}
                min={bfSelectMin}
                max={Math.max(
                  bfSelectMin,
                  (currentBodyFatPct ?? bfSelectMin + LIMITS.minBodyFatDrop) -
                    LIMITS.minBodyFatDrop,
                )}
                step={1}
                unitLabel="%"
                decimals={0}
                onChange={setTargetBodyFatPct}
              />
            )}

            <HeightControl
              heightCm={heightCm}
              heightUnit={heightUnit}
              feet={heightFt?.feet ?? null}
              inches={heightFt != null ? Math.round(heightFt.inches) : null}
              onHeightCm={setHeightCm}
              onHeightUnit={setHeightUnit}
            />

            {mode === 'body_composition' ? (
              <div>
                <p className="pp-label mb-1.5 font-body text-[0.9375rem] leading-none font-medium text-white sm:text-base lg:text-obsidian">
                  Sex
                </p>
                <div
                  className="pp-segment flex h-11 w-full bg-[#25272A] p-0.5 lg:bg-[#E8E7E4]"
                  role="radiogroup"
                  aria-label="Sex"
                >
                  {SEX_OPTIONS.map((option) => {
                    const selected = sex === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setSex(option.value)}
                        className={`flex h-full flex-1 items-center justify-center px-2 font-body text-[0.6875rem] font-semibold tracking-[0.1em] uppercase transition-colors duration-200 ease-out focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice lg:focus-visible:outline-obsidian sm:text-[0.75rem] ${
                          selected
                            ? 'bg-ivory text-obsidian lg:bg-obsidian lg:text-white'
                            : 'bg-transparent text-white/38 hover:text-white/70 lg:text-obsidian/50 lg:hover:text-obsidian'
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>

          <div className="mt-5 lg:hidden">
            <button
              type="button"
              className="group btn-ice-fill inline-flex w-full items-center justify-center rounded-sm bg-ice px-7 py-3.5 font-body text-[0.8125rem] font-semibold tracking-[0.06em] text-obsidian uppercase focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice disabled:cursor-not-allowed disabled:opacity-40"
              disabled={!measurementsComplete}
              aria-describedby="pp-mobile-calc-hint"
              onClick={handleMobileCalculate}
            >
              <span className="btn-ice-fill__label">Calculate my shred</span>
            </button>
            <p
              id="pp-mobile-calc-hint"
              className={`mt-2.5 font-body text-[0.8125rem] leading-[1.5] ${
                !measurementsComplete
                  ? mobileCalcTouched
                    ? 'text-ice'
                    : 'text-white/55'
                  : 'text-white/45'
              }`}
              aria-live="polite"
            >
              {!measurementsComplete
                ? missingMeasurementsLabel
                : mobileResultsRevealed
                  ? 'Results update as you adjust your measurements.'
                  : 'All measurements look ready — calculate to see your projection.'}
            </p>
          </div>
        </div>

        <div
          className={`pp-results-shell min-w-0 lg:h-full ${
            mobileResultsRevealed ? 'is-mobile-revealed' : ''
          }`}
        >
          <div className="pp-results flex flex-col border-t border-white/12 bg-transparent px-0 pt-6 pb-0 text-white max-lg:border-t-0 max-lg:pt-0 lg:h-full lg:overflow-hidden lg:rounded-[6px] lg:border-0 lg:bg-obsidian lg:px-8 lg:py-5">
            {showAssessment ? (
              <div className="flex min-h-0 flex-1 flex-col py-1 sm:py-2">
                <p className="font-body text-[0.6875rem] font-medium tracking-[0.18em] text-ice uppercase">
                  Individual assessment recommended
                </p>
                <h3 className="mt-3 font-display-section text-[clamp(1.5rem,3.5vw,2.15rem)] leading-[0.95] text-white">
                  We can&apos;t project that automatically.
                </h3>
                <p className="mt-3 max-w-md font-body text-[0.9875rem] leading-[1.6] text-white/55">
                  {result != null && !result.ok
                    ? result.message
                    : 'Adjust your inputs or apply for a personalised coaching assessment.'}
                </p>
              </div>
            ) : (
              <div className="flex min-h-0 flex-1 flex-col">
                <div
                  key={metricsReady ? `revealed-metrics-${revealEpoch}` : 'dormant-metrics'}
                  className="grid grid-cols-[minmax(0,1fr)_2.25rem_minmax(0,1fr)] items-center gap-y-1.5 border-b border-white/10 pb-2.5 sm:grid-cols-[minmax(0,1fr)_2.75rem_minmax(0,1fr)] sm:pb-3"
                >
                  <p className="min-w-0 text-left font-body text-[0.625rem] font-medium tracking-[0.16em] text-white/40 uppercase">
                    Current weight
                  </p>
                  <span aria-hidden="true" />
                  <p className="min-w-0 text-right font-body text-[0.625rem] font-medium tracking-[0.16em] text-white/40 uppercase">
                    Projected goal weight
                  </p>
                  <p
                    className={`min-w-0 text-left font-display text-[clamp(1.25rem,4.2vw,2rem)] leading-none tracking-[-0.03em] break-words tabular-nums ${
                      currentWeightKg != null ? 'text-white' : 'text-white/35'
                    }`}
                  >
                    {currentWeightKg != null
                      ? formatWeightKg(currentWeightKg, weightUnit)
                      : '—'}
                  </p>
                  <div
                    className="col-start-2 row-start-2 flex items-center justify-center self-center text-white/45"
                    aria-hidden="true"
                  >
                    <svg width="18" height="12" viewBox="0 0 18 12" fill="none">
                      <path
                        d="M1 6h14M11 2l4 4-4 4"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="square"
                        strokeLinejoin="miter"
                      />
                    </svg>
                  </div>
                  <p
                    className={`min-w-0 text-right font-display text-[clamp(1.25rem,4.2vw,2rem)] leading-none tracking-[-0.03em] break-words tabular-nums transition-colors duration-200 ${
                      metricsReady && projected != null ? 'text-ice' : 'text-white/35'
                    } ${metricsReady && !reduceMotion ? 'projection-reveal-value' : ''}`}
                  >
                    {metricsReady && projected != null
                      ? formatWeightKg(projected, weightUnit)
                      : '—'}
                  </p>
                </div>

                <div
                  key={
                    timeframeReady
                      ? `revealed-timeframe-${revealEpoch}`
                      : requiresTimeframeAssessment
                        ? `assessment-timeframe-${revealEpoch}`
                        : 'dormant-timeframe'
                  }
                  className="pt-2.5 pb-1 sm:pt-3 sm:pb-1.5"
                >
                  <p className="mb-1.5 font-body text-[0.6875rem] font-medium tracking-[0.18em] text-white/45 uppercase">
                    Estimated timeframe
                  </p>
                  {timeframeReady && timeframe ? (
                    <p
                      className={`font-display text-[clamp(2.35rem,6.5vw,4.25rem)] leading-[0.9] tracking-[-0.04em] tabular-nums text-ice transition-colors duration-200 ${
                        !reduceMotion ? 'projection-reveal-value' : ''
                      }`}
                    >
                      {timeframe.minWeeks === timeframe.maxWeeks ? (
                        <>
                          <AnimatedNumber value={timeframe.minWeeks} reduceMotion={reduceMotion} />
                          <span className="ml-2.5 align-baseline font-body text-[0.6875rem] font-semibold tracking-[0.16em] text-ice uppercase sm:text-[0.75rem]">
                            {timeframe.minWeeks === 1 ? 'Week' : 'Weeks'}
                          </span>
                        </>
                      ) : (
                        <>
                          <AnimatedNumber value={timeframe.minWeeks} reduceMotion={reduceMotion} />
                          <span>–</span>
                          <AnimatedNumber value={timeframe.maxWeeks} reduceMotion={reduceMotion} />
                          <span className="ml-2.5 align-baseline font-body text-[0.6875rem] font-semibold tracking-[0.16em] text-ice uppercase sm:text-[0.75rem]">
                            Weeks
                          </span>
                        </>
                      )}
                    </p>
                  ) : requiresTimeframeAssessment && timeframeAssessmentMessage ? (
                    <p
                      className={`max-w-md font-body text-[0.9375rem] leading-[1.45] text-white/55 sm:text-[1rem] ${
                        !reduceMotion ? 'projection-reveal-value' : ''
                      }`}
                    >
                      {timeframeAssessmentMessage}
                    </p>
                  ) : (
                    <p className="font-display text-[clamp(2.35rem,6.5vw,4.25rem)] leading-[0.9] tracking-[-0.04em] tabular-nums text-white/35">
                      <span aria-hidden="true">—</span>
                    </p>
                  )}
                </div>

                <div className="flex min-h-0 flex-1 flex-col">
                  <div
                    className={`w-full min-h-0 lg:max-h-[12.75rem] xl:max-h-[14.25rem] ${
                      timeframeReady ? 'flex-1' : 'max-lg:max-h-[7.5rem]'
                    }`}
                  >
                    <ProjectionGraph
                      startKg={currentWeightKg}
                      goalKg={timeframeReady ? projected : null}
                      timeframe={timeframeReady ? timeframe : null}
                      weightUnit={weightUnit}
                      reduceMotion={reduceMotion}
                      inactive={!timeframeReady}
                      drawKey={timeframeReady ? revealEpoch : 'dormant'}
                    />
                  </div>
                  {metricsReady ? (
                    <details className="projection-assumptions group mt-1 w-full shrink-0">
                      {/*
                        <summary> must be a direct child of <details>. Nesting it in a
                        wrapper causes browsers to invent a native “Details” control.
                      */}
                      <summary className="projection-assumptions__summary flex cursor-pointer list-none flex-wrap items-center justify-between gap-x-4 gap-y-1 outline-none">
                        <span className="min-w-0 font-body text-[0.75rem] leading-snug text-white/45 sm:text-[0.8125rem]">
                          Individual results may vary.
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-body text-[0.75rem] leading-none text-white/45 transition-colors group-hover:text-white/65 group-focus-within:text-white/65 sm:text-[0.8125rem]">
                          How we calculate
                          <svg
                            aria-hidden="true"
                            width="9"
                            height="9"
                            viewBox="0 0 8 8"
                            className="projection-assumptions__chevron shrink-0 text-white/45 group-open:rotate-180"
                          >
                            <path
                              d="M1.5 3 4 5.5 6.5 3"
                              stroke="currentColor"
                              strokeWidth="1.2"
                              fill="none"
                            />
                          </svg>
                        </span>
                      </summary>
                      <div className="mt-2 max-w-lg space-y-2 font-body text-[0.75rem] leading-[1.55] text-white/40 sm:text-[0.8125rem]">
                        <p>
                          Both By Weight and By Body Fat use one calculation engine. Three
                          scenarios assume weekly reductions of 0.5%, 0.75% and 1% of remaining
                          body weight (slow / middle / fast). Absolute weekly change therefore
                          scales with body weight. Durations are whole weeks. The Ice Teal graph
                          line is the middle scenario; the shaded band is the fast–slow range. The
                          graph and estimated timeframe use the same maths.
                        </p>
                        <p>
                          These are illustrative mathematical scenarios based on assumed rates —
                          not guaranteed results or individually prescribed weight-loss rates.
                        </p>
                        <p>
                          Current body fat may be self-estimated rather than professionally
                          measured. By Body Fat mode assumes lean mass stays constant while fat
                          mass changes. Composition figures shown are estimates derived from those
                          inputs, not precise measurements. Target body fat can be set as low as
                          8% (male) or 12% (female). Automated timeframes use higher floors (male
                          10% / female 16%); leaner selectable targets still show composition maths
                          in the shared results layout, without an unsupported week forecast.
                          Exceptionally lean targets are not universally safe, recommended, or
                          sustainable.
                        </p>
                        <p>
                          This is not a medical assessment, coaching prescription, or guarantee of
                          results.
                        </p>
                      </div>
                    </details>
                  ) : null}

                  {metricsReady &&
                  result?.ok &&
                  result.projection.mode === 'body_composition' ? (
                    <div
                      key={`composition-${revealEpoch}`}
                      className={`mt-2.5 ${!reduceMotion ? 'projection-reveal-value' : ''}`}
                    >
                      <CompositionBars
                        currentWeightKg={result.projection.currentWeightKg}
                        leanBodyMassKg={result.projection.leanBodyMassKg}
                        currentFatMassKg={result.projection.currentFatMassKg}
                        projectedWeightKg={result.projection.projectedWeightKg}
                        projectedFatMassKg={result.projection.projectedFatMassKg}
                      />
                    </div>
                  ) : null}
                </div>
              </div>
            )}

            {metricsReady || showAssessment ? (
              <div className="mt-3 border-t border-white/10 pt-3.5 sm:mt-4 sm:pt-4 lg:mt-auto">
                {metricsReady ? (
                  <div
                    key={`cta-${revealEpoch}`}
                    className={!reduceMotion ? 'projection-reveal-cta' : undefined}
                  >
                    <h3 className="font-display-section text-[clamp(1.15rem,2.4vw,1.65rem)] leading-[1.1] text-white whitespace-normal">
                      READY TO MAKE IT HAPPEN?
                    </h3>
                    <div className="mt-4">
                      <a
                        href="/apply"
                        className="group btn-ice-fill inline-flex w-full items-center rounded-sm bg-ice px-7 py-3.5 font-body text-[0.8125rem] font-semibold tracking-[0.04em] text-obsidian uppercase focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice md:px-9 md:py-4"
                      >
                        <span className="btn-ice-fill__label relative flex w-full items-center justify-center whitespace-nowrap">
                          Start your transformation
                          <span className="btn-arrow absolute right-0" aria-hidden="true">
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                              <path
                                d="M3 8h10M9 4l4 4-4 4"
                                stroke="currentColor"
                                strokeWidth="1.5"
                                strokeLinecap="square"
                                strokeLinejoin="miter"
                              />
                            </svg>
                          </span>
                        </span>
                      </a>
                    </div>
                  </div>
                ) : (
                  <div>
                    <a
                      href="/apply"
                      className="group btn-ice-fill inline-flex w-full items-center rounded-sm bg-ice px-7 py-3.5 font-body text-[0.8125rem] font-semibold tracking-[0.04em] text-obsidian uppercase focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice md:px-9 md:py-4"
                    >
                      <span className="btn-ice-fill__label relative flex w-full items-center justify-center whitespace-nowrap">
                        Start your transformation
                        <span className="btn-arrow absolute right-0" aria-hidden="true">
                          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path
                              d="M3 8h10M9 4l4 4-4 4"
                              stroke="currentColor"
                              strokeWidth="1.5"
                              strokeLinecap="square"
                              strokeLinejoin="miter"
                            />
                          </svg>
                        </span>
                      </span>
                    </a>
                  </div>
                )}
              </div>
            ) : null}

            <style>{`
              .projection-assumptions__summary {
                list-style: none;
              }
              .projection-assumptions__summary::-webkit-details-marker,
              .projection-assumptions__summary::marker {
                display: none;
                content: '';
              }
              .projection-assumptions__chevron {
                transition: transform 200ms cubic-bezier(0.22, 1, 0.36, 1);
              }
              .projection-assumptions[open] .projection-assumptions__chevron {
                transform: rotate(180deg);
              }
              @media (max-width: 1023px) {
                .pp-results-shell:not(.is-mobile-revealed) {
                  display: none;
                }
                .pp-results-shell.is-mobile-revealed .pp-results {
                  margin-top: 1.75rem;
                  padding-top: 1.5rem;
                  border-top: 1px solid rgba(255, 255, 255, 0.12);
                }
              }
              @media (prefers-reduced-motion: no-preference) {
                .projection-reveal-value {
                  animation: projection-reveal-in 480ms cubic-bezier(0.22, 1, 0.36, 1) both;
                }
                .projection-reveal-cta {
                  animation: projection-reveal-in 560ms 140ms cubic-bezier(0.22, 1, 0.36, 1) both;
                }
                .pp-results-shell.is-mobile-revealed .pp-results {
                  animation: projection-panel-reveal 520ms cubic-bezier(0.22, 1, 0.36, 1) both;
                }
                @keyframes projection-reveal-in {
                  from {
                    opacity: 0;
                    transform: translateY(6px);
                  }
                  to {
                    opacity: 1;
                    transform: translateY(0);
                  }
                }
                @keyframes projection-panel-reveal {
                  from {
                    opacity: 0;
                    transform: translateY(10px);
                  }
                  to {
                    opacity: 1;
                    transform: translateY(0);
                  }
                }
              }
              @media (prefers-reduced-motion: reduce) {
                .projection-assumptions__chevron {
                  transition: none;
                }
              }
            `}</style>
          </div>
        </div>
      </div>
    </div>
  );
}

function StoneWeightControl({
  label,
  stones,
  pounds,
  minKg,
  maxKg,
  hardMaxKg,
  valueKg,
  unitLabel,
  unitControl,
  unitDensity = 'labeled',
  onChangeKg,
  onChangeStone,
}: {
  label: string;
  stones: number | null;
  pounds: number | null;
  minKg: number;
  maxKg: number;
  hardMaxKg?: number;
  valueKg: number | null;
  unitLabel?: string;
  unitControl?: ReactNode;
  unitDensity?: 'labeled' | 'chevron';
  onChangeKg: (kg: number) => void;
  onChangeStone: (stones: number, pounds: number) => void;
}) {
  const id = useId();
  const committed = valueKg != null && Number.isFinite(valueKg);
  const trackMaxKg = Math.min(
    hardMaxKg ?? maxKg,
    Math.max(maxKg, committed ? valueKg : maxKg),
  );
  const progress =
    !committed || trackMaxKg === minKg ? 0 : ((valueKg - minKg) / (trackMaxKg - minKg)) * 100;
  const [stoneDraft, setStoneDraft] = useState<string | null>(null);
  const [poundDraft, setPoundDraft] = useState<string | null>(null);

  useEffect(() => {
    setStoneDraft(null);
    setPoundDraft(null);
  }, [valueKg, stones, pounds]);

  const commitStones = () => {
    if (stoneDraft == null) return;
    const trimmed = stoneDraft.trim();
    if (trimmed === '' || trimmed === '—' || trimmed === '-') {
      setStoneDraft(null);
      return;
    }
    const parsed = Number.parseInt(trimmed, 10);
    if (Number.isFinite(parsed)) onChangeStone(parsed, pounds ?? 0);
    setStoneDraft(null);
  };

  const commitPounds = () => {
    if (poundDraft == null) return;
    const trimmed = poundDraft.trim();
    if (trimmed === '' || trimmed === '—' || trimmed === '-') {
      setPoundDraft(null);
      return;
    }
    const parsed = Number.parseFloat(trimmed.replace(',', '.'));
    if (Number.isFinite(parsed)) onChangeStone(stones ?? 0, parsed);
    setPoundDraft(null);
  };

  return (
    <div>
      <div className="mb-2.5 flex items-center justify-between gap-3 max-[340px]:flex-wrap">
        <label
          htmlFor={id}
          className="pp-label min-w-0 shrink font-body text-[0.9375rem] leading-none font-medium text-white sm:text-base lg:text-obsidian"
        >
          {label}
        </label>
        <MeasureInputShell
          unitDensity={unitDensity}
          unit={unitControl ?? (unitLabel ? <MeasureStaticUnit label={unitLabel} /> : null)}
        >
          <MeasureNumberField
            ariaLabel={`${label} stones`}
            value={
              stoneDraft ??
              (committed && stones != null ? formatInstrumentValue(stones, 0) : '')
            }
            placeholder="—"
            empty={!committed && stoneDraft == null}
            compact
            widthClass="w-[1.85rem]"
            inputMode="numeric"
            onChange={setStoneDraft}
            onBlur={commitStones}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.currentTarget.blur();
            }}
          />
          <MeasureMicroLabel>st</MeasureMicroLabel>
          <MeasureNumberField
            ariaLabel={`${label} pounds`}
            value={
              poundDraft ??
              (committed && pounds != null ? formatInstrumentValue(pounds, 1) : '')
            }
            placeholder="—"
            empty={!committed && poundDraft == null}
            compact
            widthClass="w-[2.85rem]"
            onChange={setPoundDraft}
            onBlur={commitPounds}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.currentTarget.blur();
            }}
          />
          <MeasureMicroLabel>lb</MeasureMicroLabel>
        </MeasureInputShell>
      </div>
      <ProjectionRange
        id={id}
        min={minKg}
        max={trackMaxKg}
        hardMax={hardMaxKg ?? maxKg}
        step={KG_PER_LB}
        nudgeStep={KG_PER_LB}
        value={committed ? valueKg : minKg}
        committed={committed}
        progress={progress}
        ariaLabel={label}
        valueText={
          committed && stones != null && pounds != null
            ? `${stones} st ${formatInstrumentValue(pounds, 1)} lb`
            : 'Not set'
        }
        onChange={(kg) => {
          const { stones: nextSt, pounds: nextLb } = kgToStonePounds(kg);
          onChangeStone(nextSt, Math.round(nextLb));
        }}
      />
    </div>
  );
}

/** Inch bounds that stay within the validated adult centimetre range. */
const HEIGHT_INCH_MIN = Math.ceil(LIMITS.heightCmMin / CM_PER_INCH);
const HEIGHT_INCH_MAX = Math.floor(LIMITS.heightCmMax / CM_PER_INCH);

function clampHeightCm(cm: number) {
  return Math.min(LIMITS.heightCmMax, Math.max(LIMITS.heightCmMin, roundHeightCm(cm)));
}

function heightCmToTotalInches(cm: number) {
  return Math.min(
    HEIGHT_INCH_MAX,
    Math.max(HEIGHT_INCH_MIN, Math.round(cm / CM_PER_INCH)),
  );
}

function totalInchesToHeightCm(totalInches: number) {
  const feet = Math.floor(totalInches / INCHES_PER_FOOT);
  const inches = totalInches % INCHES_PER_FOOT;
  return clampHeightCm(feetInchesToCm(feet, inches));
}

function HeightControl({
  heightCm,
  heightUnit,
  feet,
  inches,
  onHeightCm,
  onHeightUnit,
}: {
  heightCm: number | null;
  heightUnit: HeightUnit;
  feet: number | null;
  inches: number | null;
  onHeightCm: (cm: number) => void;
  onHeightUnit: (unit: HeightUnit) => void;
}) {
  const id = useId();
  const [cmDraft, setCmDraft] = useState<string | null>(null);
  const [feetDraft, setFeetDraft] = useState<string | null>(null);
  const [inchesDraft, setInchesDraft] = useState<string | null>(null);
  const committed = heightCm != null && Number.isFinite(heightCm);
  const dual = heightUnit === 'ft_in';

  useEffect(() => {
    setCmDraft(null);
    setFeetDraft(null);
    setInchesDraft(null);
  }, [heightCm, feet, inches, heightUnit]);

  const sliderMin = dual ? HEIGHT_INCH_MIN : LIMITS.heightCmMin;
  const sliderMax = dual ? HEIGHT_INCH_MAX : LIMITS.heightCmMax;
  const sliderValue = committed
    ? dual
      ? heightCmToTotalInches(heightCm)
      : Math.round(heightCm)
    : sliderMin;
  const progress =
    !committed || sliderMax === sliderMin
      ? 0
      : ((sliderValue - sliderMin) / (sliderMax - sliderMin)) * 100;

  const commitCm = () => {
    if (cmDraft == null) return;
    const trimmed = cmDraft.trim();
    if (trimmed === '' || trimmed === '—' || trimmed === '-') {
      setCmDraft(null);
      return;
    }
    const parsed = Number.parseInt(trimmed, 10);
    if (Number.isFinite(parsed)) {
      onHeightCm(clampHeightCm(parsed));
    }
    setCmDraft(null);
  };

  const commitFeet = () => {
    if (feetDraft == null) return;
    const trimmed = feetDraft.trim();
    if (trimmed === '' || trimmed === '—' || trimmed === '-') {
      setFeetDraft(null);
      return;
    }
    const parsed = Number.parseInt(trimmed, 10);
    if (Number.isFinite(parsed)) {
      onHeightCm(clampHeightCm(feetInchesToCm(parsed, inches ?? 0)));
    }
    setFeetDraft(null);
  };

  const commitInches = () => {
    if (inchesDraft == null) return;
    const trimmed = inchesDraft.trim();
    if (trimmed === '' || trimmed === '—' || trimmed === '-') {
      setInchesDraft(null);
      return;
    }
    const parsed = Number.parseInt(trimmed, 10);
    if (Number.isFinite(parsed)) {
      onHeightCm(clampHeightCm(feetInchesToCm(feet ?? 0, parsed)));
    }
    setInchesDraft(null);
  };

  const onSliderChange = (value: number) => {
    if (dual) {
      onHeightCm(totalInchesToHeightCm(value));
      return;
    }
    onHeightCm(clampHeightCm(value));
  };

  const unitControl = (
    <MeasureUnitSelect
      ariaLabel="Height unit"
      options={HEIGHT_UNIT_OPTIONS}
      value={heightUnit}
      onChange={onHeightUnit}
      showLabel={!dual}
    />
  );

  const valueText = !committed
    ? 'Not set'
    : dual && feet != null && inches != null
      ? `${feet} ft ${Math.round(inches)} in`
      : `${Math.round(heightCm as number)} cm`;

  return (
    <div>
      <div className="mb-2.5 flex items-center justify-between gap-3 max-[340px]:flex-wrap">
        <label
          htmlFor={id}
          className="pp-label min-w-0 shrink font-body text-[0.9375rem] leading-none font-medium text-white sm:text-base lg:text-obsidian"
        >
          Height
        </label>
        <MeasureInputShell unit={unitControl} unitDensity={dual ? 'chevron' : 'labeled'}>
          {heightUnit === 'cm' ? (
            <MeasureNumberField
              ariaLabel="Height in centimetres"
              value={cmDraft ?? (committed ? String(Math.round(heightCm)) : '')}
              placeholder="—"
              empty={!committed && cmDraft == null}
              inputMode="numeric"
              onChange={setCmDraft}
              onBlur={commitCm}
              onKeyDown={(event) => {
                if (event.key === 'Enter') event.currentTarget.blur();
              }}
            />
          ) : (
            <>
              <MeasureNumberField
                ariaLabel="Height feet"
                value={feetDraft ?? (committed && feet != null ? String(feet) : '')}
                placeholder="—"
                empty={!committed && feetDraft == null}
                compact
                widthClass="w-[1.5rem]"
                inputMode="numeric"
                onChange={setFeetDraft}
                onBlur={commitFeet}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') event.currentTarget.blur();
                }}
              />
              <MeasureMicroLabel>ft</MeasureMicroLabel>
              <MeasureNumberField
                ariaLabel="Height inches"
                value={inchesDraft ?? (committed && inches != null ? String(inches) : '')}
                placeholder="—"
                empty={!committed && inchesDraft == null}
                compact
                widthClass="w-[1.85rem]"
                inputMode="numeric"
                onChange={setInchesDraft}
                onBlur={commitInches}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') event.currentTarget.blur();
                }}
              />
              <MeasureMicroLabel>in</MeasureMicroLabel>
            </>
          )}
        </MeasureInputShell>
      </div>
      <ProjectionRange
        id={id}
        min={sliderMin}
        max={sliderMax}
        step={1}
        value={sliderValue}
        committed={committed}
        progress={progress}
        ariaLabel="Height"
        valueText={valueText}
        onChange={onSliderChange}
      />
    </div>
  );
}
