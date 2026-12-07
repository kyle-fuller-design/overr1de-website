import type { FocusEvent, KeyboardEvent, ReactNode, Ref } from 'react';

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
/** Fits KG / LB / CM and compound ST / LB · FT / IN with chevron. */
export const MEASURE_UNIT_LABELED_CLASS = 'w-[4.75rem]';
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
  /** Drop default value-area padding/alignment so children can fill the space (FT/IN, ST/LB). */
  flush?: boolean;
  /** Associates the single-value cell label with its number input for full-cell tap targets. */
  valueInputId?: string;
  /** Amber calculator-limit outline when the committed draft is out of range. */
  invalid?: boolean;
  className?: string;
};

/** Unified numerical + unit container — fixed outer width for vertical alignment. */
export function MeasureInputShell({
  children,
  unit,
  unitDensity = 'labeled',
  flush = false,
  valueInputId,
  invalid = false,
  className = '',
}: ShellProps) {
  const unitClass =
    unitDensity === 'chevron' ? MEASURE_UNIT_CHEVRON_CLASS : MEASURE_UNIT_LABELED_CLASS;

  return (
    <div
      className={`measure-input-shell inline-flex h-11 ${MEASURE_CONTROL_CLASS} max-w-full shrink-0 items-stretch overflow-hidden rounded-[2px] ${
        invalid ? 'is-invalid' : ''
      } ${className}`}
      style={{ backgroundColor: MEASURE_FIELD_BG }}
    >
      <div className="flex min-w-0 flex-1 items-stretch">
        {flush ? (
          children
        ) : (
          <label
            htmlFor={valueInputId}
            className={`measure-editable-cell measure-value-cell flex min-w-0 flex-1 cursor-text items-center justify-end ${
              unitDensity === 'chevron' ? 'gap-1 px-2.5' : 'gap-0.5 px-3'
            }`}
          >
            {children}
          </label>
        )}
      </div>
      <div
        className="w-px shrink-0 self-stretch"
        style={{ backgroundColor: MEASURE_DIVIDER }}
        aria-hidden="true"
      />
      <div
        className={`measure-editable-cell measure-unit-cell flex ${unitClass} shrink-0 items-center justify-center`}
      >
        {unit}
      </div>
    </div>
  );
}

/** Equal split cell used by FT/IN and ST/LB compound inputs. */
export function MeasureSplitCell({
  htmlFor,
  children,
}: {
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="measure-editable-cell measure-split-cell flex min-w-0 flex-1 cursor-text items-center justify-center gap-1 px-1.5"
    >
      {children}
    </label>
  );
}

export function MeasureSplitDivider() {
  return (
    <div
      className="w-px shrink-0 self-stretch"
      style={{ backgroundColor: MEASURE_DIVIDER }}
      aria-hidden="true"
    />
  );
}

type NumberFieldProps = {
  id?: string;
  value: string | number;
  onChange: (raw: string) => void;
  onBlur?: (event: FocusEvent<HTMLInputElement>) => void;
  onFocus?: (event: FocusEvent<HTMLInputElement>) => void;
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
  /** Override default right alignment (e.g. centred FT/IN cells). */
  align?: 'left' | 'center' | 'right';
  inputRef?: Ref<HTMLInputElement>;
  autoComplete?: string;
  enterKeyHint?: 'done' | 'enter' | 'go' | 'next' | 'previous' | 'search' | 'send';
  ariaInvalid?: boolean;
  ariaDescribedBy?: string;
  className?: string;
};

