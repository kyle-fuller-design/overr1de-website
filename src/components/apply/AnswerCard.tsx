type Props = {
  label: string;
  selected: boolean;
  multi?: boolean;
  disabled?: boolean;
  onSelect: () => void;
};

export default function AnswerCard({
  label,
  selected,
  multi = false,
  disabled = false,
  onSelect,
}: Props) {
  return (
    <button
      type="button"
      role={multi ? 'checkbox' : 'radio'}
      aria-checked={selected}
      disabled={disabled}
      onClick={onSelect}
      className={`group flex w-full items-center gap-4 rounded-sm border bg-[#141618] px-4 py-3.5 text-left text-white transition-[border-color,background-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice disabled:opacity-40 motion-reduce:transition-none sm:gap-5 sm:px-5 sm:py-4 ${
        selected
          ? 'border-ice'
          : 'border-white/10 hover:border-white/25 hover:bg-[#17191c]'
      }`}
    >
      <span className="min-w-0 flex-1 font-body text-[0.9375rem] leading-snug font-medium sm:text-[1rem]">
        {label}
      </span>

      <span
        className={`inline-flex size-5 shrink-0 items-center justify-center border transition-[border-color,background-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
          multi ? 'rounded-[2px]' : 'rounded-full'
        } ${
          selected
            ? 'border-ice bg-ice'
            : 'border-white/20 bg-transparent group-hover:border-white/35'
        }`}
        aria-hidden="true"
      >
        <svg
          width="12"
          height="12"
          viewBox="0 0 12 12"
          fill="none"
          className={`text-[#08090B] transition-opacity duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
            selected ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <path
            d="M2.5 6.2L4.8 8.5L9.5 3.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
        </svg>
      </span>
    </button>
  );
}
