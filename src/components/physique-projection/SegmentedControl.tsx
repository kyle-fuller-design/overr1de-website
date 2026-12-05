type Option<T extends string> = {
  value: T;
  label: string;
};

type Props<T extends string> = {
  options: readonly Option<T>[];
  /** `null` = no selection (thumb hidden). */
  value: T | null;
  onChange: (value: T) => void;
  ariaLabel: string;
  size?: 'md' | 'sm';
  tone?: 'light' | 'dark';
  /** Sentence-case labels vs default uppercase tracking. */
  labelCase?: 'upper' | 'sentence';
  className?: string;
};

export default function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  size = 'md',
  tone = 'light',
  labelCase = 'upper',
  className = '',
}: Props<T>) {
  const index = value == null ? -1 : options.findIndex((option) => option.value === value);
  const count = options.length;
  const hasSelection = index >= 0;

  const track = tone === 'light' ? 'bg-[#E8E7E4]' : 'bg-white/[0.08]';
  const thumb = tone === 'light' ? 'bg-obsidian' : 'bg-white';
  const activeLabel = tone === 'light' ? 'text-white' : 'text-obsidian';
  const idleLabel =
    tone === 'light'
      ? 'text-obsidian/50 hover:text-obsidian'
      : 'text-white/50 hover:text-white';

  return (
    <div
      className={`relative flex rounded-sm p-0.5 ${track} ${className}`}
      role="radiogroup"
      aria-label={ariaLabel}
    >
      {hasSelection ? (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0.5 rounded-[1px] ${thumb} transition-transform duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)]`}
          style={{
            width: `calc(${100 / count}% - 2px)`,
            left: 2,
            transform: `translateX(${index * 100}%)`,
          }}
        />
      ) : null}
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            className={`relative z-10 min-w-0 flex-1 font-body font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-obsidian ${
              labelCase === 'upper'
                ? 'tracking-[0.1em] uppercase'
                : 'tracking-[0.01em] normal-case'
            } ${
              size === 'sm'
                ? 'min-h-9 px-2.5 py-2 text-[0.6875rem] sm:text-[0.75rem]'
                : 'min-h-10 px-3 py-2.5 text-[0.75rem] sm:min-h-11 sm:text-[0.8125rem]'
            } ${selected ? `font-semibold ${activeLabel}` : idleLabel}`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
