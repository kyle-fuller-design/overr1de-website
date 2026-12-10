/**
 * Verified HighLevel custom-field mapping for Coaching Application.
 * Committed for production — do not rely on gitignored `.ghl-discovery/` at runtime.
 *
 * Source of truth refreshed from live verification on 2026-12-10
 * (Submitted Phone + Identity Review created).
 */

export const VERIFIED_FOLDER = {
  id: 'IoQ3trrngXH7S6oB0f7s',
  name: 'Coaching Application',
} as const;

export type VerifiedFieldMapping = {
  payloadPath: string;
  name: string;
  fieldKey: string;
  dataType: string;
  fieldId: string;
};

export const VERIFIED_FIELD_MAPPING: readonly VerifiedFieldMapping[] = [
  {
    payloadPath: 'personal.phone',
    name: 'Submitted Phone',
    fieldKey: 'contact.overr1de_submitted_phone',
    dataType: 'TEXT',
    fieldId: 'XksP9BGAWyuqtySXf1tR',
  },
  {
    payloadPath: 'identity.reviewStatus',
    name: 'Identity Review',
    fieldKey: 'contact.overr1de_identity_review',
    dataType: 'SINGLE_OPTIONS',
    fieldId: 'fQ88Dj98nNRT6Xj7JW1s',
  },
  {
    payloadPath: 'personal.age',
    name: 'Age',
    fieldKey: 'contact.overr1de_age',
    dataType: 'NUMERICAL',
    fieldId: 'jpBu2VyOmCYPE8xgGy6Y',
  },
  {
    payloadPath: 'personal.location',
    name: 'Location',
    fieldKey: 'contact.overr1de_location',
    dataType: 'TEXT',
    fieldId: '1d5bFGuu7LqbNBtWX3uM',
  },
  {
    payloadPath: 'coaching.goal',
    name: 'Goal',
    fieldKey: 'contact.overr1de_goal',
    dataType: 'SINGLE_OPTIONS',
    fieldId: 'trFuQCQIIzHkZY8jEDmo',
  },
  {
    payloadPath: 'coaching.motivation',
    name: 'Motivation',
    fieldKey: 'contact.overr1de_motivation',
    dataType: 'MULTIPLE_OPTIONS',
    fieldId: 'Z8ODU6AkXsurfIWWqnVb',
  },
  {
    payloadPath: 'coaching.experience',
    name: 'Experience',
    fieldKey: 'contact.overr1de_experience',
    dataType: 'SINGLE_OPTIONS',
    fieldId: 'xnRxmKLpxkfOEh9DOTa4',
  },
  {
    payloadPath: 'coaching.challenges',
    name: 'Challenges',
    fieldKey: 'contact.overr1de_challenges',
    dataType: 'MULTIPLE_OPTIONS',
    fieldId: 'jmDmwTMTiaQEYcQIyAkZ',
  },
  {
    payloadPath: 'coaching.readiness',
    name: 'Readiness',
    fieldKey: 'contact.overr1de_readiness',
    dataType: 'SINGLE_OPTIONS',
    fieldId: 'QOTueUP7kVxs1vZ6mK0X',
  },
  {
    payloadPath: 'coaching.investment',
    name: 'Investment',
    fieldKey: 'contact.overr1de_investment',
    dataType: 'SINGLE_OPTIONS',
    fieldId: 'Wzsleu1Gz6mWMCXd1q1n',
  },
  {
    payloadPath: 'conditionals.eventDate.status',
    name: 'Event Date Status',
    fieldKey: 'contact.overr1de_event_date_status',
    dataType: 'SINGLE_OPTIONS',
    fieldId: '7Am3OiG825tV6S1sXz6u',
  },
  {
    payloadPath: 'conditionals.eventDate.date',
    name: 'Event Date',
    fieldKey: 'contact.overr1de_event_date',
    dataType: 'DATE',
    fieldId: 'iBvInfihgnnFUcoPiGUu',
  },
  {
    payloadPath: 'conditionals.photoshootDate.status',
    name: 'Photoshoot Date Status',
    fieldKey: 'contact.overr1de_photoshoot_date_status',
    dataType: 'SINGLE_OPTIONS',
    fieldId: '22o9kSbjYQ8MmVDdYiG6',
  },
  {
    payloadPath: 'conditionals.photoshootDate.date',
    name: 'Photoshoot Date',
    fieldKey: 'contact.overr1de_photoshoot_date',
    dataType: 'DATE',
    fieldId: 'IZ7zi0onWPMK1lFtFQnG',
  },
  {
    payloadPath: 'conditionals.competitionPrep',
    name: 'Competition Prep',
    fieldKey: 'contact.overr1de_competition_prep',
    dataType: 'SINGLE_OPTIONS',
    fieldId: 'kEX1AZaDT6dE3mtKEAVl',
  },
  {
    payloadPath: 'conditionals.competitionNotes',
    name: 'Competition Notes',
    fieldKey: 'contact.overr1de_competition_notes',
    dataType: 'LARGE_TEXT',
    fieldId: 'roZ1F6HV908XpVU0K4wM',
  },
  {
    payloadPath: 'referral.source',
    name: 'Referral Source',
    fieldKey: 'contact.overr1de_referral_source',
    dataType: 'SINGLE_OPTIONS',
    fieldId: 'qtQi3tMaFJteF4R4pWu4',
  },
  {
    payloadPath: 'referral.friendName',
    name: 'Referral Friend Name',
    fieldKey: 'contact.overr1de_referral_friend_name',
    dataType: 'TEXT',
    fieldId: 'mBMwirqBL2pvpJ3e4WfI',
  },
  {
    payloadPath: 'referral.otherDetail',
    name: 'Referral Other Detail',
    fieldKey: 'contact.overr1de_referral_other_detail',
    dataType: 'TEXT',
    fieldId: 'ukwC7V6cDKX3qQ3ffAAR',
  },
  {
    payloadPath: 'submittedAt',
    name: 'Submitted At',
    fieldKey: 'contact.overr1de_submitted_at',
    dataType: 'TEXT',
    fieldId: 'rSwuo5esb9SdJ7CzU5VT',
  },
] as const;

export function fieldIdByPayloadPath(payloadPath: string): string {
  const match = VERIFIED_FIELD_MAPPING.find((field) => field.payloadPath === payloadPath);
  if (!match) {
    throw new Error(`Missing verified field mapping for ${payloadPath}`);
  }
  return match.fieldId;
}
