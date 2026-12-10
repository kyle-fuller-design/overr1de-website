import { describe, expect, it } from 'vitest';
import type { ApplicationSubmissionPayload } from '../../src/data/apply/types.ts';
import {
  identityReviewLabel,
  mapPayloadToCustomFields,
} from './mapPayloadToCustomFields.ts';
import { fieldIdByPayloadPath } from './verifiedFieldMapping.ts';

function basePayload(
  overrides: Partial<ApplicationSubmissionPayload> = {},
): ApplicationSubmissionPayload {
  return {
    submittedAt: '2026-12-09T16:00:00.000Z',
    source: 'overr1de-website-apply',
    mode: 'live',
    personal: {
      firstName: 'Alex',
      lastName: 'Taylor',
      age: 29,
      email: 'alex@example.com',
      phone: '+447700900123',
      phoneCountry: 'GB',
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
      email: 'alex@example.com',
      source: 'overr1de-website-apply',
      wordingVersion: 'v1',
    },
    ...overrides,
  };
}

describe('mapPayloadToCustomFields', () => {
  it('maps enums to exact HighLevel labels and always returns 20 fields by default', () => {
    const fields = mapPayloadToCustomFields(basePayload());
    expect(fields).toHaveLength(20);
    expect(fields.find((f) => f.id === fieldIdByPayloadPath('personal.phone'))?.fieldValue).toBe(
      '+447700900123',
    );
    expect(
      fields.find((f) => f.id === fieldIdByPayloadPath('identity.reviewStatus'))?.fieldValue,
    ).toBe('None');
    expect(fields.find((f) => f.id === fieldIdByPayloadPath('coaching.goal'))?.fieldValue).toBe(
      'Lose body fat',
    );
    expect(
      fields.find((f) => f.id === fieldIdByPayloadPath('coaching.motivation'))?.fieldValue,
    ).toEqual(['Look and feel my best']);
    expect(
      fields.find((f) => f.id === fieldIdByPayloadPath('conditionals.eventDate.status'))
        ?.fieldValue,
    ).toBe('');
  });

  it('always stores submitted phone and identity review independently of CRM phone', () => {
    const fields = mapPayloadToCustomFields(basePayload(), {
      reviewFlags: ['identity_conflict'],
    });
    expect(fields.find((f) => f.id === fieldIdByPayloadPath('personal.phone'))?.fieldValue).toBe(
      '+447700900123',
    );
    expect(
      fields.find((f) => f.id === fieldIdByPayloadPath('identity.reviewStatus'))?.fieldValue,
    ).toBe('Identity Conflict');
  });

  it('clears obsolete conditionals when motivations are removed', () => {
    const withEvent = mapPayloadToCustomFields(
      basePayload({
        coaching: {
          goal: 'lose_fat',
          motivation: ['event'],
          experience: 'beginner',
          challenges: ['time'],
          readiness: 'asap',
          investment: 'ready_if_fit',
        },
        conditionals: {
          eventDate: { status: 'confirmed', date: '2026-09-12' },
        },
      }),
    );
    expect(
      withEvent.find((f) => f.id === fieldIdByPayloadPath('conditionals.eventDate.date'))
        ?.fieldValue,
    ).toBe('2026-09-12');

    const cleared = mapPayloadToCustomFields(basePayload());
    expect(
      cleared.find((f) => f.id === fieldIdByPayloadPath('conditionals.eventDate.date'))
        ?.fieldValue,
    ).toBe('');
    expect(
      cleared.find((f) => f.id === fieldIdByPayloadPath('conditionals.competitionPrep'))
        ?.fieldValue,
    ).toBe('');
  });

  it('can omit Submitted At for the pre-notification contact write', () => {
    const fields = mapPayloadToCustomFields(basePayload(), { includeSubmittedAt: false });
    expect(fields).toHaveLength(19);
    expect(fields.find((f) => f.id === fieldIdByPayloadPath('submittedAt'))).toBeUndefined();
  });

  it('maps competition boolean to form labels', () => {
    const fields = mapPayloadToCustomFields(
      basePayload({
        coaching: {
          goal: 'build_muscle',
          motivation: ['bodybuilding'],
          experience: 'advanced',
          challenges: ['consistency'],
          readiness: 'month',
          investment: 'discuss',
        },
        conditionals: {
          competitionPrep: true,
          competitionNotes: 'Classic Physique May',
        },
      }),
    );
    expect(
      fields.find((f) => f.id === fieldIdByPayloadPath('conditionals.competitionPrep'))
        ?.fieldValue,
    ).toBe('Yes, I am preparing for a competition');
    expect(
      fields.find((f) => f.id === fieldIdByPayloadPath('conditionals.competitionNotes'))
        ?.fieldValue,
    ).toBe('Classic Physique May');
  });
});

describe('identityReviewLabel', () => {
  it('prioritises identity_conflict over identifier_deferred', () => {
    expect(identityReviewLabel(['identifier_deferred', 'identity_conflict'])).toBe(
      'Identity Conflict',
    );
    expect(identityReviewLabel(['identifier_deferred'])).toBe('Identifier Deferred');
    expect(identityReviewLabel([])).toBe('None');
  });
});
