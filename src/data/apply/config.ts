/**
 * Centrally configurable application copy and commercial details.
 * Update here before launch without touching UI components.
 */

export const applyConfig = {
  estimatedMinutesMin: 1,
  estimatedMinutesMax: 2,
  /** Displayed on the investment question — keep accurate before publishing. */
  pricing: {
    currencySymbol: '£',
    rangeLabel: '£100 to £500+ per month',
    supportingCopy:
      'Our coaching programmes range from £100 to £500+ per month, depending on the level of support you require.',
  },
  privacyPolicyHref: '/privacy',
  resultsHref: '/results',
  homeHref: '/',
  /** Dev-only submission — never present as a live CRM send. */
  isDevelopmentPreview: true,
} as const;
