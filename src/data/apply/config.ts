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
  privacyPolicyHref: '/privacy/',
  resultsHref: '/results/',
  homeHref: '/',
  /**
   * When true, payloads use mode `development-preview` and the Netlify Function
   * refuses CRM writes. Set false only when go-live CRM intake is approved.
   */
  isDevelopmentPreview: false,
  /**
   * When false, confirmation copy states that applications are not being
   * processed — required while `GHL_SUBMISSION_MODE=dry-run` (or off) so public
   * visitors are not told their application was received for review.
   * Set true only when flipping the Function to live CRM intake.
   */
  intakeLive: false,
} as const;
