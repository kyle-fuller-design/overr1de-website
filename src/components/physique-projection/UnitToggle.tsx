type Option<T extends string> = {
  value: T;
  label: string;
};

type Props<T extends string> = {
  options: readonly Option<T>[];
  value: T | null;
  onChange: (value: T) => void;
  ariaLabel: string;
  /** Sentence case (Male) vs uppercase unit chips (KG). */
  labelCase?: 'upper' | 'sentence';
};

/**
 * Minimal unit / option chips on Ivory — only the active option is Obsidian-filled.
 */
export default function UnitToggle<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  labelCase = 'upper',
}: Props<T>) {
  return (
    <div className="inline-flex items-center gap-0.5" role="radiogroup" aria-label={ariaLabel}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            className={`whitespace-nowrap px-2 py-1.5 font-body text-[0.625rem] font-semibold leading-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-obsidian sm:px-2.5 sm:text-[0.6875rem] ${
              labelCase === 'upper' ? 'tracking-[0.1em] uppercase' : 'tracking-[0.02em] normal-case'
            } ${
              selected
                ? 'bg-obsidian text-white'
                : 'bg-transparent text-obsidian/45 hover:text-obsidian'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
