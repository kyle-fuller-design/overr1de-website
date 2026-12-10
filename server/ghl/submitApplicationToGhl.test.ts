import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ApplicationSubmissionPayload } from '../../src/data/apply/types.ts';
import type { GhlSubmissionEnv } from './env.ts';
import { fieldIdByPayloadPath } from './verifiedFieldMapping.ts';
import { ONLINE_COACHING_STAGES, REVIEW_TAGS } from './pipelineStages.ts';

vi.mock('./client.ts', () => {
  const upsertContact = vi.fn();
  const updateContact = vi.fn();
  const getContact = vi.fn();
  const getDuplicateContact = vi.fn();
  const searchContacts = vi.fn();
  const addContactTags = vi.fn();
  const removeContactTags = vi.fn();
  const searchOpportunities = vi.fn();
  const createOpportunity = vi.fn();
  const updateOpportunity = vi.fn();
  class GhlClient {
    upsertContact = upsertContact;
    updateContact = updateContact;
    getContact = getContact;
    getDuplicateContact = getDuplicateContact;
    searchContacts = searchContacts;
    addContactTags = addContactTags;
    removeContactTags = removeContactTags;
    searchOpportunities = searchOpportunities;
    createOpportunity = createOpportunity;
    updateOpportunity = updateOpportunity;
  }
  class GhlApiError extends Error {
    status: number;
    path: string;
    constructor(status: number, path: string, message: string) {
      super(message);
      this.status = status;
      this.path = path;
    }
  }
  return {
    GhlClient,
    GhlApiError,
    __mocks: {
      upsertContact,
      updateContact,
      getContact,
      getDuplicateContact,
      searchContacts,
      addContactTags,
      removeContactTags,
      searchOpportunities,
      createOpportunity,
      updateOpportunity,
    },
  };
});

import { phonesMatch, submitApplicationToGhl } from './submitApplicationToGhl.ts';
import * as clientModule from './client.ts';
import {
  getApplicationSubmissionSnapshot,
  resetApplicationSubmissionState,
  setApplicationSubmissionStoreForTests,
  type ApplicationSubmissionSnapshot,
  type ApplicationSubmissionStore,
} from './applicationSubmissionStore.ts';
import {
  listMarketingConsentHistory,
  MARKETING_CONSENT_FIELD_IDS,
  resetConsentAuditState,
  setConsentAuditStoreForTests,
  type ConsentAuditStore,
  type MarketingConsentAuditEvent,
} from './marketingConsent.ts';

const mocks = (clientModule as unknown as {
  __mocks: {
    upsertContact: ReturnType<typeof vi.fn>;
    updateContact: ReturnType<typeof vi.fn>;
    getContact: ReturnType<typeof vi.fn>;
    getDuplicateContact: ReturnType<typeof vi.fn>;
    searchContacts: ReturnType<typeof vi.fn>;
    addContactTags: ReturnType<typeof vi.fn>;
    removeContactTags: ReturnType<typeof vi.fn>;
    searchOpportunities: ReturnType<typeof vi.fn>;
    createOpportunity: ReturnType<typeof vi.fn>;
    updateOpportunity: ReturnType<typeof vi.fn>;
  };
}).__mocks;

const env: GhlSubmissionEnv = {
  apiToken: 'test-token',
  locationId: 'loc_1',
  apiBaseUrl: 'https://example.test',
  apiVersion: 'v3',
  expectedPipelineName: 'Online Coaching',
  expectedStageName: 'New Application',
  expectedFolderName: 'Coaching Application',
  expectedMarketingConsentFolderName: 'Marketing Consent',
  pipelineId: 'pipe_1',
  pipelineStageNewApplicationId: ONLINE_COACHING_STAGES.newApplication,
  customFieldFolderCoachingApplicationId: 'folder_1',
  customFieldFolderMarketingConsentId: null,
  submissionMode: 'live',
  contactSource: 'ØVERR1DE Website Application',
};

const payload: ApplicationSubmissionPayload = {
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
};

const submittedAtFieldId = fieldIdByPayloadPath('submittedAt');
const submittedPhoneFieldId = fieldIdByPayloadPath('personal.phone');
const identityReviewFieldId = fieldIdByPayloadPath('identity.reviewStatus');

