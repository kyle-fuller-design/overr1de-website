/**
 * Marketing email consent — audit history + HighLevel field writes.
 *
 * Verified field IDs live in verifiedMarketingConsentMapping.ts (committed).
 * Durable consent history also goes to Netlify Blobs (append-only).
 */

import {
  allowMemoryDurableStore,
  assertDurableStoreOrThrow,
  DurableStoreUnavailableError,
} from './durableStore.ts';
import { emailsMatch } from './phoneUtils.ts';

export { DurableStoreUnavailableError };

export const MARKETING_CONSENT_WORDING_VERSION = 'v1';

export const MARKETING_CONSENT_WORDING =
  "I'd like to receive coaching tips, updates and exclusive offers from ØVERR1DE by email.";

/** Human-readable labels proposed for HighLevel SINGLE_OPTIONS. */
export const MARKETING_STATUS_LABELS = {
  optedIn: 'Opted In',
  notOptedIn: 'Not Opted In',
  blockedSuppressed: 'Opt-In Blocked (Suppressed)',
} as const;

export type MarketingConsentDecision = {
  emailOptIn: boolean;
  decidedAt: string;
  email: string;
  source: string;
  wordingVersion: string;
};

export type MarketingConsentAuditEvent = {
  email: string;
  emailOptIn: boolean;
  decidedAt: string;
  source: string;
  wordingVersion: string;
  wording: string;
  contactId: string | null;
  /** Effective CRM status label after suppression checks. */
  effectiveStatus: string;
  suppressed: boolean;
  recordedAt: string;
};

export type ConsentApplyPlan =
  | {
      action: 'grant';
      statusLabel: typeof MARKETING_STATUS_LABELS.optedIn;
      writeCrmStatus: true;
    }
  | {
      action: 'blocked_suppressed';
      statusLabel: typeof MARKETING_STATUS_LABELS.blockedSuppressed;
      /** Record decision fields only — never clear DND / never force resubscribe. */
      writeCrmStatus: true;
    }
  | {
      action: 'not_granted';
      statusLabel: typeof MARKETING_STATUS_LABELS.notOptedIn;
      /**
       * Do not overwrite an existing Opted In status when the box is unchecked.
       * Unchecked ≠ withdrawal; it only means this submission grants no new consent.
       */
      writeCrmStatus: false;
    }
  | {
      action: 'skip_email_mismatch';
      statusLabel: null;
      writeCrmStatus: false;
    };

export type ContactSuppressionSnapshot = {
  email?: string | null;
  dnd?: boolean | null;
  dndSettings?: {
    email?: { status?: string | null } | null;
  } | null;
};

/** Target HighLevel folder for these fields (separate from Coaching Application). */
export const MARKETING_CONSENT_FOLDER_NAME = 'Marketing Consent';

/**
 * Planned Marketing Consent custom fields.
 * Live IDs stay null until setup is approved and applied — CRM writes no-op until then.
 * Managed by `npm run ghl:setup-marketing-consent-fields` (never via Coaching Application setup).
 */
export const PROPOSED_MARKETING_CONSENT_FIELDS = [
  {
    name: 'Marketing Email Status',
    dataType: 'SINGLE_OPTIONS' as const,
    fieldKey: 'overr1de_marketing_email_status',
    payloadPath: 'marketingConsent.effectiveStatus',
    options: [
      MARKETING_STATUS_LABELS.optedIn,
      MARKETING_STATUS_LABELS.notOptedIn,
      MARKETING_STATUS_LABELS.blockedSuppressed,
    ],
    notes: [
      'Campaign eligibility requires Status = Opted In AND email DND inactive.',
    ],
    fieldId: null as string | null,
  },
  {
    name: 'Marketing Email Consent At',
    dataType: 'TEXT' as const,
    fieldKey: 'overr1de_marketing_email_consent_at',
    payloadPath: 'marketingConsent.decidedAt',
    notes: ['ISO-8601 TEXT timestamp of the consent decision.'],
    fieldId: null as string | null,
  },
  {
    name: 'Marketing Email Consent Email',
    dataType: 'TEXT' as const,
    fieldKey: 'overr1de_marketing_email_consent_email',
    payloadPath: 'marketingConsent.email',
    notes: ['Must match the contact primary email the consent was captured for.'],
    fieldId: null as string | null,
  },
  {
    name: 'Marketing Email Consent Source',
    dataType: 'TEXT' as const,
    fieldKey: 'overr1de_marketing_email_consent_source',
    payloadPath: 'marketingConsent.source',
    notes: ['e.g. overr1de-website-apply.'],
    fieldId: null as string | null,
  },
  {
    name: 'Marketing Email Wording Version',
    dataType: 'TEXT' as const,
    fieldKey: 'overr1de_marketing_email_wording_version',
    payloadPath: 'marketingConsent.wordingVersion',
    notes: ['Bump when checkbox copy changes (v1, v2, …).'],
    fieldId: null as string | null,
  },
  {
    name: 'Marketing Email Last Decision',
    dataType: 'SINGLE_OPTIONS' as const,
    fieldKey: 'overr1de_marketing_email_last_decision',
    payloadPath: 'marketingConsent.lastDecision',
    options: ['Granted', 'Not Granted', 'Blocked (Suppressed)'],
    notes: [
      'Snapshot of this submission’s decision; Status is only upgraded to Opted In on grant.',
    ],
    fieldId: null as string | null,
  },
] as const;

