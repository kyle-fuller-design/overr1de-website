import { afterEach, describe, expect, it } from 'vitest';
import {
  allowMemoryDurableStore,
  assertDurableStoreOrThrow,
  DurableStoreUnavailableError,
  isNetlifyRuntime,
} from './durableStore.ts';

const ORIGINAL = { ...process.env };

afterEach(() => {
  for (const key of Object.keys(process.env)) {
    if (!(key in ORIGINAL)) delete process.env[key];
  }
  Object.assign(process.env, ORIGINAL);
});

describe('durableStore policy', () => {
  it('allows memory under Vitest', () => {
    expect(process.env.VITEST).toBeTruthy();
    expect(allowMemoryDurableStore()).toBe(true);
  });

  it('detects Netlify runtimes', () => {
    delete process.env.NETLIFY;
    delete process.env.NETLIFY_DEV;
    delete process.env.NETLIFY_BLOBS_CONTEXT;
    delete process.env.SITE_ID;
    delete process.env.AWS_LAMBDA_FUNCTION_NAME;
    expect(isNetlifyRuntime()).toBe(false);

    process.env.NETLIFY = 'true';
    expect(isNetlifyRuntime()).toBe(true);
  });

  it('refuses to proceed without a store outside allowed memory contexts', () => {
    const prevVitest = process.env.VITEST;
    delete process.env.VITEST;
    delete process.env.GHL_ALLOW_MEMORY_STORE;
    process.env.NETLIFY = 'true';

    expect(() => assertDurableStoreOrThrow('idempotency', null)).toThrow(
      DurableStoreUnavailableError,
    );

    if (prevVitest !== undefined) process.env.VITEST = prevVitest;
  });

  it('allows null store when memory fallback is permitted (does not throw)', () => {
    expect(() => assertDurableStoreOrThrow('idempotency', null)).not.toThrow();
  });
});
