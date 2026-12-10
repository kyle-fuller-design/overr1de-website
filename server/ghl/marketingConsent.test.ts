import { afterEach, describe, expect, it } from 'vitest';
import {
  buildMarketingConsentCustomFields,
  isEligibleForMarketingCampaign,
  listMarketingConsentHistory,
  MARKETING_CONSENT_FIELD_IDS,
  MARKETING_STATUS_LABELS,
  planMarketingConsentApply,
  recordMarketingConsentAudit,
  resetConsentAuditState,
  setConsentAuditStoreForTests,
  type ConsentAuditStore,
  type MarketingConsentAuditEvent,
} from './marketingConsent.ts';
import {
  VERIFIED_MARKETING_CONSENT_FIELD_MAPPING,
  VERIFIED_MARKETING_CONSENT_FOLDER,
} from './verifiedMarketingConsentMapping.ts';

const decision = {
  emailOptIn: true,
  decidedAt: '2026-12-09T16:00:00.000Z',
  email: 'alex@example.com',
  source: 'overr1de-website-apply',
  wordingVersion: 'v1',
};

afterEach(() => {
  resetConsentAuditState();
});

describe('verified marketing consent mapping', () => {
  it('ships six committed field IDs independent of discovery files', () => {
    expect(VERIFIED_MARKETING_CONSENT_FOLDER.id).toBe('CgifJKIne5IBigYtduok');
    expect(VERIFIED_MARKETING_CONSENT_FIELD_MAPPING).toHaveLength(6);
    expect(Object.keys(MARKETING_CONSENT_FIELD_IDS)).toHaveLength(6);
    expect(MARKETING_CONSENT_FIELD_IDS['marketingConsent.effectiveStatus']).toBe(
      'vBObemsSi19Hn1reStdv',
    );
  });
});

describe('planMarketingConsentApply', () => {
  it('grants opt-in only for the matching primary email when not suppressed', () => {
    const plan = planMarketingConsentApply({
      decision,
      contactPrimaryEmail: 'alex@example.com',
      contact: { email: 'alex@example.com', dnd: false },
    });
    expect(plan.action).toBe('grant');
    expect(plan.writeCrmStatus).toBe(true);
    expect(plan.statusLabel).toBe(MARKETING_STATUS_LABELS.optedIn);
  });

  it('does not treat unchecked as granting consent and does not force status overwrite', () => {
    const plan = planMarketingConsentApply({
      decision: { ...decision, emailOptIn: false },
      contactPrimaryEmail: 'alex@example.com',
      contact: { email: 'alex@example.com' },
    });
    expect(plan.action).toBe('not_granted');
    expect(plan.writeCrmStatus).toBe(false);
  });

  it('never transfers consent to a different email address', () => {
    const plan = planMarketingConsentApply({
      decision,
      contactPrimaryEmail: 'other@example.com',
      contact: { email: 'other@example.com' },
    });
    expect(plan.action).toBe('skip_email_mismatch');
    expect(plan.writeCrmStatus).toBe(false);
  });

  it('blocks opt-in when email DND / suppression is active without clearing it', () => {
    const plan = planMarketingConsentApply({
      decision,
      contactPrimaryEmail: 'alex@example.com',
      contact: {
        email: 'alex@example.com',
        dndSettings: { email: { status: 'active', code: 'OPTED_OUT' } },
      },
    });
    expect(plan.action).toBe('blocked_suppressed');
    expect(plan.statusLabel).toBe(MARKETING_STATUS_LABELS.blockedSuppressed);
  });
});

