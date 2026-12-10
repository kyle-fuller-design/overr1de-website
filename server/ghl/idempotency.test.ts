import { afterEach, describe, expect, it } from 'vitest';
import {
  beginSubmission,
  buildIdempotencyKey,
  completeSubmission,
  releaseSubmission,
  resetIdempotencyState,
  setIdempotencyStoreForTests,
  type IdempotencyRecord,
  type IdempotencyStore,
} from './idempotency.ts';

class FakeStore implements IdempotencyStore {
  map = new Map<string, IdempotencyRecord>();

  async get(key: string) {
    return this.map.get(key) ?? null;
  }

  async setIfNew(key: string, value: IdempotencyRecord) {
    if (this.map.has(key)) return false;
    this.map.set(key, value);
    return true;
  }

  async set(key: string, value: IdempotencyRecord) {
    this.map.set(key, value);
  }

  async delete(key: string) {
    this.map.delete(key);
  }
}

afterEach(() => {
  resetIdempotencyState();
});

describe('buildIdempotencyKey', () => {
  it('uses client key when provided', () => {
    expect(buildIdempotencyKey('Alex@Example.com', 'abc-123')).toBe(
      `${encodeURIComponent('alex@example.com')}::abc-123`,
    );
    expect(buildIdempotencyKey('alex+test@example.com', 'abc-123')).toBe(
      `${encodeURIComponent('alex+test@example.com')}::abc-123`,
    );
  });

  it('falls back to UTC minute window without a client key', () => {
    const key = buildIdempotencyKey('alex@example.com');
    expect(key.startsWith(`${encodeURIComponent('alex@example.com')}::`)).toBe(true);
    expect(key.split('::')[1]?.length).toBe(16);
  });
});

describe('beginSubmission / completeSubmission / releaseSubmission', () => {
  it('allows the first claim and collapses a completed retry', async () => {
    const store = new FakeStore();
    setIdempotencyStoreForTests(store);

    expect(await beginSubmission('k1')).toEqual({ kind: 'proceed' });
    await completeSubmission('k1', {
      contactId: 'c1',
      opportunityId: 'o1',
      submittedAtWritten: true,
    });
    expect(await beginSubmission('k1')).toEqual({
      kind: 'duplicate',
      contactId: 'c1',
      opportunityId: 'o1',
    });
  });

  it('reports in_flight for a concurrent claim on the same key', async () => {
    const store = new FakeStore();
    setIdempotencyStoreForTests(store);

    expect(await beginSubmission('k2')).toEqual({ kind: 'proceed' });
    expect(await beginSubmission('k2')).toEqual({ kind: 'in_flight' });
  });

  it('releases a failed processing claim so a retry can proceed', async () => {
    const store = new FakeStore();
    setIdempotencyStoreForTests(store);

    expect(await beginSubmission('k3')).toEqual({ kind: 'proceed' });
    await releaseSubmission('k3');
    expect(await beginSubmission('k3')).toEqual({ kind: 'proceed' });
  });

  it('resumes finalize_submitted_at when CRM completed without notification write', async () => {
    const store = new FakeStore();
    setIdempotencyStoreForTests(store);

    expect(await beginSubmission('k4')).toEqual({ kind: 'proceed' });
    await completeSubmission('k4', {
      contactId: 'c4',
      opportunityId: 'o4',
      submittedAtWritten: false,
    });
    expect(await beginSubmission('k4')).toEqual({
      kind: 'finalize_submitted_at',
      contactId: 'c4',
      opportunityId: 'o4',
    });
  });

  it('treats genuine repeats with different keys as independent', async () => {
    const store = new FakeStore();
    setIdempotencyStoreForTests(store);

    const first = buildIdempotencyKey('alex@example.com', 'attempt-1');
    const second = buildIdempotencyKey('alex@example.com', 'attempt-2');
    expect(await beginSubmission(first)).toEqual({ kind: 'proceed' });
    expect(await beginSubmission(second)).toEqual({ kind: 'proceed' });
  });

  it('allows reclaim after TTL expiry', async () => {
    const store = new FakeStore();
    setIdempotencyStoreForTests(store);
    const now = 1_000_000;

    expect(await beginSubmission('k5', 1000, now)).toEqual({ kind: 'proceed' });
    await completeSubmission(
      'k5',
      { contactId: 'c5', opportunityId: null, submittedAtWritten: true },
      1000,
      now,
    );
    expect(await beginSubmission('k5', 1000, now + 500)).toEqual({
      kind: 'duplicate',
      contactId: 'c5',
      opportunityId: null,
    });
    expect(await beginSubmission('k5', 1000, now + 2000)).toEqual({ kind: 'proceed' });
  });

  it('only one of two concurrent setIfNew callers proceeds', async () => {
    const store = new FakeStore();
    setIdempotencyStoreForTests(store);

    const [a, b] = await Promise.all([beginSubmission('race'), beginSubmission('race')]);
    const kinds = [a.kind, b.kind].sort();
    expect(kinds).toEqual(['in_flight', 'proceed']);
  });

  it('does not re-open a completed submittedAtWritten claim (no second notification write)', async () => {
    const store = new FakeStore();
    setIdempotencyStoreForTests(store);

    expect(await beginSubmission('notify-once')).toEqual({ kind: 'proceed' });
    await completeSubmission('notify-once', {
      contactId: 'c9',
      opportunityId: 'o9',
      submittedAtWritten: false,
    });
    expect(await beginSubmission('notify-once')).toEqual({
      kind: 'finalize_submitted_at',
      contactId: 'c9',
      opportunityId: 'o9',
    });
    await completeSubmission('notify-once', {
      contactId: 'c9',
      opportunityId: 'o9',
      submittedAtWritten: true,
    });
    expect(await beginSubmission('notify-once')).toEqual({
      kind: 'duplicate',
      contactId: 'c9',
      opportunityId: 'o9',
    });
  });
});

describe('production fail-closed durable store', () => {
  it('throws when Blobs is unavailable on a Netlify runtime', async () => {
    const { DurableStoreUnavailableError, resetIdempotencyState: reset } =
      await import('./idempotency.ts');
    const { allowMemoryDurableStore } = await import('./durableStore.ts');

    reset();
    setIdempotencyStoreForTests(null);

    const prev = {
      VITEST: process.env.VITEST,
      NETLIFY: process.env.NETLIFY,
      GHL_ALLOW_MEMORY_STORE: process.env.GHL_ALLOW_MEMORY_STORE,
    };
    delete process.env.VITEST;
    delete process.env.GHL_ALLOW_MEMORY_STORE;
    process.env.NETLIFY = 'true';

    expect(allowMemoryDurableStore()).toBe(false);
    await expect(beginSubmission('prod-fail')).rejects.toBeInstanceOf(
      DurableStoreUnavailableError,
    );

    if (prev.VITEST !== undefined) process.env.VITEST = prev.VITEST;
    else delete process.env.VITEST;
    if (prev.NETLIFY !== undefined) process.env.NETLIFY = prev.NETLIFY;
    else delete process.env.NETLIFY;
    if (prev.GHL_ALLOW_MEMORY_STORE !== undefined) {
      process.env.GHL_ALLOW_MEMORY_STORE = prev.GHL_ALLOW_MEMORY_STORE;
    } else {
      delete process.env.GHL_ALLOW_MEMORY_STORE;
    }
    reset();
  });
});
