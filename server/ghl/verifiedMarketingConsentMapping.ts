/**
 * Verified HighLevel Marketing Consent custom-field mapping.
 * Committed for production — do not rely on gitignored `.ghl-discovery/` at runtime.
 *
 * Live-verified 2026-12-09 against location qrXlCCc1FVoma9T7F02c.
 * Folder: Marketing Consent (separate from Coaching Application).
 */

export const VERIFIED_MARKETING_CONSENT_FOLDER = {
  id: 'CgifJKIne5IBigYtduok',
  name: 'Marketing Consent',
} as const;

export type VerifiedMarketingConsentField = {
  payloadPath:
    | 'marketingConsent.effectiveStatus'
    | 'marketingConsent.decidedAt'
    | 'marketingConsent.email'
    | 'marketingConsent.source'
    | 'marketingConsent.wordingVersion'
    | 'marketingConsent.lastDecision';
  name: string;
  fieldKey: string;
  dataType: 'TEXT' | 'SINGLE_OPTIONS';
  fieldId: string;
  options?: readonly string[];
};

export const VERIFIED_MARKETING_CONSENT_FIELD_MAPPING: readonly VerifiedMarketingConsentField[] =
  [
    {
      payloadPath: 'marketingConsent.effectiveStatus',
      name: 'Marketing Email Status',
      fieldKey: 'contact.overr1de_marketing_email_status',
      dataType: 'SINGLE_OPTIONS',
      fieldId: 'vBObemsSi19Hn1reStdv',
      options: ['Opted In', 'Not Opted In', 'Opt-In Blocked (Suppressed)'],
    },
    {
      payloadPath: 'marketingConsent.decidedAt',
      name: 'Marketing Email Consent At',
      fieldKey: 'contact.overr1de_marketing_email_consent_at',
      dataType: 'TEXT',
      fieldId: 'lRADep8nJQqpe7smdlYn',
    },
    {
      payloadPath: 'marketingConsent.email',
      name: 'Marketing Email Consent Email',
      fieldKey: 'contact.overr1de_marketing_email_consent_email',
      dataType: 'TEXT',
      fieldId: 'wZ6QdEDZj2TVh1iPoNHI',
    },
    {
      payloadPath: 'marketingConsent.source',
      name: 'Marketing Email Consent Source',
      fieldKey: 'contact.overr1de_marketing_email_consent_source',
      dataType: 'TEXT',
      fieldId: '16GZYvf3DR4P5UUqy0Gn',
    },
    {
      payloadPath: 'marketingConsent.wordingVersion',
      name: 'Marketing Email Wording Version',
      fieldKey: 'contact.overr1de_marketing_email_wording_version',
      dataType: 'TEXT',
      fieldId: 'QZGXvnxpGvNXN2LQBIzc',
    },
    {
      payloadPath: 'marketingConsent.lastDecision',
      name: 'Marketing Email Last Decision',
      fieldKey: 'contact.overr1de_marketing_email_last_decision',
      dataType: 'SINGLE_OPTIONS',
      fieldId: '94ZgW65GVoAN9El6BakE',
      options: ['Granted', 'Not Granted', 'Blocked (Suppressed)'],
    },
  ] as const;

/** Runtime ID lookup used by submission writes — sourced from verified mapping only. */
export const MARKETING_CONSENT_FIELD_IDS: Record<
  VerifiedMarketingConsentField['payloadPath'],
  string
> = Object.fromEntries(
  VERIFIED_MARKETING_CONSENT_FIELD_MAPPING.map((field) => [
    field.payloadPath,
    field.fieldId,
  ]),
) as Record<VerifiedMarketingConsentField['payloadPath'], string>;

export function marketingConsentFieldIdByPayloadPath(
  payloadPath: VerifiedMarketingConsentField['payloadPath'],
): string {
  const match = VERIFIED_MARKETING_CONSENT_FIELD_MAPPING.find(
    (field) => field.payloadPath === payloadPath,
  );
  if (!match) {
    throw new Error(`Missing verified marketing consent field mapping for ${payloadPath}`);
  }
  return match.fieldId;
}
