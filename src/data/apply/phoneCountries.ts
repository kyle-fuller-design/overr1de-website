export type PhoneCountry = {
  iso: string;
  name: string;
  dialCode: string;
  flag: string;
};

/** Curated dialling list for the apply form — GB first as the default. */
export const phoneCountries: readonly PhoneCountry[] = [
  { iso: 'GB', name: 'United Kingdom', dialCode: '44', flag: '🇬🇧' },
  { iso: 'IE', name: 'Ireland', dialCode: '353', flag: '🇮🇪' },
  { iso: 'US', name: 'United States', dialCode: '1', flag: '🇺🇸' },
  { iso: 'CA', name: 'Canada', dialCode: '1', flag: '🇨🇦' },
  { iso: 'AU', name: 'Australia', dialCode: '61', flag: '🇦🇺' },
  { iso: 'NZ', name: 'New Zealand', dialCode: '64', flag: '🇳🇿' },
  { iso: 'AE', name: 'United Arab Emirates', dialCode: '971', flag: '🇦🇪' },
  { iso: 'AT', name: 'Austria', dialCode: '43', flag: '🇦🇹' },
  { iso: 'BE', name: 'Belgium', dialCode: '32', flag: '🇧🇪' },
  { iso: 'CH', name: 'Switzerland', dialCode: '41', flag: '🇨🇭' },
  { iso: 'CY', name: 'Cyprus', dialCode: '357', flag: '🇨🇾' },
  { iso: 'CZ', name: 'Czechia', dialCode: '420', flag: '🇨🇿' },
  { iso: 'DE', name: 'Germany', dialCode: '49', flag: '🇩🇪' },
  { iso: 'DK', name: 'Denmark', dialCode: '45', flag: '🇩🇰' },
  { iso: 'ES', name: 'Spain', dialCode: '34', flag: '🇪🇸' },
  { iso: 'FI', name: 'Finland', dialCode: '358', flag: '🇫🇮' },
  { iso: 'FR', name: 'France', dialCode: '33', flag: '🇫🇷' },
  { iso: 'GR', name: 'Greece', dialCode: '30', flag: '🇬🇷' },
  { iso: 'HK', name: 'Hong Kong', dialCode: '852', flag: '🇭🇰' },
  { iso: 'IN', name: 'India', dialCode: '91', flag: '🇮🇳' },
  { iso: 'IT', name: 'Italy', dialCode: '39', flag: '🇮🇹' },
  { iso: 'JP', name: 'Japan', dialCode: '81', flag: '🇯🇵' },
  { iso: 'MT', name: 'Malta', dialCode: '356', flag: '🇲🇹' },
  { iso: 'NL', name: 'Netherlands', dialCode: '31', flag: '🇳🇱' },
  { iso: 'NO', name: 'Norway', dialCode: '47', flag: '🇳🇴' },
  { iso: 'PL', name: 'Poland', dialCode: '48', flag: '🇵🇱' },
  { iso: 'PT', name: 'Portugal', dialCode: '351', flag: '🇵🇹' },
  { iso: 'QA', name: 'Qatar', dialCode: '974', flag: '🇶🇦' },
  { iso: 'SA', name: 'Saudi Arabia', dialCode: '966', flag: '🇸🇦' },
  { iso: 'SE', name: 'Sweden', dialCode: '46', flag: '🇸🇪' },
  { iso: 'SG', name: 'Singapore', dialCode: '65', flag: '🇸🇬' },
  { iso: 'ZA', name: 'South Africa', dialCode: '27', flag: '🇿🇦' },
] as const;

export const DEFAULT_PHONE_COUNTRY_ISO = 'GB';

export function getPhoneCountry(iso: string): PhoneCountry {
  return phoneCountries.find((country) => country.iso === iso) ?? phoneCountries[0];
}
