import { getPhoneCountry } from '../../data/apply/phoneCountries';

/** Strip non-digits and a leading trunk `0` before composing E.164. */
export function normalizeNationalNumber(national: string): string {
  let digits = national.replace(/\D/g, '');
  if (digits.startsWith('0')) digits = digits.slice(1);
  return digits;
}

/** Compose a full international number for CRM / GoHighLevel payloads. */
export function formatInternationalPhone(phoneCountryIso: string, national: string): string {
  const country = getPhoneCountry(phoneCountryIso);
  const nationalDigits = normalizeNationalNumber(national);
  if (!nationalDigits) return '';
  return `+${country.dialCode}${nationalDigits}`;
}

export function isValidInternationalPhone(phoneCountryIso: string, national: string): boolean {
  const nationalDigits = normalizeNationalNumber(national);
  if (nationalDigits.length < 7 || nationalDigits.length > 15) return false;
  const e164Digits = formatInternationalPhone(phoneCountryIso, national).replace(/\D/g, '');
  return e164Digits.length >= 10 && e164Digits.length <= 15;
}
