import { useEffect, useId, useRef, useState } from 'react';
import {
  getPhoneCountry,
  phoneCountries,
  type PhoneCountry,
} from '../../data/apply/phoneCountries';

type Props = {
  countryIso: string;
  nationalNumber: string;
  invalid?: boolean;
  onCountryChange: (iso: string) => void;
  onNumberChange: (value: string) => void;
  onBlur?: () => void;
};

export default function PhoneField({
  countryIso,
  nationalNumber,
  invalid = false,
  onCountryChange,
  onNumberChange,
  onBlur,
}: Props) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const country = getPhoneCountry(countryIso);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const selectCountry = (next: PhoneCountry) => {
    onCountryChange(next.iso);
    setOpen(false);
  };

  return (
    <div ref={rootRef} className="relative">
      <div
        className={`flex h-[3.25rem] w-full items-stretch overflow-hidden rounded-sm border bg-[#141618] transition-[border-color] duration-150 focus-within:border-ice ${
          invalid ? 'border-[#f0c674]/60' : 'border-white/12'
        }`}
      >
        <button
          type="button"
          className="inline-flex shrink-0 items-center gap-2 border-r border-white/10 px-3 font-body text-[0.9375rem] text-white transition-colors hover:bg-white/[0.03] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ice sm:px-3.5"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listId}
          aria-label={`Country code ${country.name} +${country.dialCode}`}
          onClick={() => setOpen((value) => !value)}
        >
          <span aria-hidden="true" className="text-[1.05rem] leading-none">
            {country.flag}
          </span>
          <span className="tabular-nums text-white/85">+{country.dialCode}</span>
          <svg
            width="12"
            height="12"
            viewBox="0 0 12 12"
            fill="none"
            aria-hidden="true"
            className={`text-white/45 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
          >
            <path
              d="M3 4.5L6 7.5L9 4.5"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="square"
            />
          </svg>
        </button>

        <input
          id="apply-phone"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          placeholder="Phone number"
          value={nationalNumber}
          onChange={(e) => onNumberChange(e.target.value)}
          onBlur={onBlur}
          aria-invalid={invalid}
          className="min-w-0 flex-1 bg-transparent px-3.5 font-body text-[1rem] text-white placeholder:text-white/30 outline-none sm:px-4"
        />
      </div>

      {open ? (
        <ul
          id={listId}
          role="listbox"
          aria-label="Country dialling code"
          className="absolute left-0 z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-sm border border-white/12 bg-[#121417] py-1 sm:w-[22rem]"
        >
          {phoneCountries.map((option) => {
            const selected = option.iso === country.iso;
            return (
              <li key={option.iso} role="option" aria-selected={selected}>
                <button
                  type="button"
                  className={`flex w-full items-center gap-3 px-3.5 py-2.5 text-left font-body text-[0.875rem] transition-colors hover:bg-white/[0.04] ${
                    selected ? 'text-ice' : 'text-white/80'
                  }`}
                  onClick={() => selectCountry(option)}
                >
                  <span aria-hidden="true" className="text-[1.05rem] leading-none">
                    {option.flag}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{option.name}</span>
                  <span className="tabular-nums text-white/45">+{option.dialCode}</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
