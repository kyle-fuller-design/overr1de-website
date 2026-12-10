/**
 * Marketing email consent copy and versioning.
 * Bump `version` whenever the visible checkbox wording changes.
 */

export const MARKETING_EMAIL_CONSENT = {
  version: 'v1',
  /** Exact applicant-facing wording shown next to the checkbox. */
  wording:
    "I'd like to receive coaching tips, updates and exclusive offers from ØVERR1DE by email.",
  source: 'overr1de-website-apply' as const,
} as const;

export type MarketingConsentWordingVersion =
  (typeof MARKETING_EMAIL_CONSENT)['version'];
