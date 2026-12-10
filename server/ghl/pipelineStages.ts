/**
 * Verified Online Coaching pipeline stages (read from live location 2026-12-09).
 * Used for opportunity reuse / create / review decisions — not for moving stages backwards.
 */

export const ONLINE_COACHING_STAGES = {
  newApplication: '4e95f219-ab25-4a04-a73c-12df4f388496',
  contacted: '74ada454-8bfc-4e74-8c48-e893a76acea0',
  consultationBooked: 'e833500b-1503-4e72-adcf-20ff0da86c15',
  consultationCompleted: 'c8e1269e-4b90-42c3-a85e-389e5dfbb97d',
  followUp: '84610a36-41a1-4a8f-b5aa-80328c5e5f61',
  signedUp: '9cdbcbb9-9731-406c-ba7c-53d2f3c20500',
  notProceeding: '3d8ef87f-4631-4d4b-9ec3-53ac121ce687',
} as const;

export const REVIEW_TAGS = {
  identityReview: 'overr1de-identity-review',
  clientReview: 'overr1de-client-review',
} as const;
