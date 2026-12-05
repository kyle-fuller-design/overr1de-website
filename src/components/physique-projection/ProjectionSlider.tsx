import { useEffect, useId, useState, type KeyboardEvent, type ReactNode } from 'react';
import {
  MeasureInputShell,
  MeasureNumberField,
  MeasureStaticUnit,
  SLIDER_TRACK_ACTIVE,
  SLIDER_TRACK_INACTIVE,
} from './UnifiedMeasureInput';

type Props = {
  label: string;
  /** `null` = untouched — dash placeholder, grey track, no active fill. */
  value: number | null;
  min: number;
  /** Visible slider / nudge ceiling (may extend below entryMax). */
  max: number;
  /**
   * Hard ceiling for typed entry and ± nudges.
   * Defaults to `max`. Use when the track starts lower but manual entry may raise it.
   */
  entryMax?: number;
  step: number;
  onChange: (value: number) => void;
  formatDisplay?: (value: number) => string;
  unitLabel?: string;
  unitControl?: ReactNode;
  decimals?: number;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

/** Format for instrument readout — no trailing zeros. */
export function formatInstrumentValue(value: number, decimals = 1): string {
  const rounded = Number(value.toFixed(decimals));
  return String(rounded);
}

export default function ProjectionSlider({
  label,
  value,
  min,
  max,
  entryMax,
  step,
  onChange,
  formatDisplay,
  unitLabel,
  unitControl,
  decimals = 1,
}: Props) {
  const id = useId();
  const inputId = `${id}-input`;
  const [draft, setDraft] = useState<string | null>(null);
  const committed = value != null && Number.isFinite(value);
  const hardMax = entryMax ?? max;
  const trackMax = Math.min(hardMax, Math.max(max, committed ? value : max));

  // Keep the readout in sync when ± controls or the track update the value.
  useEffect(() => {
    setDraft(null);
  }, [value]);

  const progress = !committed || trackMax === min ? 0 : ((value - min) / (trackMax - min)) * 100;
  const shown =
    draft ??
    (committed ? (formatDisplay?.(value) ?? formatInstrumentValue(value, decimals)) : '');

  const commitDraft = () => {
    if (draft == null) return;
    const trimmed = draft.trim();
    if (trimmed === '' || trimmed === '—' || trimmed === '-') {
      setDraft(null);
      return;
    }
    const parsed = Number.parseFloat(trimmed.replace(',', '.'));
    if (Number.isFinite(parsed)) {
      const snapped = Math.round(parsed / step) * step;
      onChange(clamp(Number(snapped.toFixed(4)), min, hardMax));
    }
    setDraft(null);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.currentTarget.blur();
    }
  };

  return (
    <div className="projection-slider">
      <div className="mb-2.5 flex items-center justify-between gap-3 max-[340px]:flex-wrap">
        <label
          htmlFor={id}
          className="pp-label min-w-0 shrink font-body text-[0.9375rem] leading-none font-medium text-white normal-case sm:text-base lg:text-obsidian"
        >
          {label}
        </label>
        <MeasureInputShell
          unit={unitControl ?? (unitLabel ? <MeasureStaticUnit label={unitLabel} /> : null)}
        >
          <MeasureNumberField
            id={inputId}
            ariaLabel={`${label} value`}
            value={shown}
            placeholder="—"
            empty={!committed && draft == null}
            onChange={setDraft}
            onBlur={commitDraft}
            onKeyDown={onKeyDown}
          />
        </MeasureInputShell>
      </div>

      <ProjectionRange
        id={id}
        min={min}
        max={trackMax}
        hardMax={hardMax}
        step={step}
        value={committed ? value : min}
        committed={committed}
        progress={progress}
        ariaLabel={label}
        valueText={
          committed
            ? (formatDisplay?.(value) ??
              `${formatInstrumentValue(value, decimals)}${unitLabel ? ` ${unitLabel}` : ''}`)
            : 'Not set'
        }
        onChange={onChange}
      />
    </div>
  );
}

type RangeProps = {
  id: string;
  min: number;
  max: number;
  /** Ceiling for ± nudges when higher than the visible track max. */
  hardMax?: number;
  step: number;
  /** Override ± button increment; defaults to `step`. */
  nudgeStep?: number;
  value: number;
  /** When false, no black fill — handle sits at the left of the grey track. */
  committed?: boolean;
  progress: number;
  ariaLabel: string;
  valueText: string;
  onChange: (value: number) => void;
};

const THUMB_SIZE = 16;
const TRACK_HEIGHT = 24;
const TRACK_RADIUS = 12;
const TRACK_PAD = 4;
const END_INSET = TRACK_PAD + THUMB_SIZE / 2; // 12
const HIT_AREA = 44;
const ICON_SIZE = 17;

function snapToStep(value: number, min: number, step: number) {
  if (step <= 0) return value;
  const snapped = Math.round((value - min) / step) * step + min;
  return Number(snapped.toFixed(6));
}

/**
 * Integrated pill track — handle + active fill share one progress formula when committed.
 * Uncommitted: full inactive track, white handle at the left, no Obsidian fill.
 * Minimal − / + nudge controls flank the track without adding vertical height.
 */
