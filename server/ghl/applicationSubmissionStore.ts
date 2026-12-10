/**
 * Durable per-submission snapshots (Netlify Blobs).
 *
 * Retains the exact application payload + identity outcome so concurrent
 * resubmits cannot erase the record of a prior application before ops review.
 * Used alongside contact custom fields (which power HighLevel email merges).
 */

import {
  allowMemoryDurableStore,
  assertDurableStoreOrThrow,
  DurableStoreUnavailableError,
} from './durableStore.ts';
import type { ApplicationSubmissionPayload } from '../../src/data/apply/types.ts';
import type { IdentityPlan, IdentityReviewFlag } from './identityResolve.ts';

export { DurableStoreUnavailableError };

export type ApplicationSubmissionSnapshot = {
  submittedAt: string;
  email: string;
  phone: string;
  contactId: string | null;
  opportunityId: string | null;
  identityStrategy: IdentityPlan['strategy'];
  writePhone: boolean;
  reviewFlags: IdentityReviewFlag[];
  payload: ApplicationSubmissionPayload;
  recordedAt: string;
};

export interface ApplicationSubmissionStore {
  put(snapshot: ApplicationSubmissionSnapshot): Promise<void>;
  get(email: string, submittedAt: string): Promise<ApplicationSubmissionSnapshot | null>;
}

const STORE_NAME = 'overr1de-application-submissions';

function snapshotKey(email: string, submittedAt: string): string {
  const safeEmail = encodeURIComponent(email.trim().toLowerCase());
  const safeAt = submittedAt.replace(/[^0-9T:+.-]/g, '_');
  return `${safeEmail}/${safeAt}`;
}

class MemoryApplicationSubmissionStore implements ApplicationSubmissionStore {
  private readonly map = new Map<string, ApplicationSubmissionSnapshot>();

  async put(snapshot: ApplicationSubmissionSnapshot): Promise<void> {
    this.map.set(snapshotKey(snapshot.email, snapshot.submittedAt), snapshot);
  }

  async get(email: string, submittedAt: string): Promise<ApplicationSubmissionSnapshot | null> {
    return this.map.get(snapshotKey(email, submittedAt)) ?? null;
  }

  clear(): void {
    this.map.clear();
  }
}

const memoryStore = new MemoryApplicationSubmissionStore();
let activeStore: ApplicationSubmissionStore | null = null;
let blobsPromise: Promise<ApplicationSubmissionStore | null> | null = null;

async function tryCreateBlobsStore(): Promise<{
  store: ApplicationSubmissionStore | null;
  error?: unknown;
}> {
  try {
    const { getStore } = await import('@netlify/blobs');
    const store = getStore({ name: STORE_NAME, consistency: 'strong' });
    return {
      store: {
        async put(snapshot) {
          await store.setJSON(snapshotKey(snapshot.email, snapshot.submittedAt), snapshot, {
            onlyIfNew: true,
          });
        },
        async get(email, submittedAt) {
          const value = await store.get(snapshotKey(email, submittedAt), {
            type: 'json',
            consistency: 'strong',
          });
          if (!value || typeof value !== 'object') return null;
          return value as ApplicationSubmissionSnapshot;
        },
      },
    };
  } catch (error) {
    return { store: null, error };
  }
}

async function resolveStore(): Promise<ApplicationSubmissionStore> {
  if (activeStore) return activeStore;
  if (!blobsPromise) {
    blobsPromise = tryCreateBlobsStore().then((result) => {
      assertDurableStoreOrThrow(
        `Application submission store (${STORE_NAME})`,
        result.store,
        result.error,
      );
      return result.store;
    });
  }
  const blobs = await blobsPromise;
  if (blobs) return blobs;
  if (!allowMemoryDurableStore()) {
    throw new DurableStoreUnavailableError(`Application submission store (${STORE_NAME})`);
  }
  return memoryStore;
}

export function setApplicationSubmissionStoreForTests(
  store: ApplicationSubmissionStore | null,
): void {
  activeStore = store;
  blobsPromise = null;
}

export function resetApplicationSubmissionState(): void {
  memoryStore.clear();
  activeStore = null;
  blobsPromise = null;
}

export async function recordApplicationSubmissionSnapshot(
  snapshot: ApplicationSubmissionSnapshot,
): Promise<void> {
  const store = await resolveStore();
  await store.put(snapshot);
}

export async function getApplicationSubmissionSnapshot(
  email: string,
  submittedAt: string,
): Promise<ApplicationSubmissionSnapshot | null> {
  const store = await resolveStore();
  return store.get(email, submittedAt);
}

export const APPLICATION_SUBMISSION_STORE_NAME = STORE_NAME;
