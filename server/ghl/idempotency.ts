/**
 * Durable submission idempotency.
 *
 * Production / Netlify Dev: Netlify Blobs with strong consistency + atomic
 * `onlyIfNew` claims so concurrent serverless instances cannot double-run CRM
 * or bump Submitted At. Memory fallback is forbidden in those runtimes.
 *
 * Vitest (or GHL_ALLOW_MEMORY_STORE=YES outside Netlify): in-memory store.
 *
 * Genuine repeat applications use a new Idempotency-Key (client) and are not
 * collapsed. Accidental retries reuse the same key within the TTL window.
 */

import {
  allowMemoryDurableStore,
  assertDurableStoreOrThrow,
  DurableStoreUnavailableError,
} from './durableStore.ts';

export { DurableStoreUnavailableError };

export type IdempotencyRecord =
  | {
      status: 'processing';
      expiresAt: number;
    }
  | {
      status: 'completed';
      expiresAt: number;
      contactId: string;
      opportunityId: string | null;
      /** True after the final Submitted At write succeeded. */
      submittedAtWritten: boolean;
    };

export type BeginSubmissionResult =
  | { kind: 'proceed' }
  | { kind: 'duplicate'; contactId: string; opportunityId: string | null }
  | {
      kind: 'finalize_submitted_at';
      contactId: string;
      opportunityId: string | null;
    }
  | { kind: 'in_flight' };

export interface IdempotencyStore {
  get(key: string): Promise<IdempotencyRecord | null>;
  /** Atomic create-only. Returns true when this caller owns the key. */
  setIfNew(key: string, value: IdempotencyRecord): Promise<boolean>;
  set(key: string, value: IdempotencyRecord): Promise<void>;
  delete(key: string): Promise<void>;
}

const DEFAULT_TTL_MS = 15 * 60 * 1000;
const STORE_NAME = 'overr1de-application-idempotency';

/** In-memory fallback (single process only). */
class MemoryIdempotencyStore implements IdempotencyStore {
  private readonly map = new Map<string, IdempotencyRecord>();

  async get(key: string): Promise<IdempotencyRecord | null> {
    return this.map.get(key) ?? null;
  }

  async setIfNew(key: string, value: IdempotencyRecord): Promise<boolean> {
    if (this.map.has(key)) return false;
    this.map.set(key, value);
    return true;
  }

  async set(key: string, value: IdempotencyRecord): Promise<void> {
    this.map.set(key, value);
  }

  async delete(key: string): Promise<void> {
    this.map.delete(key);
  }

  clear(): void {
    this.map.clear();
  }
}

const memoryStore = new MemoryIdempotencyStore();
let activeStore: IdempotencyStore | null = null;
let blobsStorePromise: Promise<IdempotencyStore | null> | null = null;

export const IDEMPOTENCY_STORE_NAME = STORE_NAME;

function isExpired(record: IdempotencyRecord, now: number): boolean {
  return record.expiresAt <= now;
}

async function tryCreateBlobsStore(): Promise<{
  store: IdempotencyStore | null;
  error?: unknown;
}> {
  try {
    const { getStore } = await import('@netlify/blobs');
    const store = getStore({ name: STORE_NAME, consistency: 'strong' });
    return {
      store: {
        async get(key) {
          const value = await store.get(key, { type: 'json', consistency: 'strong' });
          if (!value || typeof value !== 'object') return null;
          return value as IdempotencyRecord;
        },
        async setIfNew(key, value) {
          const result = await store.setJSON(key, value, { onlyIfNew: true });
          return result.modified === true;
        },
        async set(key, value) {
          await store.setJSON(key, value);
        },
        async delete(key) {
          await store.delete(key);
        },
      },
    };
  } catch (error) {
    return { store: null, error };
  }
}

async function resolveStore(): Promise<IdempotencyStore> {
  if (activeStore) return activeStore;
  if (!blobsStorePromise) {
    blobsStorePromise = tryCreateBlobsStore().then((result) => {
      assertDurableStoreOrThrow(
        `Idempotency store (${STORE_NAME})`,
        result.store,
        result.error,
      );
      return result.store;
    });
  }
  const blobs = await blobsStorePromise;
  if (blobs) return blobs;
  if (!allowMemoryDurableStore()) {
    throw new DurableStoreUnavailableError(`Idempotency store (${STORE_NAME})`);
  }
  return memoryStore;
}