function noMatches() {
  mocks.getDuplicateContact.mockResolvedValue({ contact: null });
  mocks.searchContacts.mockResolvedValue({ contacts: [] });
}

function customFieldIds(arg: Record<string, unknown> | undefined): string[] {
  const fields = arg?.customFields as Array<{ id: string }> | undefined;
  return (fields ?? []).map((f) => f.id);
}

function customFieldValue(
  arg: Record<string, unknown> | undefined,
  fieldId: string,
): string | number | string[] | undefined {
  const fields = arg?.customFields as Array<{ id: string; fieldValue: string | number | string[] }> | undefined;
  return fields?.find((f) => f.id === fieldId)?.fieldValue;
}

function memorySnapshotStore() {
  const map = new Map<string, ApplicationSubmissionSnapshot>();
  const store: ApplicationSubmissionStore = {
    async put(snapshot) {
      map.set(`${snapshot.email}|${snapshot.submittedAt}`, snapshot);
    },
    async get(email, submittedAt) {
      return map.get(`${email}|${submittedAt}`) ?? null;
    },
  };
  setApplicationSubmissionStoreForTests(store);
  return map;
}

afterEach(() => {
  vi.clearAllMocks();
  resetConsentAuditState();
  resetApplicationSubmissionState();
});

function memoryConsentStore() {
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
  return events;
}