/** PlannedCustomField-compatible catalog for the marketing consent setup script. */
export const marketingConsentFields = PROPOSED_MARKETING_CONSENT_FIELDS.map((field) => ({
  name: field.name,
  dataType: field.dataType,
  fieldKey: field.fieldKey,
  payloadPath: field.payloadPath,
  options: 'options' in field && field.options ? [...field.options] : undefined,
  notes: 'notes' in field && field.notes ? [...field.notes] : undefined,
}));

export {
  MARKETING_CONSENT_FIELD_IDS,
  VERIFIED_MARKETING_CONSENT_FIELD_MAPPING,
  VERIFIED_MARKETING_CONSENT_FOLDER,
  marketingConsentFieldIdByPayloadPath,
} from './verifiedMarketingConsentMapping.ts';

import { MARKETING_CONSENT_FIELD_IDS } from './verifiedMarketingConsentMapping.ts';

export function isEmailMarketingSuppressed(
  contact: ContactSuppressionSnapshot,
): boolean {
  if (contact.dnd === true) return true;
  const status = contact.dndSettings?.email?.status?.toLowerCase();
  // HighLevel: "active" / "permanent" = email DND engaged (do not market).
  return status === 'active' || status === 'permanent';
}

/**
 * Campaign eligibility gate for marketing email.
 * Requires Opted In status for the *current* contact email, matching consent email,
 * and no email DND / global suppression.
 */
export function isEligibleForMarketingCampaign(input: {
  contactPrimaryEmail: string | null | undefined;
  marketingStatus: string | null | undefined;
  marketingConsentEmail: string | null | undefined;
  contact: ContactSuppressionSnapshot;
}): boolean {
  if (isEmailMarketingSuppressed(input.contact)) return false;
  if (!emailsMatch(input.contactPrimaryEmail, input.marketingConsentEmail)) return false;
  if (!emailsMatch(input.contactPrimaryEmail, input.contact.email)) return false;
  return input.marketingStatus === MARKETING_STATUS_LABELS.optedIn;
}

/**
 * Decide how this submission's consent applies to the contact.
 * Never transfers consent across email addresses.
 */
export function planMarketingConsentApply(input: {
  decision: MarketingConsentDecision;
  contactPrimaryEmail: string | null | undefined;
  contact: ContactSuppressionSnapshot;
}): ConsentApplyPlan {
  if (!emailsMatch(input.decision.email, input.contactPrimaryEmail)) {
    return { action: 'skip_email_mismatch', statusLabel: null, writeCrmStatus: false };
  }

  if (!input.decision.emailOptIn) {
    return {
      action: 'not_granted',
      statusLabel: MARKETING_STATUS_LABELS.notOptedIn,
      writeCrmStatus: false,
    };
  }

  if (isEmailMarketingSuppressed(input.contact)) {
    return {
      action: 'blocked_suppressed',
      statusLabel: MARKETING_STATUS_LABELS.blockedSuppressed,
      writeCrmStatus: true,
    };
  }

  return {
    action: 'grant',
    statusLabel: MARKETING_STATUS_LABELS.optedIn,
    writeCrmStatus: true,
  };
}

export function lastDecisionLabel(
  plan: ConsentApplyPlan,
): 'Granted' | 'Not Granted' | 'Blocked (Suppressed)' | null {
  if (plan.action === 'grant') return 'Granted';
  if (plan.action === 'blocked_suppressed') return 'Blocked (Suppressed)';
  if (plan.action === 'not_granted') return 'Not Granted';
  return null;
}

export type GhlMarketingFieldValue = { id: string; fieldValue: string };

/**
 * Builds CRM custom-field writes from verified field IDs.
 * Uses the consent decision’s own decidedAt + wordingVersion (never invents values).
 * Never sends dndSettings — we never clear unsubscribe / suppression via API.
 */
export function buildMarketingConsentCustomFields(input: {
  decision: MarketingConsentDecision;
  plan: ConsentApplyPlan;
  /** Test override — production always uses verified MARKETING_CONSENT_FIELD_IDS. */
  fieldIds?: Partial<typeof MARKETING_CONSENT_FIELD_IDS>;
}): GhlMarketingFieldValue[] {
  if (input.plan.action === 'skip_email_mismatch') return [];

  const fields: GhlMarketingFieldValue[] = [];
  const ids = input.fieldIds ?? MARKETING_CONSENT_FIELD_IDS;

  const push = (payloadPath: keyof typeof MARKETING_CONSENT_FIELD_IDS, value: string) => {
    const id = ids[payloadPath];
    if (id) fields.push({ id, fieldValue: value });
  };

  // Timestamp + wording version always mirror this submission’s decision payload.
  push('marketingConsent.decidedAt', input.decision.decidedAt);
  push('marketingConsent.email', input.decision.email.trim().toLowerCase());
  push('marketingConsent.source', input.decision.source);
  push('marketingConsent.wordingVersion', input.decision.wordingVersion);

  const decisionLabel = lastDecisionLabel(input.plan);
  if (decisionLabel) {
    push('marketingConsent.lastDecision', decisionLabel);
  }

  if (input.plan.writeCrmStatus && input.plan.statusLabel) {
    push('marketingConsent.effectiveStatus', input.plan.statusLabel);
  }

  return fields;
}

