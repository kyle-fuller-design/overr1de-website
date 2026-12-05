type Option<T extends string> = {
  value: T;
  label: string;
};

type Props<T extends string> = {
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  /** When false, only the chevron is visible (compound units already labelled). */
  showLabel?: boolean;
};

/**
 * Ultra-minimal unit dropdown — current unit label + chevron, no chrome.
 */
export default function UnitSelect<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  showLabel = true,
}: Props<T>) {
  return (
    <label className="relative inline-flex items-center">
      <select
        aria-label={ariaLabel}
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        className={`cursor-pointer appearance-none bg-transparent py-1 outline-none ${
          showLabel
            ? 'pr-4 pl-0.5 font-body text-[0.6875rem] leading-none tracking-[0.06em] text-obsidian/45 uppercase hover:text-obsidian focus-visible:text-obsidian'
            : 'w-4 pr-0 pl-0 text-transparent'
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
        className="pointer-events-none absolute top-1/2 right-0 -translate-y-1/2 text-obsidian/40"
      >
        <path d="M1.5 3 4 5.5 6.5 3" stroke="currentColor" strokeWidth="1.2" fill="none" />
      </svg>
    </label>
  );
}
