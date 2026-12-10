import { describe, expect, it } from 'vitest';
import { emptyAnswers } from '../../data/apply/types';
import { buildSubmissionPayload } from './submitApplication';

describe('buildSubmissionPayload', () => {
  it('excludes irrelevant conditionals and formats the international phone', () => {
    const answers = {
      ...emptyAnswers(),
      goal: 'lose_fat' as const,
      motivation: ['look_feel_best' as const],
      eventDate: { status: 'confirmed' as const, date: '2026-08-01' },
      experience: 'beginner' as const,
      challenges: ['time' as const],
      readiness: 'asap' as const,
      investment: 'ready_if_fit' as const,
      details: {
        firstName: 'Alex',
        lastName: 'Taylor',
        age: '29',
        location: '',
        email: 'alex@example.com',
        phoneCountry: 'GB',
        phone: '07700900123',
      },
      referral: 'instagram' as const,
    };

    const payload = buildSubmissionPayload(answers);
    expect(payload.conditionals.eventDate).toBeUndefined();
    expect(payload.referral?.source).toBe('instagram');
    expect(payload.mode).toBe('live');
    expect(payload.personal.email).toBe('alex@example.com');
    expect(payload.personal.phone).toBe('+447700900123');
    expect(payload.personal.phoneCountry).toBe('GB');
    expect(payload.personal.location).toBeUndefined();
    expect(payload.coaching).not.toHaveProperty('timeline');
    expect(payload.coaching).not.toHaveProperty('why');
    expect(payload.marketingConsent).toEqual({
      emailOptIn: false,
      decidedAt: payload.submittedAt,
      email: 'alex@example.com',
      source: 'overr1de-website-apply',
      wordingVersion: 'v1',
    });
  });

  it('records an explicit marketing opt-in against the submitted email only', () => {
    const answers = {
      ...emptyAnswers(),
      goal: 'lose_fat' as const,
      motivation: ['look_feel_best' as const],
      experience: 'beginner' as const,
      challenges: ['time' as const],
      readiness: 'asap' as const,
      investment: 'ready_if_fit' as const,
      details: {
        firstName: 'Alex',
        lastName: 'Taylor',
        age: '29',
        location: '',
        email: 'alex@example.com',
        phoneCountry: 'GB',
        phone: '07700900123',
      },
      marketingEmailOptIn: true,
    };

    const payload = buildSubmissionPayload(answers);
    expect(payload.marketingConsent.emailOptIn).toBe(true);
    expect(payload.marketingConsent.email).toBe('alex@example.com');
  });

  it('includes confirmed event date and optional location when provided', () => {
    const answers = {
      ...emptyAnswers(),
      goal: 'refine' as const,
      motivation: ['event' as const],
      eventDate: { status: 'confirmed' as const, date: '2026-09-12' },
      experience: 'intermediate' as const,
      challenges: ['consistency' as const],
      readiness: 'month' as const,
      investment: 'discuss' as const,
      details: {
        firstName: 'Sam',
        lastName: 'Lee',
        age: '34',
        location: 'Ireland',
        email: 'sam@example.com',
        phoneCountry: 'IE',
        phone: '0871234567',
      },
      referral: null,
    };

    const payload = buildSubmissionPayload(answers);
    expect(payload.conditionals.eventDate).toEqual({
      status: 'confirmed',
      date: '2026-09-12',
    });
    expect(payload.referral).toBeNull();
    expect(payload.personal.location).toBe('Ireland');
    expect(payload.personal.phone).toBe('+353871234567');
  });
});
