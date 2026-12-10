import { useMemo, useState } from 'react';
import type { PersonalDetails, ReferralId } from '../../data/apply/types';
import { applyConfig } from '../../data/apply/config';
import { MARKETING_EMAIL_CONSENT } from '../../data/apply/marketingConsent';
import { referralOptions } from '../../data/apply/questions';
import { validateDetails, type FieldErrors } from '../../lib/apply/validation';
import PhoneField from './PhoneField';

type Props = {
  values: PersonalDetails;
  onChange: (next: PersonalDetails) => void;
  referral: ReferralId | null;
  referralFriend: string;
  referralOther: string;
  onReferralChange: (patch: {
    referral?: ReferralId | null;
    referralFriend?: string;
    referralOther?: string;
  }) => void;
  /** Optional marketing email opt-in — unchecked by default; not required to submit. */
  marketingEmailOptIn: boolean;
  onMarketingEmailOptInChange: (value: boolean) => void;
  /** Spam honeypot — must stay empty. */
  companyWebsite: string;
  onCompanyWebsiteChange: (value: string) => void;
};

type TouchedField =
  | 'firstName'
  | 'lastName'
  | 'age'
  | 'location'
  | 'email'
  | 'phone'
  | 'referral';

const fieldClass =
  'h-[3.25rem] w-full rounded-sm border border-white/12 bg-[#141618] px-4 font-body text-[1rem] text-white placeholder:text-white/30 outline-none transition-[border-color] duration-150 focus:border-ice';

const labelClass =
  'mb-2 block font-body text-[0.75rem] font-medium tracking-[0.06em] text-white/55';

const selectClass = `${fieldClass} appearance-none bg-[length:1rem] bg-[right_1rem_center] bg-no-repeat pr-10`;

const selectChevron = {
  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 16 16' fill='none'%3E%3Cpath d='M4 6l4 4 4-4' stroke='%23ffffff88' stroke-width='1.5' stroke-linecap='square'/%3E%3C/svg%3E")`,
};

function RequiredMark() {
  return (
    <span className="ml-0.5 text-ice" aria-hidden="true">
      *
    </span>
  );
}

function OptionalMark() {
  return <span className="font-normal text-white/35"> (optional)</span>;
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="mt-1.5 font-body text-[0.75rem] text-[#f0c674]" role="alert">
      {message}
    </p>
  );
}

