import type { KeyboardEvent, ReactNode } from 'react';

/** Defaults = Ivory-surface instrument. Mobile Obsidian overrides via CSS vars. */
export const MEASURE_FIELD_BG = 'var(--pp-field-bg, #E7E5E1)';
export const MEASURE_DIVIDER = 'var(--pp-field-divider, rgba(8, 9, 11, 0.12))';
export const SLIDER_TRACK_INACTIVE = 'var(--pp-track-inactive, #D6D4D0)';
export const SLIDER_TRACK_ACTIVE = 'var(--pp-track-active, #08090B)';

/**
 * Shared outer width — sized for the widest dual format (ST/LB) so every row aligns.
 * Internal value/unit columns flex within this shell.
 */
export const MEASURE_CONTROL_CLASS = 'w-[min(14rem,100%)]';
export const MEASURE_UNIT_LABELED_CLASS = 'w-[3.5rem]';
export const MEASURE_UNIT_CHEVRON_CLASS = 'w-[1.875rem]';

type Option<T extends string> = {
  value: T;
  label: string;
};

type UnitSelectProps<T extends string> = {
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  /** When false, hide the unit text (compound units already labelled) and show chevron only. */
  showLabel?: boolean;
};

/** Attached unit dropdown — shares the unified measure container. */
export function MeasureUnitSelect<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  showLabel = true,
}: UnitSelectProps<T>) {
  return (
    <label className="relative inline-flex h-full w-full items-center justify-center">
      <select
        aria-label={ariaLabel}
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        className={`h-full w-full cursor-pointer appearance-none bg-transparent py-0 outline-none ${
          showLabel
            ? 'measure-unit-select pr-4 pl-1.5 text-center font-body text-[0.75rem] leading-none font-medium tracking-[0.08em] uppercase'
            : 'pr-0 pl-0 text-[0] text-transparent'
        }`}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <svg
        aria-hidden="true"
        width="8"
        height="8"
        viewBox="0 0 8 8"
        className={`measure-unit-chevron pointer-events-none absolute top-1/2 -translate-y-1/2 ${
          showLabel ? 'right-1.5' : 'right-1/2 translate-x-1/2'
        }`}
      >
        <path d="M1.5 3 4 5.5 6.5 3" stroke="currentColor" strokeWidth="1.25" fill="none" />
      </svg>
    </label>
  );
}

type ShellProps = {
  children: ReactNode;
  /** Trailing unit control or static suffix — rendered after the divider. */
  unit: ReactNode;
  /** `chevron` = compact unit column when compound labels live in the value area. */
  unitDensity?: 'labeled' | 'chevron';
  className?: string;
};

/** Unified numerical + unit container — fixed outer width for vertical alignment. */
export function MeasureInputShell({
  children,
  unit,
  unitDensity = 'labeled',
  className = '',
}: ShellProps) {
  const unitClass =
    unitDensity === 'chevron' ? MEASURE_UNIT_CHEVRON_CLASS : MEASURE_UNIT_LABELED_CLASS;

  return (
    <div
      className={`measure-input-shell inline-flex h-11 ${MEASURE_CONTROL_CLASS} max-w-full shrink-0 items-stretch overflow-hidden rounded-[2px] ${className}`}
      style={{ backgroundColor: MEASURE_FIELD_BG }}
    >
      <div
        className={`flex min-w-0 flex-1 items-center justify-end ${
          unitDensity === 'chevron' ? 'gap-1 px-2.5' : 'gap-0.5 px-3'
        }`}
      >
        {children}
      </div>
      <div
        className="w-px shrink-0 self-stretch"
        style={{ backgroundColor: MEASURE_DIVIDER }}
        aria-hidden="true"
      />
      <div className={`flex ${unitClass} shrink-0 items-center justify-center`}>{unit}</div>
    </div>
  );
}

type NumberFieldProps = {
  id?: string;
  value: string | number;
  onChange: (raw: string) => void;
  onBlur?: () => void;
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
  ariaLabel: string;
  inputMode?: 'decimal' | 'numeric';
  widthClass?: string;
  min?: number;
  max?: number;
  step?: number | string;
  placeholder?: string;
  /** Muted dash styling for untouched measurements. */
  empty?: boolean;
  /** Slightly smaller display type for dual-value compounds (ST/LB, FT/IN). */
  compact?: boolean;
};