describe('submitApplicationToGhl', () => {
  it('blocks development-preview payloads from CRM writes', async () => {
    const result = await submitApplicationToGhl(env, {
      ...payload,
      mode: 'development-preview',
    });
    expect(result.ok).toBe(false);
    expect(mocks.upsertContact).not.toHaveBeenCalled();
  });

  it('creates contact + opportunity for a new applicant and writes Submitted At last', async () => {
    memorySnapshotStore();
    noMatches();
    mocks.upsertContact.mockResolvedValue({
      new: true,
      contact: { id: 'contact_1', email: 'alex@example.com', phone: '+447700900123' },
    });
    mocks.getContact.mockResolvedValue({
      contact: { id: 'contact_1', email: 'alex@example.com', phone: '+447700900123' },
    });
    mocks.searchOpportunities.mockResolvedValue({ opportunities: [] });
    mocks.createOpportunity.mockResolvedValue({
      opportunity: { id: 'opp_1' },
      new: true,
    });
    mocks.updateContact.mockResolvedValue({ contact: { id: 'contact_1' } });

    const readyOrder: string[] = [];
    const result = await submitApplicationToGhl(env, payload, {
      onCrmReady: async () => {
        readyOrder.push('crm-ready');
        expect(mocks.createOpportunity).toHaveBeenCalledOnce();
        expect(mocks.updateContact).not.toHaveBeenCalled();
      },
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.opportunityCreated).toBe(true);
    expect(result.contactCreated).toBe(true);
    expect(result.submittedAtWritten).toBe(true);
    expect(result.reviewFlags).toEqual([]);
    expect(readyOrder).toEqual(['crm-ready']);

    const upsertFields = customFieldIds(mocks.upsertContact.mock.calls[0]?.[0]);
    expect(upsertFields).not.toContain(submittedAtFieldId);
    expect(upsertFields).toContain(submittedPhoneFieldId);
    expect(customFieldValue(mocks.upsertContact.mock.calls[0]?.[0], submittedPhoneFieldId)).toBe(
      '+447700900123',
    );

    // Consent fields then full notification write — transactional notify still last.
    expect(mocks.updateContact).toHaveBeenCalledTimes(2);
    const consentWrite = mocks.updateContact.mock.calls[0]?.[1] as {
      customFields: Array<{ id: string; fieldValue: string }>;
    };
    expect(consentWrite.customFields).toEqual(
      expect.arrayContaining([
        {
          id: MARKETING_CONSENT_FIELD_IDS['marketingConsent.decidedAt'],
          fieldValue: payload.marketingConsent.decidedAt,
        },
        {
          id: MARKETING_CONSENT_FIELD_IDS['marketingConsent.wordingVersion'],
          fieldValue: 'v1',
        },
        {
          id: MARKETING_CONSENT_FIELD_IDS['marketingConsent.lastDecision'],
          fieldValue: 'Not Granted',
        },
      ]),
    );
    expect(
      consentWrite.customFields.find(
        (f) => f.id === MARKETING_CONSENT_FIELD_IDS['marketingConsent.effectiveStatus'],
      ),
    ).toBeUndefined();

    const finalWrite = mocks.updateContact.mock.calls.at(-1)?.[1] as Record<string, unknown>;
    expect(customFieldIds(finalWrite)).toContain(submittedAtFieldId);
    expect(customFieldIds(finalWrite)).toContain(submittedPhoneFieldId);
    expect(customFieldValue(finalWrite, submittedAtFieldId)).toBe(payload.submittedAt);
    expect(customFieldValue(finalWrite, identityReviewFieldId)).toBe('None');
    // Clean identity → clear sticky review tag (HL ignores if absent).
    expect(mocks.removeContactTags).toHaveBeenCalledWith('contact_1', [
      REVIEW_TAGS.identityReview,
    ]);
    expect(mocks.addContactTags).not.toHaveBeenCalled();

    const snapshot = await getApplicationSubmissionSnapshot(
      payload.personal.email,
      payload.submittedAt,
    );
    expect(snapshot?.phone).toBe('+447700900123');
    expect(snapshot?.payload.coaching.goal).toBe('lose_fat');
  });

  it('does not write Submitted At or consent audit when opportunity creation fails', async () => {
    memoryConsentStore();
    noMatches();
    mocks.upsertContact.mockResolvedValue({
      new: true,
      contact: { id: 'contact_1', email: 'alex@example.com', phone: '+447700900123' },
    });
    mocks.getContact.mockResolvedValue({
      contact: { id: 'contact_1', email: 'alex@example.com', phone: '+447700900123' },
    });
    mocks.searchOpportunities.mockResolvedValue({ opportunities: [] });
    const { GhlApiError } = clientModule as unknown as {
      GhlApiError: new (status: number, path: string, message: string) => Error;
    };
    mocks.createOpportunity.mockRejectedValue(
      new GhlApiError(500, '/opportunities', 'boom'),
    );

    const result = await submitApplicationToGhl(env, {
      ...payload,
      marketingConsent: { ...payload.marketingConsent, emailOptIn: true },
    });
    expect(result.ok).toBe(false);
    expect(mocks.updateContact).not.toHaveBeenCalled();
    expect(await listMarketingConsentHistory('alex@example.com')).toHaveLength(0);
  });

  it('accepts split-identity applications on the email contact without merging or attaching phone', async () => {
    memorySnapshotStore();
    mocks.getDuplicateContact.mockImplementation(async (params: { email?: string; phone?: string }) => {
      if (params.email) {
        return {
          contact: {
            id: 'contact_A',
            email: 'alex@example.com',
            phone: '+441111111111',
          },
        };
      }
      return {
        contact: {
          id: 'contact_B',
          email: 'other@example.com',
          phone: '+447700900123',
        },
      };
    });
    mocks.searchContacts.mockResolvedValue({ contacts: [] });
    mocks.updateContact.mockResolvedValue({ contact: { id: 'contact_A' } });
    mocks.getContact.mockResolvedValue({
      contact: {
        id: 'contact_A',
        email: 'alex@example.com',
        phone: '+441111111111',
      },
    });
    mocks.searchOpportunities.mockResolvedValue({ opportunities: [] });
    mocks.createOpportunity.mockResolvedValue({
      opportunity: { id: 'opp_1' },
      new: true,
    });
    mocks.addContactTags.mockResolvedValue({});

    const result = await submitApplicationToGhl(env, payload);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.reviewFlags).toContain('identity_conflict');
    expect(mocks.upsertContact).not.toHaveBeenCalled();

    const answerWrite = mocks.updateContact.mock.calls[0]?.[1] as Record<string, unknown>;
    expect(answerWrite.phone).toBeUndefined();
    expect(answerWrite.additionalPhones).toBeUndefined();
    expect(answerWrite.additionalEmails).toBeUndefined();
    expect(customFieldIds(answerWrite)).not.toContain(submittedAtFieldId);
    // Submitted Phone custom field always stores what the applicant typed.
    expect(customFieldValue(answerWrite, submittedPhoneFieldId)).toBe('+447700900123');
    expect(customFieldValue(answerWrite, identityReviewFieldId)).toBe('Identity Conflict');

    expect(mocks.addContactTags).toHaveBeenCalledWith('contact_A', [
      REVIEW_TAGS.identityReview,
    ]);
    expect(mocks.removeContactTags).not.toHaveBeenCalled();
    expect(JSON.stringify(mocks.updateContact.mock.calls)).not.toMatch(/other@example\.com|contact_B/);

    const finalWrite = mocks.updateContact.mock.calls.at(-1)?.[1] as Record<string, unknown>;
    expect(customFieldValue(finalWrite, submittedAtFieldId)).toBe(payload.submittedAt);
    expect(customFieldValue(finalWrite, submittedPhoneFieldId)).toBe('+447700900123');
    expect(customFieldValue(finalWrite, identityReviewFieldId)).toBe('Identity Conflict');
  });

  it('creates a submitted-email contact without phone on phone-only identity conflict', async () => {
    mocks.getDuplicateContact.mockImplementation(async (params: { email?: string; phone?: string }) => {
      if (params.phone) {
        return {
          contact: {
            id: 'contact_phone',
            email: 'other@example.com',
            phone: '+447700900123',
          },
        };
      }
      return { contact: null };
    });
    mocks.searchContacts.mockResolvedValue({ contacts: [] });
    mocks.upsertContact.mockResolvedValue({
      new: true,
      contact: { id: 'contact_new', email: 'alex@example.com' },
    });
    mocks.getContact.mockResolvedValue({
      contact: { id: 'contact_new', email: 'alex@example.com', phone: null },
    });
    mocks.searchOpportunities.mockResolvedValue({ opportunities: [] });
    mocks.createOpportunity.mockResolvedValue({
      opportunity: { id: 'opp_1' },
      new: true,
    });
    mocks.updateContact.mockResolvedValue({ contact: { id: 'contact_new' } });
    mocks.addContactTags.mockResolvedValue({});

    const result = await submitApplicationToGhl(env, payload);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.reviewFlags).toContain('identity_conflict');
    expect(mocks.upsertContact).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'alex@example.com',
      }),
    );
    const upsertArg = mocks.upsertContact.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(upsertArg.phone).toBeUndefined();
    expect(upsertArg.additionalEmails).toBeUndefined();
    expect(mocks.addContactTags).toHaveBeenCalledWith('contact_new', [
      REVIEW_TAGS.identityReview,
    ]);
  });

  it('flags deferred identifiers without attaching an alternate phone', async () => {
    mocks.getDuplicateContact.mockImplementation(async (params: { email?: string; phone?: string }) => {
      if (params.email) {
        return {
          contact: {
            id: 'contact_1',
            email: 'alex@example.com',
            phone: '+447700900000',
          },
        };
      }
      return { contact: null };
    });
    mocks.searchContacts.mockResolvedValue({ contacts: [] });
    mocks.updateContact.mockResolvedValue({ contact: { id: 'contact_1' } });
    mocks.getContact.mockResolvedValue({
      contact: {
        id: 'contact_1',
        email: 'alex@example.com',
        phone: '+447700900000',
      },
    });
    mocks.searchOpportunities.mockResolvedValue({ opportunities: [] });
    mocks.createOpportunity.mockResolvedValue({
      opportunity: { id: 'opp_1' },
      new: true,
    });
    mocks.addContactTags.mockResolvedValue({});

    const result = await submitApplicationToGhl(env, {
      ...payload,
      personal: { ...payload.personal, phone: '+447700900999' },
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.reviewFlags).toContain('identifier_deferred');
    const answerWrite = mocks.updateContact.mock.calls[0]?.[1] as Record<string, unknown>;
    expect(answerWrite.phone).toBeUndefined();
    expect(answerWrite.additionalPhones).toBeUndefined();
    expect(mocks.addContactTags).toHaveBeenCalledWith('contact_1', [
      REVIEW_TAGS.identityReview,
    ]);
    expect(mocks.removeContactTags).not.toHaveBeenCalled();
  });

  it('rejects when persisted primary email is not the submitted address', async () => {
    noMatches();
    mocks.upsertContact.mockResolvedValue({
      new: true,
      contact: { id: 'contact_1', email: 'wrong@example.com', phone: '+447700900123' },
    });
    mocks.getContact.mockResolvedValue({
      contact: { id: 'contact_1', email: 'wrong@example.com', phone: '+447700900123' },
    });

    const result = await submitApplicationToGhl(env, payload);
    expect(result.ok).toBe(false);
    expect(mocks.createOpportunity).not.toHaveBeenCalled();
    expect(mocks.updateContact).not.toHaveBeenCalled();
  });

  it('reuses an open opportunity and does not create a duplicate', async () => {
    memorySnapshotStore();
    noMatches();
    mocks.getDuplicateContact.mockResolvedValue({
      contact: {
        id: 'contact_1',
        email: 'alex@example.com',
        phone: '+447700900123',
      },
    });
    mocks.updateContact.mockResolvedValue({ contact: { id: 'contact_1' } });
    mocks.getContact.mockResolvedValue({
      contact: {
        id: 'contact_1',
        email: 'alex@example.com',
        phone: '+447700900123',
      },
    });
    mocks.searchOpportunities.mockResolvedValue({
      opportunities: [
        {
          id: 'opp_open',
          status: 'open',
          pipelineStageId: ONLINE_COACHING_STAGES.consultationBooked,
          name: 'Alex Taylor',
        },
      ],
    });

    const result = await submitApplicationToGhl(env, payload);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.opportunityCreated).toBe(false);
    expect(result.opportunityId).toBe('opp_open');
    expect(mocks.createOpportunity).not.toHaveBeenCalled();
    expect(mocks.updateOpportunity).not.toHaveBeenCalled();
    const finalWrite = mocks.updateContact.mock.calls.at(-1)?.[1] as Record<string, unknown>;
    expect(customFieldValue(finalWrite, submittedAtFieldId)).toBe(payload.submittedAt);
    expect(customFieldValue(finalWrite, submittedPhoneFieldId)).toBe('+447700900123');
  });

  it('populates empty primary phone on repeat application and keeps submitted phone in custom fields', async () => {
    memorySnapshotStore();
    mocks.getDuplicateContact.mockImplementation(async (params: { email?: string; phone?: string }) => {
      if (params.email) {
        return {
          contact: {
            id: 'contact_1',
            email: 'alex@example.com',
            phone: null,
          },
        };
      }
      // Phone unused elsewhere → safe primary write.
      return { contact: null };
    });
    mocks.searchContacts.mockResolvedValue({ contacts: [] });
    mocks.updateContact.mockResolvedValue({ contact: { id: 'contact_1' } });
    mocks.getContact.mockResolvedValue({
      contact: {
        id: 'contact_1',
        email: 'alex@example.com',
        phone: '+447700900123',
      },
    });
    mocks.searchOpportunities.mockResolvedValue({
      opportunities: [
        {
          id: 'opp_open',
          status: 'open',
          pipelineStageId: ONLINE_COACHING_STAGES.newApplication,
          name: 'Alex Taylor',
        },
      ],
    });
    mocks.removeContactTags.mockResolvedValue({});

    const result = await submitApplicationToGhl(env, payload);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.reviewFlags).toEqual([]);

    const answerWrite = mocks.updateContact.mock.calls[0]?.[1] as Record<string, unknown>;
    expect(answerWrite.phone).toBe('+447700900123');
    expect(customFieldValue(answerWrite, submittedPhoneFieldId)).toBe('+447700900123');
    expect(mocks.removeContactTags).toHaveBeenCalledWith('contact_1', [
      REVIEW_TAGS.identityReview,
    ]);
  });

  it('removes overr1de-identity-review after a clean resubmit without adding it', async () => {
    memorySnapshotStore();
    mocks.getDuplicateContact.mockResolvedValue({
      contact: {
        id: 'contact_1',
        email: 'alex@example.com',
        phone: '+447700900123',
      },
    });
    mocks.searchContacts.mockResolvedValue({ contacts: [] });
    mocks.updateContact.mockResolvedValue({ contact: { id: 'contact_1' } });
    mocks.getContact.mockResolvedValue({
      contact: {
        id: 'contact_1',
        email: 'alex@example.com',
        phone: '+447700900123',
        tags: [REVIEW_TAGS.identityReview, 'unrelated-ops-tag'],
      },
    });
    mocks.searchOpportunities.mockResolvedValue({
      opportunities: [
        {
          id: 'opp_open',
          status: 'open',
          pipelineStageId: ONLINE_COACHING_STAGES.newApplication,
          name: 'Alex Taylor',
        },
      ],
    });
    mocks.removeContactTags.mockResolvedValue({});

    const result = await submitApplicationToGhl(env, payload);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.reviewFlags).toEqual([]);
    expect(mocks.addContactTags).not.toHaveBeenCalled();
    expect(mocks.removeContactTags).toHaveBeenCalledWith('contact_1', [
      REVIEW_TAGS.identityReview,
    ]);
    expect(mocks.removeContactTags.mock.calls[0]?.[1]).not.toContain('unrelated-ops-tag');
  });

  it('retains distinct submission snapshots when applications arrive close together', async () => {
    memorySnapshotStore();
    noMatches();
    mocks.upsertContact.mockResolvedValue({
      new: true,
      contact: { id: 'contact_1', email: 'alex@example.com', phone: '+447700900123' },
    });
    mocks.getContact.mockResolvedValue({
      contact: { id: 'contact_1', email: 'alex@example.com', phone: '+447700900123' },
    });
    mocks.searchOpportunities.mockResolvedValue({ opportunities: [] });
    mocks.createOpportunity.mockResolvedValue({
      opportunity: { id: 'opp_1' },
      new: true,
    });
    mocks.updateContact.mockResolvedValue({ contact: { id: 'contact_1' } });

    const first = {
      ...payload,
      submittedAt: '2026-12-10T10:00:00.000Z',
      coaching: { ...payload.coaching, goal: 'lose_fat' as const },
    };
    const second = {
      ...payload,
      submittedAt: '2026-12-10T10:00:01.000Z',
      coaching: { ...payload.coaching, goal: 'build_muscle' as const },
    };

    expect((await submitApplicationToGhl(env, first)).ok).toBe(true);
    expect((await submitApplicationToGhl(env, second)).ok).toBe(true);

    const snapA = await getApplicationSubmissionSnapshot(first.personal.email, first.submittedAt);
    const snapB = await getApplicationSubmissionSnapshot(second.personal.email, second.submittedAt);
    expect(snapA?.payload.coaching.goal).toBe('lose_fat');
    expect(snapB?.payload.coaching.goal).toBe('build_muscle');
  });

  it('creates a new opportunity after Lost / Not Proceeding history', async () => {
    noMatches();
    mocks.upsertContact.mockResolvedValue({
      new: true,
      contact: { id: 'contact_1', email: 'alex@example.com', phone: '+447700900123' },
    });
    mocks.getContact.mockResolvedValue({
      contact: { id: 'contact_1', email: 'alex@example.com', phone: '+447700900123' },
    });
    mocks.searchOpportunities.mockResolvedValue({
      opportunities: [
        {
          id: 'opp_old',
          status: 'lost',
          pipelineStageId: ONLINE_COACHING_STAGES.notProceeding,
          name: 'Alex Taylor',
        },
      ],
    });
    mocks.createOpportunity.mockResolvedValue({
      opportunity: { id: 'opp_new' },
      new: true,
    });
    mocks.updateContact.mockResolvedValue({ contact: { id: 'contact_1' } });

    const result = await submitApplicationToGhl(env, payload);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.opportunityCreated).toBe(true);
    expect(mocks.createOpportunity).toHaveBeenCalledOnce();
  });

  it('flags won / signed-up clients for review when creating a fresh opportunity', async () => {
    noMatches();
    mocks.upsertContact.mockResolvedValue({
      new: false,
      contact: { id: 'contact_1', email: 'alex@example.com', phone: '+447700900123' },
    });
    mocks.getDuplicateContact.mockResolvedValue({
      contact: {
        id: 'contact_1',
        email: 'alex@example.com',
        phone: '+447700900123',
      },
    });
    mocks.updateContact.mockResolvedValue({ contact: { id: 'contact_1' } });
    mocks.getContact.mockResolvedValue({
      contact: {
        id: 'contact_1',
        email: 'alex@example.com',
        phone: '+447700900123',
      },
    });
    mocks.searchOpportunities.mockResolvedValue({
      opportunities: [
        {
          id: 'opp_won',
          status: 'won',
          pipelineStageId: ONLINE_COACHING_STAGES.signedUp,
          name: 'Alex Taylor',
        },
      ],
    });
    mocks.createOpportunity.mockResolvedValue({
      opportunity: { id: 'opp_new' },
      new: true,
    });
    mocks.addContactTags.mockResolvedValue({});

    const result = await submitApplicationToGhl(env, payload);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.reviewFlags).toContain('client_review');
    expect(result.opportunityCreated).toBe(true);
    expect(mocks.addContactTags).toHaveBeenCalledWith('contact_1', [
      REVIEW_TAGS.clientReview,
    ]);
  });

  it('dry-run returns success without calling HighLevel', async () => {
    const result = await submitApplicationToGhl(
      { ...env, submissionMode: 'dry-run' },
      payload,
    );
    expect(result.ok).toBe(true);
    expect(mocks.getDuplicateContact).not.toHaveBeenCalled();
    expect(mocks.upsertContact).not.toHaveBeenCalled();
    expect(mocks.updateContact).not.toHaveBeenCalled();
    expect(mocks.createOpportunity).not.toHaveBeenCalled();
  });

  it('records opted-in and non-opted-in consent against the submitted email after CRM success', async () => {
    memoryConsentStore();
    noMatches();
    mocks.upsertContact.mockResolvedValue({
      new: true,
      contact: { id: 'contact_1', email: 'alex@example.com', phone: '+447700900123' },
    });
    mocks.getContact.mockResolvedValue({
      contact: { id: 'contact_1', email: 'alex@example.com', phone: '+447700900123' },
    });
    mocks.searchOpportunities.mockResolvedValue({ opportunities: [] });
    mocks.createOpportunity.mockResolvedValue({
      opportunity: { id: 'opp_1' },
      new: true,
    });
    mocks.updateContact.mockResolvedValue({ contact: { id: 'contact_1' } });

    const declined = await submitApplicationToGhl(env, payload);
    expect(declined.ok).toBe(true);

    const optedIn = await submitApplicationToGhl(env, {
      ...payload,
      marketingConsent: { ...payload.marketingConsent, emailOptIn: true },
    });
    expect(optedIn.ok).toBe(true);

    const history = await listMarketingConsentHistory('alex@example.com');
    expect(history).toHaveLength(2);
    expect(history[0]?.emailOptIn).toBe(false);
    expect(history[1]?.emailOptIn).toBe(true);
    expect(history.every((e) => e.email === 'alex@example.com')).toBe(true);
    expect(history.every((e) => e.contactId === 'contact_1')).toBe(true);
  });

  it('records blocked consent when the contact is email-suppressed without clearing DND', async () => {
    memoryConsentStore();
    noMatches();
    mocks.upsertContact.mockResolvedValue({
      new: true,
      contact: { id: 'contact_1', email: 'alex@example.com', phone: '+447700900123' },
    });
    mocks.getContact.mockResolvedValue({
      contact: {
        id: 'contact_1',
        email: 'alex@example.com',
        phone: '+447700900123',
        dndSettings: { email: { status: 'permanent' } },
      },
    });
    mocks.searchOpportunities.mockResolvedValue({ opportunities: [] });
    mocks.createOpportunity.mockResolvedValue({
      opportunity: { id: 'opp_1' },
      new: true,
    });
    mocks.updateContact.mockResolvedValue({ contact: { id: 'contact_1' } });

    const result = await submitApplicationToGhl(env, {
      ...payload,
      marketingConsent: { ...payload.marketingConsent, emailOptIn: true },
    });
    expect(result.ok).toBe(true);
    const history = await listMarketingConsentHistory('alex@example.com');
    expect(history).toHaveLength(1);
    expect(history[0]?.suppressed).toBe(true);
    expect(history[0]?.effectiveStatus).toContain('Suppressed');
    // No dndSettings mutations — updateContact calls are answers/Submitted At only.
    for (const call of mocks.updateContact.mock.calls) {
      expect(call[1]).not.toHaveProperty('dndSettings');
      expect(call[1]).not.toHaveProperty('dnd');
    }
  });
});

describe('phonesMatch', () => {
  it('matches E.164 variants by digits only', () => {
    expect(phonesMatch('+447700900123', '+44 7700 900123')).toBe(true);
    expect(phonesMatch('+447700900123', null)).toBe(false);
  });
});