export default function DetailsFields({
  values,
  onChange,
  referral,
  referralFriend,
  referralOther,
  onReferralChange,
  marketingEmailOptIn,
  onMarketingEmailOptInChange,
  companyWebsite,
  onCompanyWebsiteChange,
}: Props) {
  const [touched, setTouched] = useState<Partial<Record<TouchedField, boolean>>>({});

  const errors = useMemo(() => validateDetails(values), [values]);

  const set = <K extends keyof PersonalDetails>(key: K, value: PersonalDetails[K]) => {
    onChange({ ...values, [key]: value });
  };

  const markTouched = (field: TouchedField) => {
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  };

  const showError = (field: TouchedField, key: keyof FieldErrors = field) =>
    touched[field] ? errors[key] : undefined;

  return (
    <div className="relative space-y-5">
      {/* Honeypot — hidden from assistive tech and sighted users */}
      <div
        className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0"
        aria-hidden="true"
      >
        <label htmlFor="apply-company-website">Company website</label>
        <input
          id="apply-company-website"
          name="companyWebsite"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={companyWebsite}
          onChange={(e) => onCompanyWebsiteChange(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="apply-first-name" className={labelClass}>
            First name
            <RequiredMark />
          </label>
          <input
            id="apply-first-name"
            name="firstName"
            type="text"
            autoComplete="given-name"
            value={values.firstName}
            onChange={(e) => set('firstName', e.target.value)}
            onBlur={() => markTouched('firstName')}
            className={fieldClass}
            aria-invalid={Boolean(showError('firstName'))}
            aria-required="true"
          />
          <FieldError message={showError('firstName')} />
        </div>
        <div>
          <label htmlFor="apply-last-name" className={labelClass}>
            Last name
            <RequiredMark />
          </label>
          <input
            id="apply-last-name"
            name="lastName"
            type="text"
            autoComplete="family-name"
            value={values.lastName}
            onChange={(e) => set('lastName', e.target.value)}
            onBlur={() => markTouched('lastName')}
            className={fieldClass}
            aria-invalid={Boolean(showError('lastName'))}
            aria-required="true"
          />
          <FieldError message={showError('lastName')} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="apply-age" className={labelClass}>
            Age
            <RequiredMark />
          </label>
          <input
            id="apply-age"
            name="age"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="bday-year"
            value={values.age}
            onChange={(e) => {
              const next = e.target.value.replace(/[^\d]/g, '').slice(0, 3);
              set('age', next);
            }}
            onBlur={() => markTouched('age')}
            className={`${fieldClass} [appearance:textfield]`}
            aria-invalid={Boolean(showError('age'))}
            aria-required="true"
          />
          <FieldError message={showError('age')} />
        </div>
        <div>
          <label htmlFor="apply-location" className={labelClass}>
            Country / location
            <OptionalMark />
          </label>
          <input
            id="apply-location"
            name="location"
            type="text"
            autoComplete="country-name"
            value={values.location}
            onChange={(e) => set('location', e.target.value)}
            onBlur={() => markTouched('location')}
            className={fieldClass}
          />
        </div>
      </div>

      <div>
        <label htmlFor="apply-email" className={labelClass}>
          Email address
          <RequiredMark />
        </label>
        <input
          id="apply-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          value={values.email}
          onChange={(e) => set('email', e.target.value)}
          onBlur={() => markTouched('email')}
          className={fieldClass}
          aria-invalid={Boolean(showError('email'))}
          aria-required="true"
        />
        <FieldError message={showError('email')} />
      </div>

      <div>
        <label htmlFor="apply-phone" className={labelClass}>
          Phone number
          <RequiredMark />
        </label>
        <PhoneField
          countryIso={values.phoneCountry}
          nationalNumber={values.phone}
          invalid={Boolean(showError('phone'))}
          onCountryChange={(iso) => set('phoneCountry', iso)}
          onNumberChange={(value) => set('phone', value)}
          onBlur={() => markTouched('phone')}
        />
        <FieldError message={showError('phone')} />
      </div>

      <div>
        <label htmlFor="apply-referral" className={labelClass}>
          How did you hear about us?
          <OptionalMark />
        </label>
        <select
          id="apply-referral"
          name="referral"
          value={referral ?? ''}
          onChange={(e) => {
            const value = e.target.value as ReferralId | '';
            onReferralChange({
              referral: value || null,
              referralFriend: value === 'friend' ? referralFriend : '',
              referralOther: value === 'other' ? referralOther : '',
            });
          }}
          onBlur={() => markTouched('referral')}
          className={selectClass}
          style={selectChevron}
        >
          <option value="">Select</option>
          {referralOptions.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {referral === 'friend' ? (
        <div>
          <label htmlFor="apply-referral-friend" className={labelClass}>
            Who referred you?
            <OptionalMark />
          </label>
          <input
            id="apply-referral-friend"
            type="text"
            value={referralFriend}
            onChange={(e) => onReferralChange({ referralFriend: e.target.value })}
            placeholder="Name of the person who referred you"
            className={fieldClass}
          />
        </div>
      ) : null}

      {referral === 'other' ? (
        <div>
          <label htmlFor="apply-referral-other" className={labelClass}>
            Where did you hear about us?
            <OptionalMark />
          </label>
          <input
            id="apply-referral-other"
            type="text"
            value={referralOther}
            onChange={(e) => onReferralChange({ referralOther: e.target.value })}
            placeholder="Tell us where you heard about us"
            className={fieldClass}
          />
        </div>
      ) : null}

      <p className="pt-1 font-body text-[0.75rem] leading-relaxed text-white/40">
        By continuing, you agree that ØVERR1DE may contact you about your application. See our{' '}
        <a
          href={applyConfig.privacyPolicyHref}
          className="text-white/70 underline decoration-white/25 underline-offset-2 transition-colors hover:text-ice hover:decoration-ice"
          target="_blank"
          rel="noreferrer"
        >
          Privacy Policy
        </a>
        .
      </p>

      <label
        htmlFor="apply-marketing-email-opt-in"
        className="flex cursor-pointer items-start gap-3 pt-1"
      >
        <input
          id="apply-marketing-email-opt-in"
          name="marketingEmailOptIn"
          type="checkbox"
          checked={marketingEmailOptIn}
          onChange={(e) => onMarketingEmailOptInChange(e.target.checked)}
          className="mt-0.5 size-4 shrink-0 cursor-pointer rounded-sm border border-white/25 bg-[#141618] accent-[#59FFFC] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice"
        />
        <span className="font-body text-[0.75rem] leading-relaxed text-white/55">
          {MARKETING_EMAIL_CONSENT.wording}
        </span>
      </label>
    </div>
  );
}