/** Compact Archivo numerical field inside the unified shell. */
export function MeasureNumberField({
  id,
  value,
  onChange,
  onBlur,
  onKeyDown,
  ariaLabel,
  inputMode = 'decimal',
  widthClass = 'w-full',
  min,
  max,
  step,
  placeholder,
  empty = false,
  compact = false,
}: NumberFieldProps) {
  return (
    <input
      id={id}
      type="text"
      inputMode={inputMode}
      aria-label={ariaLabel}
      value={value}
      placeholder={placeholder}
      min={min}
      max={max}
      step={step}
      onChange={(event) => onChange(event.target.value)}
      onBlur={onBlur}
      onKeyDown={onKeyDown}
      className={`measure-number-field ${widthClass} min-w-0 bg-transparent text-right font-display leading-none font-bold tracking-[-0.03em] tabular-nums outline-none ${
        compact ? 'text-[1.125rem]' : 'text-[1.375rem]'
      } ${empty ? 'is-empty' : ''}`}
    />
  );
}

export function MeasureStaticUnit({ label }: { label: string }) {
  return (
    <span className="measure-static-unit inline-flex h-full w-full items-center justify-center px-1.5 font-body text-[0.75rem] leading-none font-medium tracking-[0.08em] uppercase">
      {label}
    </span>
  );
}

export function MeasureMicroLabel({ children }: { children: ReactNode }) {
  return (
    <span className="measure-micro-label mr-0.5 shrink-0 font-body text-[0.5625rem] leading-none tracking-[0.04em] lowercase">
      {children}
    </span>
  );
}

/** Shared focus + spinner reset for measure number fields. */
export function MeasureInputStyles() {
  return (
    <style>{`
      .physique-projection {
        --pp-field-ink: #08090b;
        --pp-field-ink-muted: rgba(8, 9, 11, 0.3);
        --pp-field-unit: rgba(8, 9, 11, 0.55);
        --pp-field-micro: rgba(8, 9, 11, 0.4);
        --pp-field-focus: rgba(8, 9, 11, 0.28);
      }

      .measure-number-field {
        -moz-appearance: textfield;
        color: var(--pp-field-ink);
      }
      .measure-number-field.is-empty,
      .measure-number-field::placeholder {
        color: var(--pp-field-ink-muted);
      }
      .measure-number-field::-webkit-outer-spin-button,
      .measure-number-field::-webkit-inner-spin-button {
        -webkit-appearance: none;
        margin: 0;
      }
      .measure-number-field:focus-visible {
        outline: none;
        box-shadow: inset 0 0 0 1px var(--pp-field-focus);
      }

      .measure-static-unit,
      .measure-unit-select,
      .measure-unit-chevron {
        color: var(--pp-field-unit);
      }

      .measure-micro-label {
        color: var(--pp-field-micro);
      }

      /*
        Mobile Obsidian Shred Planner trial — seamless dark instrument.
        Desktop (lg+) keeps Ivory-surface defaults.
      */
      @media (max-width: 1023px) {
        .physique-projection {
          --pp-field-bg: #25272a;
          --pp-field-divider: rgba(255, 255, 255, 0.14);
          --pp-field-ink: #ffffff;
          --pp-field-ink-muted: rgba(255, 255, 255, 0.48);
          --pp-field-unit: rgba(255, 255, 255, 0.72);
          --pp-field-micro: rgba(255, 255, 255, 0.55);
          --pp-field-focus: rgba(89, 255, 252, 0.45);
          --pp-track-inactive: #4a4c50;
          --pp-track-active: #f4f3f0;
          --pp-handle: #08090b;
          --pp-handle-ring: 0 0 0 2px rgba(255, 255, 255, 0.62);
          --pp-nudge: #ffffff;
        }

        .physique-projection .measure-input-shell {
          box-shadow: inset 0 0 0 1px #36383c;
        }
      }
    `}</style>
  );
}