export function ProjectionRange({
  id,
  min,
  max,
  hardMax,
  step,
  nudgeStep,
  value,
  committed = true,
  progress: _progressPercent,
  ariaLabel,
  valueText,
  onChange,
}: RangeProps) {
  void _progressPercent;
  const buttonStep = nudgeStep ?? step;
  const nudgeMax = hardMax ?? max;
  const progress = !committed
    ? 0
    : max === min
      ? 0
      : Math.min(1, Math.max(0, (value - min) / (max - min)));

  const activeTrackWidth = !committed
    ? '0px'
    : `calc(${END_INSET * 2}px + (100% - ${END_INSET * 2}px) * ${progress})`;
  const handleLeft = `calc(${TRACK_PAD}px + (100% - ${END_INSET * 2}px) * ${progress})`;

  const atMin = committed && value <= min + 1e-9;
  const atMax = committed && value >= nudgeMax - 1e-9;
  const minusDisabled = !committed || atMin;
  const plusDisabled = committed && atMax;

  const nudge = (direction: -1 | 1) => {
    if (!committed) {
      if (direction > 0) onChange(min);
      return;
    }
    const next = snapToStep(value + direction * buttonStep, min, buttonStep);
    onChange(clamp(next, min, nudgeMax));
  };

  return (
    <div className="projection-range-row flex items-center">
      <button
        type="button"
        className="projection-range-nudge"
        aria-label={`Decrease ${ariaLabel}`}
        disabled={minusDisabled}
        onClick={() => nudge(-1)}
      >
        <svg width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 17 17" aria-hidden="true">
          <path
            d="M3.5 8.5h10"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="square"
          />
        </svg>
      </button>

      <div className="projection-range-wrap relative min-w-0 flex-1" style={{ height: HIT_AREA }}>
        <div
          className="pointer-events-none absolute top-1/2 right-0 left-0 -translate-y-1/2 overflow-hidden"
          style={{
            height: TRACK_HEIGHT,
            borderRadius: TRACK_RADIUS,
            backgroundColor: SLIDER_TRACK_INACTIVE,
          }}
        >
          <div
            className="h-full"
            style={{
              width: activeTrackWidth,
              borderRadius: TRACK_RADIUS,
              backgroundColor: SLIDER_TRACK_ACTIVE,
            }}
          />
        </div>

        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={committed ? value : min}
          aria-label={ariaLabel}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={committed ? value : undefined}
          aria-valuetext={valueText}
          onChange={(event) => onChange(Number(event.target.value))}
          className="projection-range absolute top-0 bottom-0 cursor-pointer appearance-none bg-transparent"
          style={{ left: END_INSET, right: END_INSET, width: 'auto' }}
        />

        <div
          aria-hidden="true"
          className="projection-range__handle pointer-events-none absolute top-1/2 -translate-y-1/2 rounded-full"
          style={{
            width: THUMB_SIZE,
            height: THUMB_SIZE,
            left: handleLeft,
            backgroundColor: 'var(--pp-handle, #ffffff)',
            boxShadow: 'var(--pp-handle-ring, none)',
          }}
        />
      </div>

      <button
        type="button"
        className="projection-range-nudge"
        aria-label={`Increase ${ariaLabel}`}
        disabled={plusDisabled}
        onClick={() => nudge(1)}
      >
        <svg width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 17 17" aria-hidden="true">
          <path
            d="M8.5 3.5v10M3.5 8.5h10"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="square"
          />
        </svg>
      </button>

      <style>{`
        .projection-range-nudge {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          width: ${HIT_AREA}px;
          height: ${HIT_AREA}px;
          margin: 0;
          padding: 0;
          border: 0;
          background: transparent;
          color: var(--pp-nudge, #08090b);
          cursor: pointer;
          -webkit-tap-highlight-color: transparent;
          transition: color 140ms ease, opacity 140ms ease, transform 120ms ease;
        }
        .projection-range-nudge:hover:not(:disabled) {
          color: var(--pp-nudge, #08090b);
          opacity: 0.72;
        }
        .projection-range-nudge:active:not(:disabled) {
          opacity: 1;
          transform: scale(0.92);
        }
        .projection-range-nudge:disabled {
          opacity: 0.22;
          cursor: default;
        }
        .projection-range-nudge:focus {
          outline: none;
        }
        .projection-range-nudge:focus-visible {
          outline: 2px solid var(--pp-nudge, #08090b);
          outline-offset: 2px;
        }
        .projection-range {
          -webkit-tap-highlight-color: transparent;
          accent-color: transparent;
        }
        .projection-range::-webkit-slider-runnable-track {
          height: ${HIT_AREA}px;
          background: transparent;
          border: none;
        }
        .projection-range::-moz-range-track {
          height: ${HIT_AREA}px;
          background: transparent;
          border: none;
        }
        .projection-range::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: ${THUMB_SIZE}px;
          height: ${THUMB_SIZE}px;
          border-radius: 999px;
          background: transparent;
          border: none;
          box-shadow: none;
          outline: none;
          margin-top: ${(HIT_AREA - THUMB_SIZE) / 2}px;
          cursor: grab;
        }
        .projection-range::-moz-range-thumb {
          width: ${THUMB_SIZE}px;
          height: ${THUMB_SIZE}px;
          border-radius: 999px;
          background: transparent;
          border: none;
          box-shadow: none;
          outline: none;
          cursor: grab;
        }
        .projection-range:active {
          cursor: grabbing;
        }
        .projection-range:active::-webkit-slider-thumb,
        .projection-range:active::-moz-range-thumb {
          cursor: grabbing;
        }
        .projection-range:focus {
          outline: none;
        }
        .projection-range:focus-visible ~ .projection-range__handle {
          outline: 2px solid #08090b;
          outline-offset: 3px;
        }
      `}</style>
    </div>
  );
}
