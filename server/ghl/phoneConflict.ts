/**
 * @deprecated Phone hard-fail pre-check was replaced by identity resolution.
 * See `identityResolve.ts`, `submitApplicationToGhl.ts`, and
 * `NOTIFICATION_ARCHITECTURE.md`.
 *
 * Conflicting identifiers now enter a manual-review path instead of rejecting
 * the applicant. Client-safe messaging must never include another contact’s PII.
 */

export const PHONE_CONFLICT_CLIENT_ERROR =
  'We couldn’t save your phone number because it’s already linked to another application. Please try a different number, or contact us if you need help.';