/** Compact Archivo numerical field inside the unified shell. */
export function MeasureNumberField({
  id,
  value,
  onChange,
  onBlur,
  onFocus,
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
  align = 'right',
  inputRef,
  autoComplete = 'off',
  enterKeyHint,
  ariaInvalid = false,
  ariaDescribedBy,
  className = '',
}: NumberFieldProps) {
  const alignClass =
    align === 'center' ? 'text-center' : align === 'left' ? 'text-left' : 'text-right';

  return (
    <input
      ref={inputRef}
      id={id}
      type="text"
      inputMode={inputMode}
      aria-label={ariaLabel}
      aria-invalid={ariaInvalid || undefined}
      aria-describedby={ariaDescribedBy}
      value={value}
      placeholder={placeholder}
      min={min}
      max={max}
      step={step}
      autoComplete={autoComplete}
      enterKeyHint={enterKeyHint}
      onChange={(event) => onChange(event.target.value)}
      onBlur={onBlur}
      onFocus={onFocus}
      onKeyDown={onKeyDown}
      className={`measure-number-field ${widthClass} min-w-0 bg-transparent font-display leading-none font-bold tracking-[-0.03em] tabular-nums outline-none ${alignClass} ${
        compact ? 'text-[1.125rem]' : 'text-[1.375rem]'
      } ${empty ? 'is-empty' : ''} ${className}`}
    />
  );
}

