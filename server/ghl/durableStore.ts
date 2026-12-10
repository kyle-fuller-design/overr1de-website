/**
 * Shared policy for Netlify Blobs vs in-memory stores.
 *
 * Production / Netlify runtimes MUST use Blobs. In-memory is only for Vitest
 * (or an explicit local override) so duplicate Submitted At writes cannot slip
 * through on a cold serverless instance.
 */

export class DurableStoreUnavailableError extends Error {
  readonly code = 'DURABLE_STORE_UNAVAILABLE';

  constructor(storeLabel: string, cause?: unknown) {
    super(
      `${storeLabel} unavailable: Netlify Blobs is required in deployed and Netlify Dev runtimes.`,
    );
    this.name = 'DurableStoreUnavailableError';
    if (cause !== undefined) {
      (this as Error & { cause?: unknown }).cause = cause;
    }
  }
}

/** True when running under Netlify (production, preview, or `netlify dev`). */
export function isNetlifyRuntime(): boolean {
  return (
    process.env.NETLIFY === 'true' ||
    process.env.NETLIFY_DEV === 'true' ||
    Boolean(process.env.NETLIFY_BLOBS_CONTEXT) ||
    // Classic Functions on Netlify often expose site + lambda identifiers.
    (Boolean(process.env.SITE_ID) && Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME))
  );
}

/**
 * Memory fallback is allowed only in automated tests or when explicitly opted in
 * for local non-Netlify experiments (`GHL_ALLOW_MEMORY_STORE=YES`).
 */
export function allowMemoryDurableStore(): boolean {
  if (process.env.VITEST === 'true' || process.env.VITEST === '1') return true;
  if (process.env.GHL_ALLOW_MEMORY_STORE === 'YES' && !isNetlifyRuntime()) return true;
  return false;
}

export function assertDurableStoreOrThrow(
  storeLabel: string,
  store: unknown,
  initError?: unknown,
): asserts store {
  if (store) return;
  if (allowMemoryDurableStore()) return;
  throw new DurableStoreUnavailableError(storeLabel, initError);
}
