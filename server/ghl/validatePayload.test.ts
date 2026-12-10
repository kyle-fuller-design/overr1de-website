import { describe, expect, it } from 'vitest';
import { validateSubmissionPayload } from './validatePayload.ts';

const valid = {
  submittedAt: '2026-12-09T16:00:00.000Z',
  source: 'overr1de-website-apply',
  mode: 'live',
  personal: {
    firstName: 'Alex',
    lastName: 'Taylor',
    age: 29,
    email: 'Alex@Example.com',
    phone: '+447700900123',
    phoneCountry: 'gb',
  },
  coaching: {
    goal: 'lose_fat',
    motivation: ['look_feel_best'],
    experience: 'beginner',
    challenges: ['time'],
    readiness: 'asap',
    investment: 'ready_if_fit',
  },
  conditionals: {},
  referral: null,
  marketingConsent: {
    emailOptIn: false,
    decidedAt: '2026-12-09T16:00:00.000Z',
    email: 'Alex@Example.com',
    source: 'overr1de-website-apply',
    wordingVersion: 'v1',
  },
};

describe('validateSubmissionPayload', () => {
  it('accepts a valid payload and normalises email/country', () => {
    const result = validateSubmissionPayload(valid);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.payload.personal.email).toBe('alex@example.com');
    expect(result.payload.personal.phoneCountry).toBe('GB');
  });

  it('rejects invalid enums and under-age applicants', () => {
    expect(
      validateSubmissionPayload({
        ...valid,
        coaching: { ...valid.coaching, goal: 'not-a-goal' },
      }).ok,
    ).toBe(false);
    expect(
      validateSubmissionPayload({
        ...valid,
        personal: { ...valid.personal, age: 17 },
      }).ok,
    ).toBe(false);
  });

  it('requires event date when motivation includes event', () => {
    const result = validateSubmissionPayload({
      ...valid,
      coaching: { ...valid.coaching, motivation: ['event'] },
      conditionals: {},
    });
    expect(result.ok).toBe(false);
  });

  it('normalises marketing consent and rejects email mismatch / non-boolean opt-in', () => {
    const optedIn = validateSubmissionPayload({
      ...valid,
      marketingConsent: {
        ...valid.marketingConsent,
        emailOptIn: true,
        email: 'Alex@Example.com',
      },
    });
    expect(optedIn.ok).toBe(true);
    if (!optedIn.ok) return;
    expect(optedIn.payload.marketingConsent.emailOptIn).toBe(true);
    expect(optedIn.payload.marketingConsent.email).toBe('alex@example.com');

    expect(
      validateSubmissionPayload({
        ...valid,
        marketingConsent: {
          ...valid.marketingConsent,
          email: 'other@example.com',
        },
      }).ok,
    ).toBe(false);

    expect(
      validateSubmissionPayload({
        ...valid,
        marketingConsent: {
          ...valid.marketingConsent,
          emailOptIn: 'yes',
        },
      }).ok,
    ).toBe(false);

    expect(
      validateSubmissionPayload({
        ...valid,
        marketingConsent: undefined,
      }).ok,
    ).toBe(false);
  });

  it('rejects a missing or non-E.164 phone number', () => {
    expect(
      validateSubmissionPayload({
        ...valid,
        personal: { ...valid.personal, phone: '' },
      }).ok,
    ).toBe(false);
    expect(
      validateSubmissionPayload({
        ...valid,
        personal: { ...valid.personal, phone: '07700900123' },
      }).ok,
    ).toBe(false);
    expect(
      validateSubmissionPayload({
        ...valid,
        personal: { ...valid.personal, phone: '+44' },
      }).ok,
    ).toBe(false);
  });
});