describe('buildMarketingConsentCustomFields', () => {
  it('writes nothing when field IDs are overridden empty', () => {
    const plan = planMarketingConsentApply({
      decision,
      contactPrimaryEmail: 'alex@example.com',
      contact: { email: 'alex@example.com' },
    });
    expect(
      buildMarketingConsentCustomFields({ decision, plan, fieldIds: {} }),
    ).toEqual([]);
  });

  it('writes opted-in status using the decision timestamp and wording version', () => {
    const plan = planMarketingConsentApply({
      decision,
      contactPrimaryEmail: 'alex@example.com',
      contact: { email: 'alex@example.com' },
    });
    const fields = buildMarketingConsentCustomFields({ decision, plan });
    expect(fields).toEqual(
      expect.arrayContaining([
        {
          id: MARKETING_CONSENT_FIELD_IDS['marketingConsent.effectiveStatus'],
          fieldValue: MARKETING_STATUS_LABELS.optedIn,
        },
        {
          id: MARKETING_CONSENT_FIELD_IDS['marketingConsent.decidedAt'],
          fieldValue: decision.decidedAt,
        },
        {
          id: MARKETING_CONSENT_FIELD_IDS['marketingConsent.wordingVersion'],
          fieldValue: 'v1',
        },
        {
          id: MARKETING_CONSENT_FIELD_IDS['marketingConsent.email'],
          fieldValue: 'alex@example.com',
        },
        {
          id: MARKETING_CONSENT_FIELD_IDS['marketingConsent.lastDecision'],
          fieldValue: 'Granted',
        },
      ]),
    );
  });

  it('does not write Marketing Email Status when consent was not granted', () => {
    const plan = planMarketingConsentApply({
      decision: { ...decision, emailOptIn: false },
      contactPrimaryEmail: 'alex@example.com',
      contact: { email: 'alex@example.com' },
    });
    const fields = buildMarketingConsentCustomFields({
      decision: { ...decision, emailOptIn: false },
      plan,
    });
    expect(
      fields.find(
        (f) => f.id === MARKETING_CONSENT_FIELD_IDS['marketingConsent.effectiveStatus'],
      ),
    ).toBeUndefined();
    expect(
      fields.find(
        (f) => f.id === MARKETING_CONSENT_FIELD_IDS['marketingConsent.lastDecision'],
      )?.fieldValue,
    ).toBe('Not Granted');
    expect(
      fields.find(
        (f) => f.id === MARKETING_CONSENT_FIELD_IDS['marketingConsent.decidedAt'],
      )?.fieldValue,
    ).toBe(decision.decidedAt);
  });
});

describe('isEligibleForMarketingCampaign', () => {
  it('requires Opted In, matching consent email, and no suppression', () => {
    expect(
      isEligibleForMarketingCampaign({
        contactPrimaryEmail: 'alex@example.com',
        marketingStatus: MARKETING_STATUS_LABELS.optedIn,
        marketingConsentEmail: 'alex@example.com',
        contact: { email: 'alex@example.com', dnd: false },
      }),
    ).toBe(true);

    expect(
      isEligibleForMarketingCampaign({
        contactPrimaryEmail: 'alex@example.com',
        marketingStatus: MARKETING_STATUS_LABELS.optedIn,
        marketingConsentEmail: 'other@example.com',
        contact: { email: 'alex@example.com' },
      }),
    ).toBe(false);

    expect(
      isEligibleForMarketingCampaign({
        contactPrimaryEmail: 'alex@example.com',
        marketingStatus: MARKETING_STATUS_LABELS.optedIn,
        marketingConsentEmail: 'alex@example.com',
        contact: {
          email: 'alex@example.com',
          dndSettings: { email: { status: 'permanent' } },
        },
      }),
    ).toBe(false);
  });
});

describe('recordMarketingConsentAudit', () => {
  it('appends an auditable history per email and keeps emails isolated', async () => {
    const events: MarketingConsentAuditEvent[] = [];
    const store: ConsentAuditStore = {
      async append(event) {
        events.push(event);
      },
      async listForEmail(email) {
        return events.filter((e) => e.email === email.trim().toLowerCase());
      },
    };
    setConsentAuditStoreForTests(store);

    const grant = planMarketingConsentApply({
      decision,
      contactPrimaryEmail: 'alex@example.com',
      contact: { email: 'alex@example.com' },
    });
    await recordMarketingConsentAudit({
      decision,
      contactId: 'c1',
      plan: grant,
    });
    await recordMarketingConsentAudit({
      decision: { ...decision, emailOptIn: false, decidedAt: '2026-12-10T12:00:00.000Z' },
      contactId: 'c1',
      plan: planMarketingConsentApply({
        decision: { ...decision, emailOptIn: false },
        contactPrimaryEmail: 'alex@example.com',
        contact: { email: 'alex@example.com' },
      }),
    });
    await recordMarketingConsentAudit({
      decision: { ...decision, email: 'other@example.com' },
      contactId: 'c2',
      plan: planMarketingConsentApply({
        decision: { ...decision, email: 'other@example.com' },
        contactPrimaryEmail: 'other@example.com',
        contact: { email: 'other@example.com' },
      }),
    });

    const alex = await listMarketingConsentHistory('alex@example.com');
    expect(alex).toHaveLength(2);
    expect(alex[0]?.emailOptIn).toBe(true);
    expect(alex[1]?.emailOptIn).toBe(false);
    expect(alex.every((e) => e.email === 'alex@example.com')).toBe(true);

    const other = await listMarketingConsentHistory('other@example.com');
    expect(other).toHaveLength(1);
    expect(other[0]?.contactId).toBe('c2');
  });
});
