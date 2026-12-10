/**
 * Planned Coaching Application custom fields for HighLevel.
 * Option labels are sourced from the live application form question bank.
 */

import {
  challengeOptions,
  competitionOptions,
  dateStatusOptions,
  experienceOptions,
  goalOptions,
  investmentOptions,
  motivationOptions,
  readinessOptions,
  referralOptions,
} from '../../src/data/apply/questions.ts';

export type GhlFieldDataType =
  | 'TEXT'
  | 'LARGE_TEXT'
  | 'NUMERICAL'
  | 'SINGLE_OPTIONS'
  | 'MULTIPLE_OPTIONS'
  | 'DATE';

export type PlannedCustomField = {
  /** Display name in HighLevel. */
  name: string;
  /** HighLevel dataType for POST /locations/:id/customFields. */
  dataType: GhlFieldDataType;
  /**
   * Stable key without the `contact.` prefix.
   * HighLevel stores as `contact.{fieldKey}` after sanitization.
   */
  fieldKey: string;
  /** ApplicationSubmissionPayload property path. */
  payloadPath: string;
  /** Exact form option labels when applicable. */
  options?: readonly string[];
  notes?: readonly string[];
};

const labels = <T extends string>(options: readonly { id: T; label: string }[]) =>
  options.map((option) => option.label);

/**
 * Contact custom fields for folder Coaching Application.
 * Excludes Phone Country, Application Mode, and Application Source per product decision.
 * Submitted Phone + Identity Review always reflect THIS application (not CRM primary phone).
 */
export const coachingApplicationFields: readonly PlannedCustomField[] = [
  {
    name: 'Submitted Phone',
    dataType: 'TEXT',
    fieldKey: 'overr1de_submitted_phone',
    payloadPath: 'personal.phone',
    notes: [
      'Always stores the E.164 phone from this application.',
      'Independent of CRM primary phone / identity-conflict omission.',
    ],
  },
  {
    name: 'Identity Review',
    dataType: 'SINGLE_OPTIONS',
    fieldKey: 'overr1de_identity_review',
    payloadPath: 'identity.reviewStatus',
    options: ['None', 'Identity Conflict', 'Identifier Deferred'] as const,
    notes: [
      'Written from identity resolution flags for this submission.',
      'Does not expose another contact’s identifiers.',
    ],
  },
  {
    name: 'Age',
    dataType: 'NUMERICAL',
    fieldKey: 'overr1de_age',
    payloadPath: 'personal.age',
  },
  {
    name: 'Location',
    dataType: 'TEXT',
    fieldKey: 'overr1de_location',
    payloadPath: 'personal.location',
    notes: ['Optional on the form; omit when blank.'],
  },
  {
    name: 'Goal',
    dataType: 'SINGLE_OPTIONS',
    fieldKey: 'overr1de_goal',
    payloadPath: 'coaching.goal',
    options: labels(goalOptions),
  },
  {
    name: 'Motivation',
    dataType: 'MULTIPLE_OPTIONS',
    fieldKey: 'overr1de_motivation',
    payloadPath: 'coaching.motivation',
    options: labels(motivationOptions),
  },
  {
    name: 'Experience',
    dataType: 'SINGLE_OPTIONS',
    fieldKey: 'overr1de_experience',
    payloadPath: 'coaching.experience',
    options: labels(experienceOptions),
  },
  {
    name: 'Challenges',
    dataType: 'MULTIPLE_OPTIONS',
    fieldKey: 'overr1de_challenges',
    payloadPath: 'coaching.challenges',
    options: labels(challengeOptions),
  },
  {
    name: 'Readiness',
    dataType: 'SINGLE_OPTIONS',
    fieldKey: 'overr1de_readiness',
    payloadPath: 'coaching.readiness',
    options: labels(readinessOptions),
  },
  {
    name: 'Investment',
    dataType: 'SINGLE_OPTIONS',
    fieldKey: 'overr1de_investment',
    payloadPath: 'coaching.investment',
    options: labels(investmentOptions),
  },
  {
    name: 'Event Date Status',
    dataType: 'SINGLE_OPTIONS',
    fieldKey: 'overr1de_event_date_status',
    payloadPath: 'conditionals.eventDate.status',
    options: labels(dateStatusOptions),
  },
  {
    name: 'Event Date',
    dataType: 'DATE',
    fieldKey: 'overr1de_event_date',
    payloadPath: 'conditionals.eventDate.date',
  },
  {
    name: 'Photoshoot Date Status',
    dataType: 'SINGLE_OPTIONS',
    fieldKey: 'overr1de_photoshoot_date_status',
    payloadPath: 'conditionals.photoshootDate.status',
    options: labels(dateStatusOptions),
  },
  {
    name: 'Photoshoot Date',
    dataType: 'DATE',
    fieldKey: 'overr1de_photoshoot_date',
    payloadPath: 'conditionals.photoshootDate.date',
  },
  {
    name: 'Competition Prep',
    dataType: 'SINGLE_OPTIONS',
    fieldKey: 'overr1de_competition_prep',
    payloadPath: 'conditionals.competitionPrep',
    options: labels(competitionOptions),
    notes: [
      'Payload stores boolean; map true/false to these exact labels when writing to HighLevel.',
    ],
  },
  {
    name: 'Competition Notes',
    dataType: 'LARGE_TEXT',
    fieldKey: 'overr1de_competition_notes',
    payloadPath: 'conditionals.competitionNotes',
  },
  {
    name: 'Referral Source',
    dataType: 'SINGLE_OPTIONS',
    fieldKey: 'overr1de_referral_source',
    payloadPath: 'referral.source',
    options: labels(referralOptions),
  },
  {
    name: 'Referral Friend Name',
    dataType: 'TEXT',
    fieldKey: 'overr1de_referral_friend_name',
    payloadPath: 'referral.friendName',
  },
  {
    name: 'Referral Other Detail',
    dataType: 'TEXT',
    fieldKey: 'overr1de_referral_other_detail',
    payloadPath: 'referral.otherDetail',
  },
  {
    name: 'Submitted At',
    dataType: 'TEXT',
    fieldKey: 'overr1de_submitted_at',
    payloadPath: 'submittedAt',
    notes: [
      'DATE_TIME is Labs-only per HighLevel docs and is not used by any existing field in this location.',
      'Store the full ISO-8601 timestamp as TEXT so submission time is not truncated to a date-only value.',
    ],
  },
] as const;

/**
 * Proposed marketing consent fields — NOT included in coachingApplicationFields
 * so `ghl:setup-fields` will not create them until explicitly approved.
 * See server/ghl/MARKETING_CONSENT.md and PROPOSED_MARKETING_CONSENT_FIELDS.
 */

export function expectedFieldKey(fieldKey: string): string {
  return fieldKey.startsWith('contact.') ? fieldKey : `contact.${fieldKey}`;
}
