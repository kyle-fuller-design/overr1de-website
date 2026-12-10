import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import {
  calculateProjection,
  cmToNearestFeetInches,
  feetInchesToCm,
  formatWeightKg,
  INCHES_PER_FOOT,
  kgToDisplayWeight,
  kgToStonePounds,
  LIMITS,
  roundHeightCm,
  roundWeightDisplay,
  stonePoundsToKg,
  displayWeightToKg,
  targetBodyFatSelectMin,
  targetWeightBoundsKg,
  type BiologicalSex,
  type GoalMode,
  type HeightUnit,
  type WeightUnit,
} from '../../lib/physique-projection';
import AnimatedNumber from './AnimatedNumber';
import {
  currentBodyFatRangeMessage,
  currentWeightRangeMessage,
  heightCmRangeMessage,
  heightImperialRangeMessage,
  invalidNumberMessage,
  isOutOfRange,
  targetBodyFatBoundMessage,
  targetWeightBoundMessage,
} from './fieldValidation';
import ProjectionGraph from './ProjectionGraph';
import ProjectionSlider, {
  formatInstrumentValue,
  MeasureStepMarker,
} from './ProjectionSlider';
import {
  MEASURE_CONTROL_CLASS,
  MEASURE_FIELD_BG,
  MeasureFieldError,
  MeasureInputShell,
  MeasureInputStyles,
  MeasureMicroLabel,
  MeasureNumberField,
  MeasureSplitCell,
  MeasureSplitDivider,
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
  { value: 'st_lb' as const, label: 'ST / LB' },
  { value: 'lb' as const, label: 'LB' },
];

const HEIGHT_UNIT_OPTIONS = [
  { value: 'cm' as const, label: 'CM' },
  { value: 'ft_in' as const, label: 'FT / IN' },
];

function weightStep(unit: WeightUnit) {
  return unit === 'kg' ? 0.5 : 1;
}

type Props = {
  /** Homepage section uses h2; dedicated tool page uses h1 for document outline. */
  headingAs?: 'h1' | 'h2';
  /**
   * `homepage` — Ivory desktop / Obsidian mobile (existing).
   * `standalone` — full Obsidian tool page at every breakpoint.
   */
  theme?: 'homepage' | 'standalone';
};

function ResultsEmptyState({ reduceMotion = false }: { reduceMotion?: boolean }) {
  const maskId = useId().replace(/:/g, '');

  return (
    <div className="pp-empty relative flex min-h-[22rem] flex-1 flex-col items-center justify-center px-6 py-10 text-center lg:min-h-0">
      <div
        className="pointer-events-none absolute inset-4 opacity-[0.1] sm:inset-5"
        aria-hidden="true"
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(255,255,255,0.09) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255,255,255,0.09) 1px, transparent 1px)
          `,
          backgroundSize: '28px 28px',
        }}
      />
      <div className="relative z-[1] flex max-w-md flex-col items-center">
        <div
          className={`pp-empty-viz text-ice ${reduceMotion ? 'is-static' : ''}`}
          aria-hidden="true"
        >
          <svg
            className="pp-empty-svg"
            viewBox="0 0 220 120"
            fill="none"
            width="220"
            height="120"
          >
            <defs>
              <mask
                id={maskId}
                maskUnits="userSpaceOnUse"
                x="0"
                y="0"
                width="220"
                height="120"
              >
                <path
                  className="pp-empty-mask"
                  d="M12 28 C52 28 68 46 98 64 C128 82 150 98 208 108"
                  pathLength={100}
                  stroke="#fff"
                  strokeWidth="8"
                  strokeLinecap="round"
                  fill="none"
                />
              </mask>
            </defs>
            {/* Single stylised trajectory — descends toward the right */}
            <path
              className="pp-empty-path"
              d="M12 28 C52 28 68 46 98 64 C128 82 150 98 208 108"
              pathLength={100}
              stroke="currentColor"
              strokeWidth="2.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              mask={`url(#${maskId})`}
            />
          </svg>
        </div>

        <p className="mt-6 max-w-sm font-body text-[0.875rem] leading-relaxed text-white/45 sm:text-[0.9375rem]">
          Complete your details to reveal your estimated timeline.
        </p>
      </div>

      <style>{`
        .pp-empty-viz {
          width: min(19.375rem, 80%);
          height: auto;
          aspect-ratio: 220 / 120;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .pp-empty-svg {
          width: 100%;
          height: 100%;
          overflow: visible;
        }

        .pp-empty-path {
          fill: none;
          stroke-dasharray: 3.2 7.2;
          opacity: 0.94;
        }

        .pp-empty-mask {
          fill: none;
          stroke-dasharray: 100;
          stroke-dashoffset: 0;
        }

        .pp-empty-viz:not(.is-static) .pp-empty-mask {
          animation: pp-empty-reveal 5.6s cubic-bezier(0.4, 0.05, 0.2, 1) infinite;
        }

        .pp-empty-viz:not(.is-static) .pp-empty-path {
          animation: pp-empty-pulse 5.6s cubic-bezier(0.4, 0.05, 0.2, 1) infinite;
        }

        .pp-empty-viz:not(.is-static) .pp-empty-svg {
          transform-origin: center;
          animation: pp-empty-settle 5.6s cubic-bezier(0.22, 1, 0.36, 1) infinite;
        }

        /* Mask stroke reveals the dotted path left → right */
        @keyframes pp-empty-reveal {
          0% {
            stroke-dashoffset: 100;
          }
          40% {
            stroke-dashoffset: 0;
          }
          78% {
            stroke-dashoffset: 0;
          }
          78.01%,
          100% {
            stroke-dashoffset: 100;
          }
        }

        @keyframes pp-empty-pulse {
          0%,
          8% {
            opacity: 0.4;
          }
          40%,
          72% {
            opacity: 0.96;
          }
          86%,
          100% {
            opacity: 0;
          }
        }

        @keyframes pp-empty-settle {
          0%,
          12% {
            transform: translate3d(0, 5px, 0);
          }
          42%,
          72% {
            transform: translate3d(0, 0, 0);
          }
          88%,
          100% {
            transform: translate3d(0, 2px, 0);
          }
        }

        .pp-empty-viz.is-static .pp-empty-mask {
          stroke-dashoffset: 0;
        }
        .pp-empty-viz.is-static .pp-empty-path {
          opacity: 0.94;
        }

        @media (prefers-reduced-motion: reduce) {
          .pp-empty-viz:not(.is-static) .pp-empty-mask,
          .pp-empty-viz:not(.is-static) .pp-empty-path,
          .pp-empty-viz:not(.is-static) .pp-empty-svg {
            animation: none !important;
          }
          .pp-empty-viz:not(.is-static) .pp-empty-mask {
            stroke-dashoffset: 0;
          }
          .pp-empty-viz:not(.is-static) .pp-empty-path {
            opacity: 0.94;
          }
          .pp-empty-viz:not(.is-static) .pp-empty-svg {
            transform: none;
          }
        }
      `}</style>
    </div>
  );
}

/** Tailwind `lg` — desktop side-by-side calculator; below this, stacked + manual calc. */
const AUTO_CALC_MQ = '(min-width: 1024px)';