/** Inline calculator-limit message beneath a measure row. */
export function MeasureFieldError({
  id,
  message,
}: {
  id: string;
  message: string;
}) {
  return (
    <p id={id} className="pp-field-error mt-1.5 max-w-prose font-body text-[0.75rem] leading-[1.45]" role="alert">
      {message}
    </p>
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
        /* Light / Ivory scheme (homepage desktop) */
        --pp-field-bg: #e7e5e1;
        --pp-field-divider: rgba(8, 9, 11, 0.12);
        --pp-field-ink: #08090b;
        --pp-field-ink-muted: rgba(8, 9, 11, 0.3);
        --pp-field-unit: rgba(8, 9, 11, 0.55);
        --pp-field-micro: rgba(8, 9, 11, 0.4);
        --pp-field-focus: #08090b;
        --pp-field-invalid: rgba(180, 110, 20, 0.85);
        --pp-field-error: #8a5a12;
        --pp-step-muted: rgba(8, 9, 11, 0.35);
        --pp-step-complete: #08090b;
        --pp-progress-label: rgba(8, 9, 11, 0.45);
        --pp-progress-track: #e8e7e4;
        --pp-progress-fill: #08090b;
        --pp-calc-bg: #08090b;
        --pp-calc-ink: #ffffff;
        --pp-calc-hover: #59fffc;
        --pp-calc-disabled-bg: #e8e7e4;
        --pp-calc-disabled-ink: rgba(8, 9, 11, 0.4);
        --pp-calc-hint: #08090b;
        --pp-calc-focus: #08090b;
      }

      /* Dark instrument tokens — mobile homepage + dedicated tool page */
      .physique-projection--standalone,
      .physique-projection--dark {
        --pp-field-bg: #25272a;
        --pp-field-divider: rgba(255, 255, 255, 0.14);
        --pp-field-ink: #ffffff;
        --pp-field-ink-muted: rgba(255, 255, 255, 0.48);
        --pp-field-unit: rgba(255, 255, 255, 0.72);
        --pp-field-micro: rgba(255, 255, 255, 0.55);
        --pp-field-focus: rgba(89, 255, 252, 0.45);
        --pp-field-invalid: rgba(245, 185, 66, 0.9);
        --pp-field-error: #f0c14d;
        --pp-step-muted: rgba(255, 255, 255, 0.35);
        --pp-step-complete: #59fffc;
        --pp-progress-label: rgba(255, 255, 255, 0.45);
        --pp-progress-track: #25272a;
        --pp-progress-fill: #59fffc;
        --pp-calc-bg: #59fffc;
        --pp-calc-ink: #08090b;
        --pp-calc-hover: #ffffff;
        --pp-calc-disabled-bg: #25272a;
        --pp-calc-disabled-ink: rgba(255, 255, 255, 0.4);
        --pp-calc-hint: #59fffc;
        --pp-calc-focus: #59fffc;
        --pp-track-inactive: #4a4c50;
        --pp-track-active: #f4f3f0;
        --pp-handle: #08090b;
        --pp-handle-ring: 0 0 0 2px rgba(255, 255, 255, 0.62);
        --pp-nudge: #ffffff;
      }

      .physique-projection--standalone .pp-label,
      .physique-projection--dark .pp-label {
        color: #ffffff;
      }

      .physique-projection--standalone .measure-input-shell,
      .physique-projection--dark .measure-input-shell {
        box-shadow: inset 0 0 0 1px #36383c;
      }

      .physique-projection--standalone .measure-input-shell:has(.measure-editable-cell:focus-within):not(
          .measure-sex-shell
        ):not(.is-invalid),
      .physique-projection--dark .measure-input-shell:has(.measure-editable-cell:focus-within):not(
          .measure-sex-shell
        ):not(.is-invalid) {
        box-shadow: inset 0 0 0 1px #36383c;
      }

      .physique-projection--standalone .measure-input-shell.is-invalid,
      .physique-projection--dark .measure-input-shell.is-invalid {
        box-shadow: inset 0 0 0 1px var(--pp-field-invalid);
      }

      .physique-projection--standalone .measure-sex-shell:focus-within:not(.is-invalid),
      .physique-projection--dark .measure-sex-shell:focus-within:not(.is-invalid) {
        box-shadow: inset 0 0 0 1px var(--pp-field-focus);
      }

      .physique-projection--standalone .pp-calc-btn.is-ready::before,
      .physique-projection--dark .pp-calc-btn.is-ready::before {
        transform: translateX(-101%);
        width: 100%;
        left: 0;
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
      .measure-number-field:focus,
      .measure-number-field:focus-visible {
        outline: none;
        box-shadow: none;
      }

      .measure-static-unit,
      .measure-unit-select,
      .measure-unit-chevron {
        color: var(--pp-field-unit);
      }

      .measure-micro-label {
        color: var(--pp-field-micro);
      }

      .measure-editable-cell {
        min-width: 0;
      }
      .measure-editable-cell:focus-within {
        box-shadow: inset 0 0 0 1px var(--pp-field-focus);
      }
      .measure-editable-cell .measure-number-field:focus,
      .measure-editable-cell .measure-number-field:focus-visible,
      .measure-editable-cell select:focus,
      .measure-editable-cell select:focus-visible {
        outline: none;
        box-shadow: none;
      }

      .measure-input-shell.is-invalid {
        box-shadow: inset 0 0 0 1px var(--pp-field-invalid);
      }
      .measure-input-shell.is-invalid .measure-editable-cell:focus-within {
        box-shadow: none;
      }
      .measure-sex-shell.is-invalid:focus-within {
        box-shadow: inset 0 0 0 1px var(--pp-field-invalid);
      }

      .pp-field-error {
        color: var(--pp-field-error);
      }

      .measure-sex-shell:focus-within {
        box-shadow: inset 0 0 0 1px var(--pp-field-focus);
      }
      .measure-sex-shell .measure-sex-select:focus,
      .measure-sex-shell .measure-sex-select:focus-visible {
        outline: none;
        box-shadow: none;
      }

      .measure-sex-select {
        color: var(--pp-field-ink);
        -webkit-appearance: none;
        appearance: none;
        /* Desktop Chromium/WebKit ignore text-align on closed <select>; text-align-last centres the shown value. */
        text-align: center;
        text-align-last: center;
      }
      .measure-sex-select.is-empty {
        color: var(--pp-field-ink-muted);
      }
      .measure-sex-select option {
        color: #08090b;
        background-color: #ffffff;
        text-align: center;
      }

      .pp-step-marker__num {
        color: var(--pp-step-muted);
      }
      .pp-step-marker__tick {
        color: var(--pp-step-complete);
      }

      .pp-measure-progress__label {
        color: var(--pp-progress-label);
      }
      .pp-measure-progress__track {
        background-color: var(--pp-progress-track);
      }
      .pp-measure-progress__fill {
        background-color: var(--pp-progress-fill);
        transition: width 280ms cubic-bezier(0.22, 1, 0.36, 1);
      }

      .pp-calc-btn {
        position: relative;
        overflow: hidden;
        isolation: isolate;
      }
      .pp-calc-btn.is-disabled {
        background-color: var(--pp-calc-disabled-bg);
        color: var(--pp-calc-disabled-ink);
        cursor: default;
      }
      .pp-calc-btn.is-ready {
        background-color: var(--pp-calc-bg);
        color: var(--pp-calc-ink);
      }
      .pp-calc-btn.is-ready .pp-calc-btn__label {
        position: relative;
        z-index: 2;
      }
      .pp-calc-btn.is-ready::before {
        content: '';
        position: absolute;
        inset: 0;
        z-index: 1;
        pointer-events: none;
        background-color: var(--pp-calc-hover);
        transform: translateX(-101%) skewX(-12deg);
        transform-origin: center;
        width: 120%;
        left: -10%;
        transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1);
      }
      .pp-calc-btn.is-ready:hover::before,
      .pp-calc-btn.is-ready:focus-visible::before {
        transform: translateX(0);
      }
      .pp-calc-btn.is-ready:hover,
      .pp-calc-btn.is-ready:focus-visible {
        color: #08090b;
      }
      .pp-calc-hint {
        color: var(--pp-calc-hint);
      }

      /*
        Homepage mobile: Obsidian instrument.
        Homepage desktop (lg+): Ivory defaults above.
        Dedicated /shred-calculator: dark at every breakpoint via --standalone.
      */
      @media (max-width: 1023px) {
        .physique-projection:not(.physique-projection--standalone) {
          --pp-field-bg: #25272a;
          --pp-field-divider: rgba(255, 255, 255, 0.14);
          --pp-field-ink: #ffffff;
          --pp-field-ink-muted: rgba(255, 255, 255, 0.48);
          --pp-field-unit: rgba(255, 255, 255, 0.72);
          --pp-field-micro: rgba(255, 255, 255, 0.55);
          --pp-field-focus: rgba(89, 255, 252, 0.45);
          --pp-field-invalid: rgba(245, 185, 66, 0.9);
          --pp-field-error: #f0c14d;
          --pp-step-muted: rgba(255, 255, 255, 0.35);
          --pp-step-complete: #59fffc;
          --pp-progress-label: rgba(255, 255, 255, 0.45);
          --pp-progress-track: #25272a;
          --pp-progress-fill: #59fffc;
          --pp-calc-bg: #59fffc;
          --pp-calc-ink: #08090b;
          --pp-calc-hover: #ffffff;
          --pp-calc-disabled-bg: #25272a;
          --pp-calc-disabled-ink: rgba(255, 255, 255, 0.4);
          --pp-calc-hint: #59fffc;
          --pp-calc-focus: #59fffc;
          --pp-track-inactive: #4a4c50;
          --pp-track-active: #f4f3f0;
          --pp-handle: #08090b;
          --pp-handle-ring: 0 0 0 2px rgba(255, 255, 255, 0.62);
          --pp-nudge: #ffffff;
        }

        .physique-projection:not(.physique-projection--standalone) .measure-input-shell {
          box-shadow: inset 0 0 0 1px #36383c;
        }

        .physique-projection:not(.physique-projection--standalone)
          .measure-input-shell:has(.measure-editable-cell:focus-within):not(.measure-sex-shell):not(
            .is-invalid
          ) {
          box-shadow: inset 0 0 0 1px #36383c;
        }
        .physique-projection:not(.physique-projection--standalone) .measure-input-shell.is-invalid {
          box-shadow: inset 0 0 0 1px var(--pp-field-invalid);
        }
        .physique-projection:not(.physique-projection--standalone)
          .measure-sex-shell:focus-within:not(.is-invalid) {
          box-shadow: inset 0 0 0 1px var(--pp-field-focus);
        }

        .physique-projection .pp-measure-row {
          margin-bottom: 0;
        }

        .physique-projection:not(.physique-projection--standalone) .pp-calc-btn.is-ready::before {
          transform: translateX(-101%);
          width: 100%;
          left: 0;
        }
      }

      @media (min-width: 1024px) {
        .physique-projection .pp-measure-row {
          margin-bottom: 0;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .physique-projection .pp-measure-progress__fill {
          transition: none;
        }
        .physique-projection .pp-calc-btn.is-ready::before {
          transition: none;
        }
      }
    `}</style>
  );
}