/** Test helper: force a store implementation (usually memory). */
export function setIdempotencyStoreForTests(store: IdempotencyStore | null): void {
  activeStore = store;
  blobsStorePromise = null;
}

export function resetIdempotencyState(): void {
  memoryStore.clear();
  activeStore = null;
  blobsStorePromise = null;
}

/**
 * Blobs keys are path/URL-like: raw `+` in emails is decoded as a space.
 * Encode the email segment so plus-addressing stays stable.
 */
export function blobSafeEmailKey(email: string): string {
  return encodeURIComponent(email.trim().toLowerCase());
}

export function buildIdempotencyKey(email: string, clientKey?: string | null): string {
  const normalizedEmail = blobSafeEmailKey(email);
  if (clientKey && clientKey.trim()) {
    return `${normalizedEmail}::${clientKey.trim().slice(0, 120)}`;
  }
  // Fallback window: same email within the same UTC minute collapses retries.
  const minute = new Date().toISOString().slice(0, 16);
  return `${normalizedEmail}::${minute}`;
}

/**
 * Claim the idempotency key before CRM work, or short-circuit retries.
 */
export async function beginSubmission(
  key: string,
  ttlMs = DEFAULT_TTL_MS,
  now = Date.now(),
): Promise<BeginSubmissionResult> {
  const store = await resolveStore();
  const existing = await store.get(key);

  if (existing && !isExpired(existing, now)) {
    if (existing.status === 'completed') {
      if (existing.submittedAtWritten) {
        return {
          kind: 'duplicate',
          contactId: existing.contactId,
          opportunityId: existing.opportunityId,
        };
      }
      return {
        kind: 'finalize_submitted_at',
        contactId: existing.contactId,
        opportunityId: existing.opportunityId,
      };
    }
    return { kind: 'in_flight' };
  }

  if (existing && isExpired(existing, now)) {
    await store.delete(key);
  }

  const claimed = await store.setIfNew(key, {
    status: 'processing',
    expiresAt: now + ttlMs,
  });

  if (claimed) return { kind: 'proceed' };

  // Lost the race — re-read under strong consistency.
  const raced = await store.get(key);
  if (raced && !isExpired(raced, now)) {
    if (raced.status === 'completed') {
      if (raced.submittedAtWritten) {
        return {
          kind: 'duplicate',
          contactId: raced.contactId,
          opportunityId: raced.opportunityId,
        };
      }
      return {
        kind: 'finalize_submitted_at',
        contactId: raced.contactId,
        opportunityId: raced.opportunityId,
      };
    }
    return { kind: 'in_flight' };
  }

  // Expired or deleted between attempts — allow proceed via overwrite claim.
  await store.set(key, { status: 'processing', expiresAt: now + ttlMs });
  return { kind: 'proceed' };
}

/** Persist CRM success before/after Submitted At finalisation. */
export async function completeSubmission(
  key: string,
  value: {
    contactId: string;
    opportunityId: string | null;
    submittedAtWritten: boolean;
  },
  ttlMs = DEFAULT_TTL_MS,
  now = Date.now(),
): Promise<void> {
  const store = await resolveStore();
  await store.set(key, {
    status: 'completed',
    expiresAt: now + ttlMs,
    contactId: value.contactId,
    opportunityId: value.opportunityId,
    submittedAtWritten: value.submittedAtWritten,
  });
}

/** Release a processing claim so a failed attempt can be safely retried. */
export async function releaseSubmission(key: string): Promise<void> {
  const store = await resolveStore();
  const existing = await store.get(key);
  if (!existing || existing.status === 'processing') {
    await store.delete(key);
  }
}

/** @deprecated Prefer beginSubmission / completeSubmission / releaseSubmission. */
export async function rememberSubmission(
  key: string,
  value: { contactId: string; opportunityId: string | null },
  ttlMs = DEFAULT_TTL_MS,
  now = Date.now(),
): Promise<void> {
  await completeSubmission(
    key,
    { ...value, submittedAtWritten: true },
    ttlMs,
    now,
  );
}

/** @deprecated Prefer beginSubmission. */
export async function recallSubmission(
  key: string,
  now = Date.now(),
): Promise<{ contactId: string; opportunityId: string | null } | null> {
  const store = await resolveStore();
  const entry = await store.get(key);
  if (!entry || isExpired(entry, now) || entry.status !== 'completed') return null;
  return { contactId: entry.contactId, opportunityId: entry.opportunityId };
}