export default function PhysiqueProjectionTool({
  headingAs = 'h2',
  theme = 'homepage',
}: Props) {
  const HeadingTag = headingAs;
  const isStandalone = theme === 'standalone';
  const [mode, setMode] = useState<GoalMode>('weight_loss');
  const [weightUnit, setWeightUnit] = useState<WeightUnit>(DEFAULT_UNIT_PREFS.weightUnit);
  const [heightUnit, setHeightUnit] = useState<HeightUnit>(DEFAULT_UNIT_PREFS.heightUnit);
  const [prefsReady, setPrefsReady] = useState(false);

  const [sex, setSex] = useState<BiologicalSex | null>(null);

  const [heightCm, setHeightCm] = useState<number | null>(null);
  const [currentWeightKg, setCurrentWeightKg] = useState<number | null>(null);
  const [targetWeightKg, setTargetWeightKg] = useState<number | null>(null);
  const [currentBodyFatPct, setCurrentBodyFatPct] = useState<number | null>(null);
  const [targetBodyFatPct, setTargetBodyFatPct] = useState<number | null>(null);
  const [reduceMotion, setReduceMotion] = useState(false);
  /** Desktop (`lg+`): auto-calc. Mobile/tablet stacked layout: manual button. */
  const [autoCalculate, setAutoCalculate] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(AUTO_CALC_MQ).matches,
  );
  const resultsShellRef = useRef<HTMLDivElement>(null);
  const mobileCommittedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    const prefs = readUnitPrefs();
    setWeightUnit(prefs.weightUnit);
    setHeightUnit(prefs.heightUnit);
    setPrefsReady(true);

    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion = () => setReduceMotion(motionMq.matches);
    syncMotion();
    motionMq.addEventListener('change', syncMotion);

    const layoutMq = window.matchMedia(AUTO_CALC_MQ);
    const syncLayout = () => setAutoCalculate(layoutMq.matches);
    syncLayout();
    layoutMq.addEventListener('change', syncLayout);

    return () => {
      motionMq.removeEventListener('change', syncMotion);
      layoutMq.removeEventListener('change', syncLayout);
    };
  }, []);

  useEffect(() => {
    if (!prefsReady) return;
    writeUnitPrefs({ weightUnit, heightUnit });
  }, [weightUnit, heightUnit, prefsReady]);

  const bfSelectMin = sex
    ? targetBodyFatSelectMin(sex)
    : LIMITS.targetBodyFatSelectMinMale;

  const [fieldValidity, setFieldValidity] = useState({
    currentWeight: true,
    targetWeight: true,
    height: true,
    currentBodyFat: true,
    targetBodyFat: true,
  });

  const setFieldValid = (
    field: keyof typeof fieldValidity,
    valid: boolean,
  ) => {
    setFieldValidity((prev) => (prev[field] === valid ? prev : { ...prev, [field]: valid }));
  };

  useEffect(() => {
    setFieldValidity({
      currentWeight: true,
      targetWeight: true,
      height: true,
      currentBodyFat: true,
      targetBodyFat: true,
    });
  }, [mode]);

  const currentWeightOk = currentWeightKg != null && fieldValidity.currentWeight;
  const targetWeightOk = targetWeightKg != null && fieldValidity.targetWeight;
  const heightOk = heightCm != null && fieldValidity.height;
  const currentBodyFatOk = currentBodyFatPct != null && fieldValidity.currentBodyFat;
  const targetBodyFatOk = targetBodyFatPct != null && fieldValidity.targetBodyFat;

  const measurementsComplete =
    mode === 'weight_loss'
      ? currentWeightOk && targetWeightOk && heightOk
      : currentWeightOk &&
        heightOk &&
        currentBodyFatOk &&
        targetBodyFatOk &&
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
      targetWeightKg:
        mode === 'weight_loss'
          ? (targetWeightKg as number)
          : (currentWeightKg as number),
      currentBodyFatPct: currentBodyFatPct ?? LIMITS.bodyFatMin,
      targetBodyFatPct: targetBodyFatPct ?? bfSelectMin,
    });
  }, [
    measurementsComplete,
    mode,
    sex,
    heightCm,
    currentWeightKg,
    targetWeightKg,
    currentBodyFatPct,
    targetBodyFatPct,
    bfSelectMin,
  ]);

  const stoneDisplay = currentWeightKg != null ? kgToStonePounds(currentWeightKg) : null;
  const targetStoneDisplay =
    targetWeightKg != null ? kgToStonePounds(targetWeightKg) : null;

  const targetBounds =
    currentWeightKg != null && heightCm != null
      ? targetWeightBoundsKg(currentWeightKg, heightCm)
      : null;
  const targetMinKg =
    targetBounds != null
      ? Math.min(targetBounds.minKg, targetBounds.maxKg)
      : LIMITS.goalWeightKgFloor;
  const targetMaxKg =
    targetBounds != null
      ? Math.max(targetBounds.minKg, targetBounds.maxKg)
      : Math.max(
          LIMITS.goalWeightKgFloor,
          (currentWeightKg ?? LIMITS.weightKgSliderDefaultMax) - LIMITS.minLossKg,
        );

  const displayWeight =
    currentWeightKg == null || weightUnit === 'st_lb'
      ? null
      : roundWeightDisplay(
          kgToDisplayWeight(currentWeightKg, weightUnit),
          weightUnit === 'kg' ? 1 : 0,
        );
  const targetDisplay =
    targetWeightKg == null || weightUnit === 'st_lb'
      ? null
      : roundWeightDisplay(
          kgToDisplayWeight(targetWeightKg, weightUnit),
          weightUnit === 'kg' ? 1 : 0,
        );
  const targetMaxDisplay =
    weightUnit === 'st_lb'
      ? null
      : roundWeightDisplay(
          kgToDisplayWeight(targetMaxKg, weightUnit),
          weightUnit === 'kg' ? 1 : 0,
        );
  const targetMinDisplay =
    weightUnit === 'st_lb'
      ? null
      : roundWeightDisplay(
          kgToDisplayWeight(targetMinKg, weightUnit),
          weightUnit === 'kg' ? 1 : 0,
        );
  const setWeightFromDisplay = (display: number) => {
    if (weightUnit === 'st_lb') return;
    setCurrentWeightKg(roundWeightDisplay(displayWeightToKg(display, weightUnit), 2));
  };

  const setTargetFromDisplay = (display: number) => {
    if (weightUnit === 'st_lb') return;
    setTargetWeightKg(roundWeightDisplay(displayWeightToKg(display, weightUnit), 2));
  };

  const weightUnitControl = (
    <MeasureUnitSelect
      ariaLabel="Weight unit"
      options={WEIGHT_UNIT_OPTIONS}
      value={weightUnit}
      onChange={setWeightUnit}
    />
  );

  const projected =
    result?.ok
      ? result.projection.mode === 'weight_loss'
        ? result.projection.goalWeightKg
        : result.projection.projectedWeightKg
      : null;

  const timeframe = result?.ok ? result.projection.timeframe : null;
  /**
   * Full reveal (value rise, graph draw, CTA) only when entering the ready
   * state — desktop after valid completion; mobile after Calculate.
   * Input tweaks while ready reuse the same epoch so animations stay subtle.
   */
  const [revealEpoch, setRevealEpoch] = useState(0);
  const [readySnapshot, setReadySnapshot] = useState(false);
  /** Results stay empty/hidden until auto-calc (desktop) or Calculate (mobile). */
  const [resultsRevealed, setResultsRevealed] = useState(false);
  const [calcTouched, setCalcTouched] = useState(false);

  /** Stable key of committed measurement inputs — updates only after blur/Enter commits. */
  const projectionInputKey = useMemo(
    () =>
      [
        mode,
        sex ?? '',
        heightCm ?? '',
        currentWeightKg ?? '',
        targetWeightKg ?? '',
        currentBodyFatPct ?? '',
        targetBodyFatPct ?? '',
        fieldValidity.currentWeight,
        fieldValidity.targetWeight,
        fieldValidity.height,
        fieldValidity.currentBodyFat,
        fieldValidity.targetBodyFat,
      ].join('|'),
    [
      mode,
      sex,
      heightCm,
      currentWeightKg,
      targetWeightKg,
      currentBodyFatPct,
      targetBodyFatPct,
      fieldValidity,
    ],
  );

  /** Desktop: reveal when complete + valid; clear when incomplete/invalid. */
  useEffect(() => {
    if (!autoCalculate) return;
    if (measurementsComplete) {
      setResultsRevealed(true);
    } else {
      setResultsRevealed(false);
    }
  }, [autoCalculate, measurementsComplete, projectionInputKey]);

  /**
   * Mobile/tablet: hide results when inputs change after a manual calculate,
   * or when the set becomes incomplete — require Calculate again.
   */
  useEffect(() => {
    if (autoCalculate) return;
    if (!resultsRevealed) return;
    if (!measurementsComplete) {
      setResultsRevealed(false);
      mobileCommittedKeyRef.current = null;
      return;
    }
    if (
      mobileCommittedKeyRef.current != null &&
      mobileCommittedKeyRef.current !== projectionInputKey
    ) {
      setResultsRevealed(false);
      mobileCommittedKeyRef.current = null;
    }
  }, [autoCalculate, measurementsComplete, projectionInputKey, resultsRevealed]);

  /** Illustrative weight / composition maths succeeded and results are revealed. */
  const metricsReady = Boolean(resultsRevealed && result?.ok && projected != null);
  const timeframeReady = Boolean(metricsReady && timeframe != null);
  const requiresPersonalAssessment = Boolean(
    metricsReady &&
      result?.ok &&
      result.projection.mode === 'body_composition' &&
      result.projection.requiresPersonalAssessment,
  );
  const personalAssessmentMessage =
    metricsReady &&
    result?.ok &&
    result.projection.mode === 'body_composition' &&
    result.projection.personalAssessmentMessage
      ? result.projection.personalAssessmentMessage
      : null;
  /** Hard suitability failure — no composition maths shown. */
  const showAssessment =
    resultsRevealed && measurementsComplete && result != null && !result.ok;

  if (metricsReady !== readySnapshot) {
    setReadySnapshot(metricsReady);
    if (metricsReady) {
      setRevealEpoch((epoch) => epoch + 1);
    }
  }

  const missingMeasurements = useMemo(() => {
    const missing: string[] = [];
    if (currentWeightKg == null) missing.push('current weight');
    else if (!fieldValidity.currentWeight) missing.push('a valid current weight');
    if (heightCm == null) missing.push('height');
    else if (!fieldValidity.height) missing.push('a valid height');
    if (mode === 'weight_loss') {
      if (targetWeightKg == null) missing.push('target weight');
      else if (!fieldValidity.targetWeight) missing.push('a valid target weight');
    } else {
      if (currentBodyFatPct == null) missing.push('current body fat');
      else if (!fieldValidity.currentBodyFat) missing.push('a valid current body fat');
      if (targetBodyFatPct == null) missing.push('target body fat');
      else if (!fieldValidity.targetBodyFat) missing.push('a valid target body fat');
      if (sex == null) missing.push('sex');
    }
    return missing;
  }, [
    mode,
    currentWeightKg,
    heightCm,
    targetWeightKg,
    currentBodyFatPct,
    targetBodyFatPct,
    sex,
    fieldValidity,
  ]);

  const missingMeasurementsLabel =
    missingMeasurements.length === 0
      ? null
      : missingMeasurements.length === 1
        ? `Enter ${missingMeasurements[0]} to calculate.`
        : `Enter ${missingMeasurements.slice(0, -1).join(', ')} and ${
            missingMeasurements[missingMeasurements.length - 1]
          } to calculate.`;

  const measurementProgress = useMemo(() => {
    const checks =
      mode === 'weight_loss'
        ? [currentWeightOk, targetWeightOk, heightOk]
        : [sex != null, currentWeightOk, currentBodyFatOk, targetBodyFatOk, heightOk];
    const completed = checks.filter(Boolean).length;
    return { completed, total: checks.length };
  }, [
    mode,
    sex,
    currentWeightOk,
    targetWeightOk,
    heightOk,
    currentBodyFatOk,
    targetBodyFatOk,
  ]);

  const fieldSteps =
    mode === 'weight_loss'
      ? {
          sex: null as number | null,
          currentWeight: 1,
          targetWeight: 2,
          height: 3,
          currentBodyFat: null as number | null,
          targetBodyFat: null as number | null,
        }
      : {
          sex: 1,
          currentWeight: 2,
          currentBodyFat: 3,
          targetBodyFat: 4,
          height: 5,
          targetWeight: null as number | null,
        };

  const handleCalculate = () => {
    setCalcTouched(true);
    if (!measurementsComplete) return;
    mobileCommittedKeyRef.current = projectionInputKey;
    setResultsRevealed(true);
    // Stacked layout only — scroll results into view after reveal (never on desktop).
    if (!autoCalculate) {
      requestAnimationFrame(() => {
        resultsShellRef.current?.scrollIntoView({
          behavior: reduceMotion ? 'auto' : 'smooth',
          block: 'start',
        });
      });
    }
  };

  return (
    <div
      className={`physique-projection${isStandalone ? ' physique-projection--standalone' : ''}`}
      data-pp-theme={theme}
    >
      <MeasureInputStyles />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,0.42fr)_minmax(0,0.58fr)] lg:items-stretch lg:gap-x-10 lg:gap-y-8 xl:gap-x-12">
        <div className="flex min-w-0 flex-col lg:h-full">
          <header className="mb-4 md:mb-5 lg:mb-6">
            <p
              className={`pp-eyebrow mb-2.5 font-body text-[0.6875rem] font-medium tracking-[0.18em] text-ice uppercase md:mb-3.5 md:text-[0.75rem] md:tracking-[0.2em] ${
                isStandalone ? '' : 'lg:text-obsidian/55'
              }`}
            >
              THE ØVERR1DE SHRED CALCULATOR
            </p>
            <HeadingTag
              id="physique-projection-heading"
              className={`pp-heading font-display-section text-[clamp(2rem,3.6vw,3.15rem)] leading-[0.94] text-white xl:text-[clamp(2.15rem,3.2vw,3.35rem)] ${
                isStandalone ? '' : 'lg:text-obsidian'
              }`}
            >
              <span className="block">CALCULATE YOUR</span>
              <span className="mt-1 block md:mt-1.5">SHRED.</span>
            </HeadingTag>
            <p
              className={`mt-2.5 max-w-md font-body text-[0.96875rem] leading-[1.55] text-white/55 lg:mt-3 lg:text-[1rem] lg:leading-[1.6] ${
                isStandalone ? 'lg:text-white/50' : 'lg:text-obsidian/60'
              }`}
            >
              Your starting point. Your goal. Your estimated timeline.
            </p>
          </header>

          <div className="flex flex-col gap-2.5 lg:gap-3">
            <div
              className={`pp-segment flex h-11 w-full bg-[#25272A] p-0.5 ${
                isStandalone ? '' : 'lg:bg-[#E8E7E4]'
              }`}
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
                      setResultsRevealed(false);
                      setCalcTouched(false);
                      mobileCommittedKeyRef.current = null;
                    }}
                    className={`flex h-full flex-1 items-center justify-center px-2 font-body text-[0.6875rem] font-semibold tracking-[0.1em] uppercase focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice sm:text-[0.75rem] ${
                      isStandalone ? '' : 'lg:focus-visible:outline-obsidian'
                    } ${
                      selected
                        ? isStandalone
                          ? 'bg-ice text-obsidian'
                          : 'bg-ivory text-obsidian lg:bg-obsidian lg:text-white'
                        : isStandalone
                          ? 'bg-transparent text-white/38 hover:text-white/70'
                          : 'bg-transparent text-white/38 hover:text-white/70 lg:text-obsidian/50 lg:hover:text-obsidian'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            <div className="pp-measure-progress" aria-live="polite">
              <div className="mb-1.5 flex items-center justify-between gap-3">
                <p className="pp-measure-progress__label font-body text-[0.625rem] font-medium tracking-[0.16em] uppercase">
                  Your details
                </p>
                <p className="pp-measure-progress__label font-body text-[0.625rem] font-medium tracking-[0.12em] tabular-nums uppercase">
                  {measurementProgress.completed} / {measurementProgress.total}
                </p>
              </div>
              <div
                className="pp-measure-progress__track h-[3px] w-full overflow-hidden rounded-full"
                role="progressbar"
                aria-label="Details completion"
                aria-valuemin={0}
                aria-valuemax={measurementProgress.total}
                aria-valuenow={measurementProgress.completed}
              >
                <div
                  className="pp-measure-progress__fill h-full rounded-full"
                  style={{
                    width: `${
                      measurementProgress.total === 0
                        ? 0
                        : (measurementProgress.completed / measurementProgress.total) * 100
                    }%`,
                  }}
                />
              </div>
            </div>
          </div>

          <div className="mt-3.5 flex flex-1 flex-col gap-3.5 lg:mt-5 lg:gap-4">
            {mode === 'body_composition' && fieldSteps.sex != null ? (
              <SexSelectControl
                stepNumber={fieldSteps.sex}
                value={sex}
                onChange={setSex}
              />
            ) : null}

            {weightUnit === 'st_lb' ? (
              <StoneWeightControl
                label="Current weight"
                stepNumber={fieldSteps.currentWeight}
                complete={currentWeightOk}
                stones={stoneDisplay?.stones ?? null}
                pounds={
                  stoneDisplay != null ? roundWeightDisplay(stoneDisplay.pounds, 1) : null
                }
                minKg={LIMITS.weightKgMin}
                maxKg={LIMITS.weightKgMax}
                hardMaxKg={LIMITS.weightKgMax}
                valueKg={currentWeightKg}
                unitControl={weightUnitControl}
                boundKind="current"
                onValidityChange={(valid) => setFieldValid('currentWeight', valid)}
                onChangeStone={(st, lb) => {
                  setCurrentWeightKg(roundWeightDisplay(stonePoundsToKg(st, lb), 2));
                }}
              />
            ) : (
              <ProjectionSlider
                label="Current weight"
                stepNumber={fieldSteps.currentWeight}
                complete={currentWeightOk}
                value={displayWeight}
                min={
                  weightUnit === 'kg'
                    ? LIMITS.weightKgMin
                    : roundWeightDisplay(kgToDisplayWeight(LIMITS.weightKgMin, 'lb'), 0)
                }
                max={
                  weightUnit === 'kg'
                    ? LIMITS.weightKgMax
                    : roundWeightDisplay(kgToDisplayWeight(LIMITS.weightKgMax, 'lb'), 0)
                }
                step={weightStep(weightUnit)}
                decimals={weightUnit === 'kg' ? 1 : 0}
                unitControl={weightUnitControl}
                rangeUnit={weightUnit === 'kg' ? 'kg' : 'lb'}
                getErrorMessage={(_parsed, min, max) =>
                  currentWeightRangeMessage(
                    min,
                    max,
                    weightUnit === 'kg' ? 'kg' : 'lb',
                    weightUnit === 'kg' ? 1 : 0,
                  )
                }
                onValidityChange={(valid) => setFieldValid('currentWeight', valid)}
                onChange={setWeightFromDisplay}
              />
            )}

            {mode === 'body_composition' ? (
              <ProjectionSlider
                label="Current body fat"
                stepNumber={fieldSteps.currentBodyFat ?? undefined}
                complete={currentBodyFatOk}
                value={currentBodyFatPct}
                min={LIMITS.bodyFatMin}
                max={LIMITS.bodyFatMax}
                step={1}
                unitLabel="%"
                decimals={0}
                rangeUnit="%"
                getErrorMessage={(_parsed, min, max) => currentBodyFatRangeMessage(min, max)}
                onValidityChange={(valid) => setFieldValid('currentBodyFat', valid)}
                onChange={setCurrentBodyFatPct}
              />
            ) : null}

            {mode === 'weight_loss' ? (
              weightUnit === 'st_lb' ? (
                <StoneWeightControl
                  label="Target weight"
                  stepNumber={fieldSteps.targetWeight ?? undefined}
                  complete={targetWeightOk}
                  stones={targetStoneDisplay?.stones ?? null}
                  pounds={
                    targetStoneDisplay != null
                      ? roundWeightDisplay(targetStoneDisplay.pounds, 1)
                      : null
                  }
                  minKg={targetMinKg}
                  maxKg={targetMaxKg}
                  hardMaxKg={targetMaxKg}
                  valueKg={targetWeightKg}
                  unitControl={weightUnitControl}
                  boundKind="target"
                  onValidityChange={(valid) => setFieldValid('targetWeight', valid)}
                  onChangeStone={(st, lb) =>
                    setTargetWeightKg(roundWeightDisplay(stonePoundsToKg(st, lb), 2))
                  }
                />
              ) : (
                <ProjectionSlider
                  label="Target weight"
                  stepNumber={fieldSteps.targetWeight ?? undefined}
                  complete={targetWeightOk}
                  value={targetDisplay}
                  min={targetMinDisplay ?? 0}
                  max={Math.max(targetMinDisplay ?? 0, targetMaxDisplay ?? 0)}
                  step={weightStep(weightUnit)}
                  decimals={weightUnit === 'kg' ? 1 : 0}
                  unitControl={weightUnitControl}
                  rangeUnit={weightUnit === 'kg' ? 'kg' : 'lb'}
                  getErrorMessage={(parsed, min, max) => {
                    const kg = displayWeightToKg(parsed, weightUnit === 'lb' ? 'lb' : 'kg');
                    return targetWeightBoundMessage(
                      kg,
                      targetMinKg,
                      targetMaxKg,
                      weightUnit === 'lb' ? 'lb' : 'kg',
                    );
                  }}
                  onValidityChange={(valid) => setFieldValid('targetWeight', valid)}
                  onChange={setTargetFromDisplay}
                />
              )
            ) : (
              <ProjectionSlider
                label="Target body fat"
                stepNumber={fieldSteps.targetBodyFat ?? undefined}
                complete={targetBodyFatOk}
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
                rangeUnit="%"
                getErrorMessage={(parsed, min, max) =>
                  targetBodyFatBoundMessage(parsed, min, max)
                }
                onValidityChange={(valid) => setFieldValid('targetBodyFat', valid)}
                onChange={setTargetBodyFatPct}
              />
            )}

            <HeightControl
              stepNumber={fieldSteps.height}
              complete={heightOk}
              heightCm={heightCm}
              heightUnit={heightUnit}
              onValidityChange={(valid) => setFieldValid('height', valid)}
              onHeightCm={setHeightCm}
              onHeightUnit={setHeightUnit}
            />
          </div>

          {/* Manual calculate — stacked layouts only (`max-lg`). Desktop auto-calcs. */}
          <div className="mt-4 lg:hidden">
            <button
              type="button"
              className={`pp-calc-btn group inline-flex w-full items-center justify-center rounded-sm px-7 py-3.5 font-body text-[0.8125rem] font-semibold tracking-[0.06em] uppercase transition-[opacity,background-color,color] duration-200 ease-out focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice ${
                measurementsComplete ? 'is-ready' : 'is-disabled'
              }`}
              aria-describedby={
                !measurementsComplete && calcTouched ? 'pp-calc-hint' : undefined
              }
              onClick={handleCalculate}
            >
              <span className={measurementsComplete ? 'pp-calc-btn__label' : undefined}>
                Calculate my shred
              </span>
            </button>
            {!measurementsComplete && calcTouched && missingMeasurementsLabel ? (
              <p
                id="pp-calc-hint"
                className="pp-calc-hint mt-2.5 font-body text-[0.8125rem] leading-[1.5]"
                aria-live="polite"
              >
                {missingMeasurementsLabel}
              </p>
            ) : null}
          </div>
        </div>

        <div
          ref={resultsShellRef}
          className={`pp-results-shell min-w-0 lg:h-full ${
            resultsRevealed ? 'is-results-revealed' : ''
          } ${isStandalone ? 'pp-results-shell--standalone' : ''}`}
        >
          <div
            className={`pp-results flex flex-col border-t border-white/12 bg-transparent px-0 pt-6 pb-0 text-white max-lg:border-t-0 max-lg:pt-0 lg:h-full lg:overflow-hidden lg:rounded-[6px] lg:px-7 lg:py-5 xl:px-8 ${
              isStandalone
                ? 'lg:border lg:border-white/10 lg:bg-[#141618]'
                : 'lg:border-0 lg:bg-obsidian'
            }`}
          >
            {autoCalculate && !resultsRevealed && !showAssessment ? (
              <div
                key="empty"
                className={`flex min-h-0 flex-1 flex-col ${
                  !reduceMotion ? 'pp-results-crossfade' : ''
                }`}
              >
                <ResultsEmptyState reduceMotion={reduceMotion} />
              </div>
            ) : showAssessment ? (
              <div
                key="assessment"
                className={`flex min-h-0 flex-1 flex-col py-1 sm:py-2 ${
                  !reduceMotion ? 'pp-results-crossfade' : ''
                }`}
              >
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
              <div
                key={metricsReady ? `revealed-${revealEpoch}` : 'dormant'}
                className={`flex min-h-0 flex-1 flex-col ${
                  isStandalone && metricsReady && !reduceMotion ? 'pp-results-crossfade' : ''
                }`}
              >
                <div
                  key={metricsReady ? `revealed-metrics-${revealEpoch}` : 'dormant-metrics'}
                  className="grid grid-cols-[minmax(0,1fr)_2.25rem_minmax(0,1fr)] items-center gap-y-1.5 border-b border-white/10 pb-2.5 sm:grid-cols-[minmax(0,1fr)_2.75rem_minmax(0,1fr)] sm:pb-3"
                >
                  <p className="min-w-0 text-left font-body text-[0.625rem] font-medium tracking-[0.16em] text-white/50 uppercase">
                    Current weight
                  </p>
                  <span aria-hidden="true" />
                  <p className="min-w-0 text-right font-body text-[0.625rem] font-medium tracking-[0.16em] text-white/50 uppercase">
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
                  key={timeframeReady ? `revealed-timeframe-${revealEpoch}` : 'dormant-timeframe'}
                  className="pt-2.5 pb-1 sm:pt-3 sm:pb-1.5"
                >
                  <p className="mb-1.5 font-body text-[0.6875rem] font-medium tracking-[0.18em] text-white/55 uppercase">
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
                  ) : (
                    <p className="font-display text-[clamp(2.35rem,6.5vw,4.25rem)] leading-[0.9] tracking-[-0.04em] tabular-nums text-white/35">
                      <span aria-hidden="true">—</span>
                    </p>
                  )}
                </div>

                <div className="flex min-h-0 flex-1 flex-col">
                  <div
                    className={`w-full shrink-0 ${
                      timeframeReady
                        ? 'lg:max-h-[12.75rem] xl:max-h-[14.25rem]'
                        : 'max-h-[7.5rem] lg:max-h-[10.5rem]'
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
                  {requiresPersonalAssessment && personalAssessmentMessage ? (
                    <p
                      className={`mt-2 font-body text-[0.75rem] leading-snug text-white/55 sm:text-[0.8125rem] ${
                        !reduceMotion ? 'projection-reveal-value' : ''
                      }`}
                    >
                      {personalAssessmentMessage}
                    </p>
                  ) : null}
                  {metricsReady ? (
                    <details className="projection-assumptions group mt-2 w-full shrink-0">
                      {/*
                        <summary> must be a direct child of <details>. Nesting it in a
                        wrapper causes browsers to invent a native “Details” control.
                      */}
                      <summary className="projection-assumptions__summary flex cursor-pointer list-none flex-wrap items-center justify-between gap-x-4 gap-y-1 outline-none">
                        <span className="min-w-0 font-body text-[0.75rem] leading-snug text-white/55 sm:text-[0.8125rem]">
                          Individual results may vary.
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-body text-[0.75rem] leading-none text-white/55 transition-colors group-hover:text-white/75 group-focus-within:text-white/75 sm:text-[0.8125rem]">
                          How we calculate
                          <svg
                            aria-hidden="true"
                            width="9"
                            height="9"
                            viewBox="0 0 8 8"
                            className="projection-assumptions__chevron shrink-0 text-white/55 group-open:rotate-180"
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
                      <div className="mt-2 max-w-lg space-y-2 font-body text-[0.75rem] leading-[1.55] text-white/55 sm:text-[0.8125rem]">
                        <p>
                          By Weight and By Body Fat share the same calculation. Each week, weight is
                          reduced by 0.5%, 0.75% or 1% of the remaining body weight (slow, middle and
                          fast scenarios). Absolute weekly change therefore scales with body weight.
                          Durations are given in whole weeks. The Ice Teal line shows the middle
                          scenario. The shaded band covers the fast to slow range. The graph and
                          estimated timeframe use the same figures.
                        </p>
                        <p>
                          These are illustrative mathematical scenarios based on assumed rates. They
                          are not guaranteed results, and they are not individually prescribed
                          weight-loss rates.
                        </p>
                        {result?.ok && result.projection.mode === 'body_composition' ? (
                          <p>
                            In By Body Fat mode, goal weight is estimated by holding lean mass
                            constant at{' '}
                            {formatWeightKg(result.projection.leanBodyMassKg, weightUnit)}, while fat
                            mass changes from{' '}
                            {formatWeightKg(result.projection.currentFatMassKg, weightUnit)} to{' '}
                            {formatWeightKg(result.projection.projectedFatMassKg, weightUnit)}. That
                            constant lean-mass assumption is for modelling only. Lean mass retention
                            is not guaranteed. Current body fat may be self-estimated. Targets can
                            go as low as 8% (male) or 12% (female). Those minima are not recommended
                            or universally appropriate, and exceptionally lean goals are not
                            universally safe or sustainable. A personalised coaching timeframe for
                            advanced physique goals still needs individual assessment.
                          </p>
                        ) : (
                          <p>
                            In By Body Fat mode, targets can go as low as 8% (male) or 12% (female).
                            Those minima are not recommended or universally appropriate.
                          </p>
                        )}
                        <p>
                          This is not a medical assessment, a coaching prescription, or a guarantee
                          of results.
                        </p>
                      </div>
                    </details>
                  ) : null}
                </div>
              </div>
            )}

            {metricsReady || showAssessment ? (
              <div className="mt-4 border-t border-white/10 pt-4 sm:mt-5 sm:pt-5 lg:mt-auto">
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
                        href="/apply/"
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
                      href="/apply/"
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
                .pp-results-shell:not(.is-results-revealed) {
                  display: none;
                }
                .pp-results-shell.is-results-revealed .pp-results {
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
                .pp-results-crossfade {
                  animation: pp-results-crossfade 320ms cubic-bezier(0.22, 1, 0.36, 1) both;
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
                @keyframes pp-results-crossfade {
                  from {
                    opacity: 0;
                  }
                  to {
                    opacity: 1;
                  }
                }
              }
              /* Stacked layout only — desktop keeps the panel fixed and crossfades content. */
              @media (max-width: 1023px) and (prefers-reduced-motion: no-preference) {
                .pp-results-shell.is-results-revealed .pp-results {
                  animation: projection-panel-reveal 520ms cubic-bezier(0.22, 1, 0.36, 1) both;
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

/** Sex dropdown — matches numerical measure field chrome on all breakpoints. */
function SexSelectControl({
  stepNumber,
  value,
  onChange,
}: {
  stepNumber: number;
  value: BiologicalSex | null;
  onChange: (sex: BiologicalSex) => void;
}) {
  const id = useId();
  const empty = value == null;

  return (
    <div className="pp-measure-row flex items-center justify-between gap-3 max-[340px]:flex-wrap">
      <label
        htmlFor={id}
        className="pp-label flex min-w-0 shrink items-center gap-2 font-body text-[0.9375rem] leading-none font-medium text-white sm:text-base lg:text-obsidian"
      >
        <MeasureStepMarker step={stepNumber} complete={!empty} />
        <span className="min-w-0">Sex</span>
      </label>
      <label
        htmlFor={id}
        className={`measure-input-shell measure-sex-shell relative inline-flex h-11 ${MEASURE_CONTROL_CLASS} max-w-full shrink-0 cursor-pointer items-stretch overflow-hidden rounded-[2px]`}
        style={{ backgroundColor: MEASURE_FIELD_BG }}
      >
        <select
          id={id}
          aria-label="Sex"
          value={value ?? ''}
          onChange={(event) => {
            const next = event.target.value;
            if (next === 'male' || next === 'female') onChange(next);
          }}
            className={`measure-sex-select h-full w-full cursor-pointer appearance-none bg-transparent py-0 pr-9 pl-3 text-center font-body text-[0.84375rem] leading-none font-medium tracking-normal outline-none ${
              empty ? 'is-empty' : ''
            }`}
          >
            <option value="" disabled>
              Select
            </option>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
        <svg
          aria-hidden="true"
          width="8"
          height="8"
          viewBox="0 0 8 8"
          className="measure-unit-chevron pointer-events-none absolute top-1/2 right-3 -translate-y-1/2"
        >
          <path d="M1.5 3 4 5.5 6.5 3" stroke="currentColor" strokeWidth="1.25" fill="none" />
        </svg>
      </label>
    </div>
  );
}

function StoneWeightControl({
  label,
  stepNumber,
  complete = false,
  stones,
  pounds,
  minKg,
  maxKg,
  hardMaxKg,
  valueKg,
  unitLabel,
  unitControl,
  unitDensity = 'labeled',
  boundKind = 'current',
  onValidityChange,
  onChangeStone,
}: {
  label: string;
  stepNumber?: number;
  complete?: boolean;
  stones: number | null;
  pounds: number | null;
  minKg: number;
  maxKg: number;
  hardMaxKg?: number;
  valueKg: number | null;
  unitLabel?: string;
  unitControl?: ReactNode;
  unitDensity?: 'labeled' | 'chevron';
  boundKind?: 'current' | 'target';
  onValidityChange?: (valid: boolean) => void;
  onChangeStone: (stones: number, pounds: number) => void;
}) {
  const id = useId();
  const stonesInputId = `${id}-stones`;
  const poundsInputId = `${id}-pounds`;
  const errorId = `${id}-error`;
  const poundsInputRef = useRef<HTMLInputElement>(null);
  const validityRef = useRef(true);
  const committed = valueKg != null && Number.isFinite(valueKg);
  const ceiling = hardMaxKg ?? maxKg;
  const [stoneDraft, setStoneDraft] = useState<string | null>(null);
  const [poundDraft, setPoundDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const invalid = error != null;
  const editing = stoneDraft != null || poundDraft != null;

  const reportValidity = (valid: boolean) => {
    if (validityRef.current === valid) return;
    validityRef.current = valid;
    onValidityChange?.(valid);
  };

  const messageFor = (kg: number) =>
    boundKind === 'target'
      ? targetWeightBoundMessage(kg, minKg, ceiling, 'st_lb')
      : currentWeightRangeMessage(minKg, ceiling, 'kg', 1);

  useEffect(() => {
    if (error || editing) return;
    setStoneDraft(null);
    setPoundDraft(null);
  }, [valueKg, stones, pounds, error, editing]);

  useEffect(() => {
    if (editing) return;
    if (valueKg == null || !Number.isFinite(valueKg)) {
      setError(null);
      reportValidity(true);
      return;
    }
    if (isOutOfRange(valueKg, minKg, ceiling)) {
      setError(messageFor(valueKg));
      reportValidity(false);
      return;
    }
    if (error) setError(null);
    reportValidity(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valueKg, minKg, ceiling, editing]);

  const resolvePair = (nextSt: number, nextLb: number) => {
    const kg = roundWeightDisplay(stonePoundsToKg(nextSt, nextLb), 2);
    if (isOutOfRange(kg, minKg, ceiling)) {
      setError(messageFor(kg));
      reportValidity(false);
      return false;
    }
    setError(null);
    reportValidity(true);
    onChangeStone(nextSt, nextLb);
    return true;
  };

  const commitStones = () => {
    if (stoneDraft == null) return;
    const trimmed = stoneDraft.trim();
    if (trimmed === '' || trimmed === '—' || trimmed === '-') {
      setStoneDraft(null);
      if (poundDraft == null) {
        setError(null);
        reportValidity(true);
      }
      return;
    }
    const parsed = Number.parseInt(trimmed, 10);
    if (!Number.isFinite(parsed)) {
      setError(invalidNumberMessage());
      reportValidity(false);
      return;
    }
    const lb =
      poundDraft != null
        ? Number.parseFloat(poundDraft.replace(',', '.'))
        : (pounds ?? 0);
    if (!Number.isFinite(lb)) {
      setError(invalidNumberMessage());
      reportValidity(false);
      return;
    }
    if (resolvePair(parsed, lb)) {
      setStoneDraft(null);
      if (poundDraft != null) setPoundDraft(null);
    }
  };

  const commitPounds = () => {
    if (poundDraft == null) return;
    const trimmed = poundDraft.trim();
    if (trimmed === '' || trimmed === '—' || trimmed === '-') {
      setPoundDraft(null);
      if (stoneDraft == null) {
        setError(null);
        reportValidity(true);
      }
      return;
    }
    const parsed = Number.parseFloat(trimmed.replace(',', '.'));
    if (!Number.isFinite(parsed)) {
      setError(invalidNumberMessage());
      reportValidity(false);
      return;
    }
    const st =
      stoneDraft != null ? Number.parseInt(stoneDraft.trim(), 10) : (stones ?? 0);
    if (!Number.isFinite(st)) {
      setError(invalidNumberMessage());
      reportValidity(false);
      return;
    }
    if (resolvePair(st, parsed)) {
      setPoundDraft(null);
      if (stoneDraft != null) setStoneDraft(null);
    }
  };

  return (
    <div>
      <div className="pp-measure-row flex items-center justify-between gap-3 max-[340px]:flex-wrap">
        <label
          htmlFor={stonesInputId}
          className="pp-label flex min-w-0 shrink items-center gap-2 font-body text-[0.9375rem] leading-none font-medium text-white sm:text-base lg:text-obsidian"
        >
          {stepNumber != null ? (
            <MeasureStepMarker step={stepNumber} complete={complete && !invalid} />
          ) : null}
          <span className="min-w-0">{label}</span>
        </label>
        <MeasureInputShell
          flush
          invalid={invalid}
          unitDensity={unitDensity}
          unit={unitControl ?? (unitLabel ? <MeasureStaticUnit label={unitLabel} /> : null)}
        >
          <MeasureSplitCell htmlFor={stonesInputId}>
            <MeasureNumberField
              id={stonesInputId}
              ariaLabel={`${label} stones`}
              ariaInvalid={invalid}
              ariaDescribedBy={invalid ? errorId : undefined}
              value={
                stoneDraft ??
                (committed && stones != null ? formatInstrumentValue(stones, 0) : '')
              }
              placeholder="—"
              empty={!committed && stoneDraft == null}
              compact
              align="center"
              widthClass="w-full max-w-[2.25rem]"
              inputMode="numeric"
              enterKeyHint="next"
              onChange={setStoneDraft}
              onBlur={commitStones}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  event.currentTarget.blur();
                  poundsInputRef.current?.focus();
                }
              }}
            />
            <MeasureMicroLabel>st</MeasureMicroLabel>
          </MeasureSplitCell>
          <MeasureSplitDivider />
          <MeasureSplitCell htmlFor={poundsInputId}>
            <MeasureNumberField
              id={poundsInputId}
              inputRef={poundsInputRef}
              ariaLabel={`${label} pounds`}
              ariaInvalid={invalid}
              ariaDescribedBy={invalid ? errorId : undefined}
              value={
                poundDraft ??
                (committed && pounds != null ? formatInstrumentValue(pounds, 1) : '')
              }
              placeholder="—"
              empty={!committed && poundDraft == null}
              compact
              align="center"
              widthClass="w-full max-w-[2.75rem]"
              enterKeyHint="done"
              onChange={setPoundDraft}
              onBlur={commitPounds}
              onKeyDown={(event) => {
                if (event.key === 'Enter') event.currentTarget.blur();
              }}
            />
            <MeasureMicroLabel>lb</MeasureMicroLabel>
          </MeasureSplitCell>
        </MeasureInputShell>
      </div>
      {error ? <MeasureFieldError id={errorId} message={error} /> : null}
    </div>
  );
}

function normalizeFeetInches(feet: number, inches: number) {
  const total = Math.max(0, feet * INCHES_PER_FOOT + inches);
  return {
    feet: Math.floor(total / INCHES_PER_FOOT),
    inches: total % INCHES_PER_FOOT,
  };
}

function parseWholeNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === '' || trimmed === '—' || trimmed === '-') return null;
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number.parseInt(trimmed, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

function HeightControl({
  stepNumber,
  complete = false,
  heightCm,
  heightUnit,
  onValidityChange,
  onHeightCm,
  onHeightUnit,
}: {
  stepNumber?: number;
  complete?: boolean;
  heightCm: number | null;
  heightUnit: HeightUnit;
  onValidityChange?: (valid: boolean) => void;
  onHeightCm: (cm: number) => void;
  onHeightUnit: (unit: HeightUnit) => void;
}) {
  const id = useId();
  const primaryInputId = `${id}-primary`;
  const feetInputId = `${id}-feet`;
  const inchesInputId = `${id}-inches`;
  const errorId = `${id}-error`;
  const feetInputRef = useRef<HTMLInputElement>(null);
  const inchesInputRef = useRef<HTMLInputElement>(null);
  const lastEmittedCmRef = useRef<number | null>(null);
  const validityRef = useRef(true);

  const [cmDraft, setCmDraft] = useState<string | null>(null);
  const [feetDraft, setFeetDraft] = useState<string | null>(null);
  const [inchesDraft, setInchesDraft] = useState<string | null>(null);
  const [feetValue, setFeetValue] = useState<number | null>(null);
  const [inchesValue, setInchesValue] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const committed = heightCm != null && Number.isFinite(heightCm);
  const dual = heightUnit === 'ft_in';
  const imperialCommitted = feetValue != null && inchesValue != null;
  const invalid = error != null;
  const editing = cmDraft != null || feetDraft != null || inchesDraft != null;

  const reportValidity = (valid: boolean) => {
    if (validityRef.current === valid) return;
    validityRef.current = valid;
    onValidityChange?.(valid);
  };

  // Sync local FT/IN pair from canonical cm only when the parent value changed
  // externally (unit switch or CM commit) — never while typing or while invalid.
  useEffect(() => {
    if (error || editing) return;
    if (heightCm == null || !Number.isFinite(heightCm)) {
      lastEmittedCmRef.current = null;
      setFeetValue(null);
      setInchesValue(null);
      setFeetDraft(null);
      setInchesDraft(null);
      setCmDraft(null);
      return;
    }

    if (
      lastEmittedCmRef.current != null &&
      Math.abs(lastEmittedCmRef.current - heightCm) < 0.051
    ) {
      return;
    }

    const nearest = cmToNearestFeetInches(heightCm);
    setFeetValue(nearest.feet);
    setInchesValue(nearest.inches);
    setFeetDraft(null);
    setInchesDraft(null);
    setCmDraft(null);
    lastEmittedCmRef.current = heightCm;
  }, [heightCm, error, editing]);

  useEffect(() => {
    setCmDraft(null);
    setFeetDraft(null);
    setInchesDraft(null);
    setError(null);
    reportValidity(true);
  }, [heightUnit]);

  useEffect(() => {
    if (editing) return;
    if (heightCm == null || !Number.isFinite(heightCm)) {
      setError(null);
      reportValidity(true);
      return;
    }
    if (isOutOfRange(heightCm, LIMITS.heightCmMin, LIMITS.heightCmMax)) {
      setError(
        dual
          ? heightImperialRangeMessage(LIMITS.heightCmMin, LIMITS.heightCmMax)
          : heightCmRangeMessage(LIMITS.heightCmMin, LIMITS.heightCmMax),
      );
      reportValidity(false);
      return;
    }
    if (error) setError(null);
    reportValidity(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [heightCm, dual, editing]);

  const emitImperial = (feet: number, inches: number) => {
    const normalized = normalizeFeetInches(feet, inches);
    const cm = feetInchesToCm(normalized.feet, normalized.inches);
    if (isOutOfRange(cm, LIMITS.heightCmMin, LIMITS.heightCmMax)) {
      setFeetValue(normalized.feet);
      setInchesValue(normalized.inches);
      setError(heightImperialRangeMessage(LIMITS.heightCmMin, LIMITS.heightCmMax));
      reportValidity(false);
      return false;
    }
    lastEmittedCmRef.current = cm;
    setFeetValue(normalized.feet);
    setInchesValue(normalized.inches);
    setError(null);
    reportValidity(true);
    onHeightCm(cm);
    return true;
  };

  const commitCm = (rawOverride?: string) => {
    const raw = rawOverride ?? cmDraft;
    if (raw == null) return;
    const parsed = parseWholeNumber(raw);
    if (parsed == null) {
      setCmDraft(null);
      setError(null);
      reportValidity(true);
      return;
    }
    setCmDraft(raw);
    const next = roundHeightCm(parsed);
    if (isOutOfRange(next, LIMITS.heightCmMin, LIMITS.heightCmMax)) {
      setError(heightCmRangeMessage(LIMITS.heightCmMin, LIMITS.heightCmMax));
      reportValidity(false);
      return;
    }
    lastEmittedCmRef.current = null;
    setError(null);
    reportValidity(true);
    onHeightCm(next);
    setCmDraft(null);
  };

  const commitFeet = () => {
    if (feetDraft == null) return;
    const parsed = parseWholeNumber(feetDraft);
    if (parsed == null) {
      setFeetDraft(null);
      return;
    }
    const inchesForCommit =
      inchesDraft != null ? parseWholeNumber(inchesDraft) : inchesValue;
    if (emitImperial(parsed, inchesForCommit ?? 0)) {
      setFeetDraft(null);
      if (inchesDraft != null && inchesForCommit != null) setInchesDraft(null);
    }
  };

  const commitInches = () => {
    if (inchesDraft == null) return;
    const parsed = parseWholeNumber(inchesDraft);
    if (parsed == null) {
      setInchesDraft(null);
      return;
    }
    const feetForCommit = feetDraft != null ? parseWholeNumber(feetDraft) : feetValue;
    if (emitImperial(feetForCommit ?? 0, parsed)) {
      setInchesDraft(null);
      if (feetDraft != null && feetForCommit != null) setFeetDraft(null);
    }
  };

  const unitControl = (
    <MeasureUnitSelect
      ariaLabel="Height unit"
      options={HEIGHT_UNIT_OPTIONS}
      value={heightUnit}
      onChange={onHeightUnit}
    />
  );

  return (
    <div>
      <div className="pp-measure-row flex items-center justify-between gap-3 max-[340px]:flex-wrap">
        <label
          htmlFor={dual ? feetInputId : primaryInputId}
          className="pp-label flex min-w-0 shrink items-center gap-2 font-body text-[0.9375rem] leading-none font-medium text-white sm:text-base lg:text-obsidian"
        >
          {stepNumber != null ? (
            <MeasureStepMarker
              step={stepNumber}
              complete={
                complete &&
                !invalid &&
                (dual ? imperialCommitted : committed)
              }
            />
          ) : null}
          <span className="min-w-0">Height</span>
        </label>
        <MeasureInputShell
          unit={unitControl}
          flush={dual}
          invalid={invalid}
          valueInputId={dual ? undefined : primaryInputId}
        >
          {heightUnit === 'cm' ? (
            <MeasureNumberField
              id={primaryInputId}
              ariaLabel="Height in centimetres"
              ariaInvalid={invalid}
              ariaDescribedBy={invalid ? errorId : undefined}
              value={cmDraft ?? (committed ? String(Math.round(heightCm as number)) : '')}
              placeholder="—"
              empty={!committed && cmDraft == null}
              inputMode="numeric"
              enterKeyHint="done"
              onChange={setCmDraft}
              onBlur={(event) => commitCm(event.currentTarget.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') event.currentTarget.blur();
              }}
            />
          ) : (
            <HeightFtInFields
              feetInputId={feetInputId}
              inchesInputId={inchesInputId}
              feetInputRef={feetInputRef}
              inchesInputRef={inchesInputRef}
              feetDraft={feetDraft}
              inchesDraft={inchesDraft}
              feetValue={feetValue}
              inchesValue={inchesValue}
              invalid={invalid}
              errorId={errorId}
              onFeetDraft={setFeetDraft}
              onInchesDraft={setInchesDraft}
              onCommitFeet={commitFeet}
              onCommitInches={commitInches}
            />
          )}
        </MeasureInputShell>
      </div>
      {error ? <MeasureFieldError id={errorId} message={error} /> : null}
    </div>
  );
}

function HeightFtInFields({
  feetInputId,
  inchesInputId,
  feetInputRef,
  inchesInputRef,
  feetDraft,
  inchesDraft,
  feetValue,
  inchesValue,
  invalid = false,
  errorId,
  onFeetDraft,
  onInchesDraft,
  onCommitFeet,
  onCommitInches,
}: {
  feetInputId: string;
  inchesInputId: string;
  feetInputRef: RefObject<HTMLInputElement | null>;
  inchesInputRef: RefObject<HTMLInputElement | null>;
  feetDraft: string | null;
  inchesDraft: string | null;
  feetValue: number | null;
  inchesValue: number | null;
  invalid?: boolean;
  errorId?: string;
  onFeetDraft: (value: string) => void;
  onInchesDraft: (value: string) => void;
  onCommitFeet: () => void;
  onCommitInches: () => void;
}) {
  const feetEmpty = feetValue == null && feetDraft == null;
  const inchesEmpty = inchesValue == null && inchesDraft == null;

  return (
    <>
      <MeasureSplitCell htmlFor={feetInputId}>
        <MeasureNumberField
          id={feetInputId}
          inputRef={feetInputRef}
          ariaLabel="Height feet"
          ariaInvalid={invalid}
          ariaDescribedBy={invalid ? errorId : undefined}
          value={feetDraft ?? (feetValue != null ? String(feetValue) : '')}
          placeholder="—"
          empty={feetEmpty}
          compact
          align="center"
          widthClass="w-full max-w-[2.25rem]"
          inputMode="numeric"
          enterKeyHint="next"
          onChange={onFeetDraft}
          onBlur={onCommitFeet}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              event.currentTarget.blur();
              inchesInputRef.current?.focus();
            }
          }}
        />
        <MeasureMicroLabel>ft</MeasureMicroLabel>
      </MeasureSplitCell>
      <MeasureSplitDivider />
      <MeasureSplitCell htmlFor={inchesInputId}>
        <MeasureNumberField
          id={inchesInputId}
          inputRef={inchesInputRef}
          ariaLabel="Height inches"
          ariaInvalid={invalid}
          ariaDescribedBy={invalid ? errorId : undefined}
          value={inchesDraft ?? (inchesValue != null ? String(inchesValue) : '')}
          placeholder="—"
          empty={inchesEmpty}
          compact
          align="center"
          widthClass="w-full max-w-[2.25rem]"
          inputMode="numeric"
          enterKeyHint="done"
          onChange={onInchesDraft}
          onBlur={onCommitInches}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
          }}
        />
        <MeasureMicroLabel>in</MeasureMicroLabel>
      </MeasureSplitCell>
    </>
  );
}