// —— Durable audit history (Netlify Blobs / memory) ——

export interface ConsentAuditStore {
  append(event: MarketingConsentAuditEvent): Promise<void>;
  listForEmail(email: string): Promise<MarketingConsentAuditEvent[]>;
}

class MemoryConsentAuditStore implements ConsentAuditStore {
  private readonly events: MarketingConsentAuditEvent[] = [];

  async append(event: MarketingConsentAuditEvent): Promise<void> {
    this.events.push(event);
  }

  async listForEmail(email: string): Promise<MarketingConsentAuditEvent[]> {
    const normalized = email.trim().toLowerCase();
    return this.events.filter((e) => e.email === normalized);
  }

  clear(): void {
    this.events.length = 0;
  }
}

const memoryAuditStore = new MemoryConsentAuditStore();
let activeAuditStore: ConsentAuditStore | null = null;
let blobsAuditPromise: Promise<ConsentAuditStore | null> | null = null;

const AUDIT_STORE_NAME = 'overr1de-marketing-consent';

function auditEmailSegment(email: string): string {
  // Blobs keys treat raw `+` as space — encode before path-safe filtering.
  return encodeURIComponent(email.trim().toLowerCase()).replace(/[^a-z0-9@._%+-]/gi, '_');
}

function auditKey(email: string, decidedAt: string, suffix: string): string {
  const safeEmail = auditEmailSegment(email);
  const safeAt = decidedAt.replace(/[^0-9T:+.-]/g, '_');
  return `${safeEmail}/${safeAt}/${suffix}`;
}

async function tryCreateBlobsAuditStore(): Promise<{
  store: ConsentAuditStore | null;
  error?: unknown;
}> {
  try {
    const { getStore } = await import('@netlify/blobs');
    const store = getStore({ name: AUDIT_STORE_NAME, consistency: 'strong' });
    return {
      store: {
        async append(event) {
          const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
          await store.setJSON(auditKey(event.email, event.decidedAt, suffix), event, {
            onlyIfNew: true,
          });
        },
        async listForEmail(email) {
          const prefix = `${auditEmailSegment(email)}/`;
          const listed = await store.list({ prefix });
          const events: MarketingConsentAuditEvent[] = [];
          for (const blob of listed.blobs) {
            const value = await store.get(blob.key, { type: 'json', consistency: 'strong' });
            if (value && typeof value === 'object') {
              events.push(value as MarketingConsentAuditEvent);
            }
          }
          return events.sort((a, b) => a.decidedAt.localeCompare(b.decidedAt));
        },
      },
    };
  } catch (error) {
    return { store: null, error };
  }
}

async function resolveAuditStore(): Promise<ConsentAuditStore> {
  if (activeAuditStore) return activeAuditStore;
  if (!blobsAuditPromise) {
    blobsAuditPromise = tryCreateBlobsAuditStore().then((result) => {
      assertDurableStoreOrThrow(
        `Marketing consent audit store (${AUDIT_STORE_NAME})`,
        result.store,
        result.error,
      );
      return result.store;
    });
  }
  const blobs = await blobsAuditPromise;
  if (blobs) return blobs;
  if (!allowMemoryDurableStore()) {
    throw new DurableStoreUnavailableError(
      `Marketing consent audit store (${AUDIT_STORE_NAME})`,
    );
  }
  return memoryAuditStore;
}

export function setConsentAuditStoreForTests(store: ConsentAuditStore | null): void {
  activeAuditStore = store;
  blobsAuditPromise = null;
}

export function resetConsentAuditState(): void {
  memoryAuditStore.clear();
  activeAuditStore = null;
  blobsAuditPromise = null;
}

export async function recordMarketingConsentAudit(input: {
  decision: MarketingConsentDecision;
  contactId: string | null;
  plan: ConsentApplyPlan;
}): Promise<MarketingConsentAuditEvent> {
  const event: MarketingConsentAuditEvent = {
    email: input.decision.email.trim().toLowerCase(),
    emailOptIn: input.decision.emailOptIn === true,
    decidedAt: input.decision.decidedAt,
    source: input.decision.source,
    wordingVersion: input.decision.wordingVersion,
    wording: MARKETING_CONSENT_WORDING,
    contactId: input.contactId,
    effectiveStatus: input.plan.statusLabel ?? 'Skipped (Email Mismatch)',
    suppressed: input.plan.action === 'blocked_suppressed',
    recordedAt: new Date().toISOString(),
  };
  const store = await resolveAuditStore();
  await store.append(event);
  return event;
}

export async function listMarketingConsentHistory(
  email: string,
): Promise<MarketingConsentAuditEvent[]> {
  const store = await resolveAuditStore();
  return store.listForEmail(email);
}
