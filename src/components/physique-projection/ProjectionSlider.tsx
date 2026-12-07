import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import {
  invalidNumberMessage,
  isOutOfRange,
  outOfRangeMessage,
} from './fieldValidation';
import {
  MeasureFieldError,
  MeasureInputShell,
  MeasureNumberField,
  MeasureStaticUnit,
} from './UnifiedMeasureInput';

type Props = {
  label: string;
  /** `null` = untouched — dash placeholder. */
  value: number | null;
  min: number;
  /** Soft ceiling used when deriving related bounds. */
  max: number;
  /**
   * Hard ceiling for typed entry.
   * Defaults to `max`. Use when the soft range starts lower but manual entry may raise it.
   */
  entryMax?: number;
  step: number;
  onChange: (value: number) => void;
  /** Reports calculator-limit validity after blur / bound changes. */
  onValidityChange?: (valid: boolean) => void;
  /** Override the default “between min and max” message. */
  getErrorMessage?: (parsed: number, min: number, max: number) => string;
  /** Unit fragment for the default range message (e.g. `kg`, `%`). */
  rangeUnit?: string;
  formatDisplay?: (value: number) => string;
  unitLabel?: string;
  unitControl?: ReactNode;
  decimals?: number;
  /** Step index (1-based) shown beside the label. */
  stepNumber?: number;
  /** Completion tick beside the label — must be false while invalid. */
  complete?: boolean;
};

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
  onValidityChange,
  getErrorMessage,
  rangeUnit = '',
  formatDisplay,
  unitLabel,
  unitControl,
  decimals = 1,
  stepNumber,
  complete = false,
}: Props) {
  const id = useId();
  const inputId = `${id}-input`;
  const errorId = `${id}-error`;
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const validityRef = useRef(true);
  const committed = value != null && Number.isFinite(value);
  const hardMax = entryMax ?? max;
  const invalid = error != null;

  const reportValidity = (valid: boolean) => {
    if (validityRef.current === valid) return;
    validityRef.current = valid;
    onValidityChange?.(valid);
  };

  const messageFor = (parsed: number) =>
    getErrorMessage?.(parsed, min, hardMax) ??
    outOfRangeMessage(label, min, hardMax, rangeUnit, decimals);

  // Sync draft from committed value when parent changes it externally.
  useEffect(() => {
    if (error) return;
    setDraft(null);
  }, [value, error]);

  // Re-check committed values when calculator bounds move (e.g. target vs current).
  useEffect(() => {
    if (draft != null) return;
    if (value == null || !Number.isFinite(value)) {
      setError(null);
      reportValidity(true);
      return;
    }
    if (isOutOfRange(value, min, hardMax)) {
      setError(messageFor(value));
      reportValidity(false);
      return;
    }
    if (error) setError(null);
    reportValidity(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional bound/value watch
  }, [value, min, hardMax, draft]);

  const shown =
    draft ??
    (committed ? (formatDisplay?.(value) ?? formatInstrumentValue(value, decimals)) : '');

  const commitDraft = (rawOverride?: string) => {
    const raw = rawOverride ?? draft;
    if (raw == null) return;
    const trimmed = raw.trim();
    if (trimmed === '' || trimmed === '—' || trimmed === '-') {
      setDraft(null);
      setError(null);
      reportValidity(true);
      return;
    }
    const parsed = Number.parseFloat(trimmed.replace(',', '.'));
    if (!Number.isFinite(parsed)) {
      setDraft(raw);
      setError(invalidNumberMessage());
      reportValidity(false);
      return;
    }
    const snapped = Number((Math.round(parsed / step) * step).toFixed(4));
    if (isOutOfRange(snapped, min, hardMax)) {
      setDraft(raw);
      setError(messageFor(snapped));
      reportValidity(false);
      return;
    }
    setError(null);
    reportValidity(true);
    onChange(snapped);
    setDraft(null);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.currentTarget.blur();
    }
  };

  return (
    <div className="projection-slider">
      <div className="pp-measure-row flex items-center justify-between gap-3 max-[340px]:flex-wrap">
        <label
          htmlFor={inputId}
          className="pp-label flex min-w-0 shrink items-center gap-2 font-body text-[0.9375rem] leading-none font-medium text-white normal-case sm:text-base lg:text-obsidian"
        >
          {stepNumber != null ? (
            <MeasureStepMarker step={stepNumber} complete={complete && !invalid} />
          ) : null}
          <span className="min-w-0">{label}</span>
        </label>
        <MeasureInputShell
          valueInputId={inputId}
          invalid={invalid}
          unit={unitControl ?? (unitLabel ? <MeasureStaticUnit label={unitLabel} /> : null)}
        >
          <MeasureNumberField
            id={inputId}
            ariaLabel={`${label} value`}
            ariaInvalid={invalid}
            ariaDescribedBy={invalid ? errorId : undefined}
            value={shown}
            placeholder="—"
            empty={!committed && draft == null}
            inputMode={decimals === 0 ? 'numeric' : 'decimal'}
            onChange={setDraft}
            onBlur={(event) => commitDraft(event.currentTarget.value)}
            onKeyDown={onKeyDown}
          />
        </MeasureInputShell>
      </div>
      {error ? <MeasureFieldError id={errorId} message={error} /> : null}
    </div>
  );
}

/** Step index / completion tick beside measurement labels. */
export function MeasureStepMarker({
  step,
  complete,
}: {
  step: number;
  complete: boolean;
}) {
  return (
    <span
      className="pp-step-marker inline-flex w-[1.35rem] shrink-0 items-center justify-start font-body text-[0.6875rem] leading-none font-semibold tracking-[0.06em] tabular-nums"
      aria-hidden="true"
    >
      {complete ? (
        <svg
          width="12"
          height="12"
          viewBox="0 0 12 12"
          className="pp-step-marker__tick"
        >
          <path
            d="M2.25 6.1 4.85 8.6 9.75 3.4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
        </svg>
      ) : (
        <span className="pp-step-marker__num">{String(step).padStart(2, '0')}</span>
      )}
    </span>
  );
}
