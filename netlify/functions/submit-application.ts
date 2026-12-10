/**
 * Secure application intake:
 *   Browser → POST /.netlify/functions/submit-application → HighLevel (server-only)
 *
 * Uses the modern Netlify Functions format so Blobs context (including strong
 * consistency / uncachedEdgeURL) is injected automatically. Credentials never
 * leave the Function environment.
 */

import type { Config, Context } from '@netlify/functions';
import { loadGhlSubmissionEnv } from '../../server/ghl/env.ts';
import { validateSubmissionPayload } from '../../server/ghl/validatePayload.ts';
import {
  getApplicationSubmissionSnapshot,
} from '../../server/ghl/applicationSubmissionStore.ts';
import {
  finalizeSubmittedAtOnly,
  submitApplicationToGhl,
} from '../../server/ghl/submitApplicationToGhl.ts';
import { consumeRateLimit } from '../../server/ghl/rateLimit.ts';
import {
  beginSubmission,
  buildIdempotencyKey,
  completeSubmission,
  DurableStoreUnavailableError,
  releaseSubmission,
} from '../../server/ghl/idempotency.ts';

const PUBLIC_ERROR = 'Unable to submit your application. Please try again.';

const JSON_HEADERS: HeadersInit = {
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
};

function json(
  status: number,
  body: Record<string, unknown>,
  extraHeaders?: HeadersInit,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...JSON_HEADERS, ...extraHeaders },
  });
}

function clientIp(req: Request, context: Context): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded?.trim()) {
    return forwarded.split(',')[0]?.trim() || 'unknown';
  }
  return (
    req.headers.get('client-ip') ||
    req.headers.get('x-nf-client-connection-ip') ||
    context.ip ||
    'unknown'
  );
}

async function parseBody(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    return null;
  }
}

export default async (req: Request, context: Context): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    // Use 200 + null body — Netlify's Node Response rejects status 204.
    return new Response(null, {
      status: 200,
      headers: {
        ...JSON_HEADERS,
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Idempotency-Key',
      },
    });
  }

  if (req.method !== 'POST') {
    return json(405, { ok: false, error: 'Method not allowed.' });
  }

  const ip = clientIp(req, context);
  const ipLimit = consumeRateLimit(`ip:${ip}`, 8, 15 * 60 * 1000);
  if (!ipLimit.allowed) {
    return json(
      429,
      { ok: false, error: 'Too many requests. Please try again shortly.' },
      { 'Retry-After': String(ipLimit.retryAfterSec) },
    );
  }

  const body = await parseBody(req);
  if (!body || typeof body !== 'object') {
    return json(400, { ok: false, error: 'Invalid request.' });
  }

  const record = body as Record<string, unknown>;
  // Honeypot: bots fill hidden fields. Pretend success without CRM writes.
  if (typeof record.companyWebsite === 'string' && record.companyWebsite.trim()) {
    return json(200, { ok: true });
  }

  const validated = validateSubmissionPayload(record);
  if (!validated.ok) {
    return json(400, {
      ok: false,
      error: 'Please check your application details and try again.',
    });
  }

  const payload = validated.payload;
  const emailLimit = consumeRateLimit(
    `email:${payload.personal.email}`,
    3,
    60 * 60 * 1000,
  );
  if (!emailLimit.allowed) {
    return json(
      429,
      { ok: false, error: 'Too many requests. Please try again shortly.' },
      { 'Retry-After': String(emailLimit.retryAfterSec) },
    );
  }

  // Development preview must never hit CRM, even if misconfigured.
  if (payload.mode === 'development-preview') {
    return json(200, { ok: true, mode: 'development-preview' });
  }

  let env;
  try {
    env = loadGhlSubmissionEnv();
  } catch {
    return json(503, { ok: false, error: PUBLIC_ERROR });
  }

  const idempotencyHeader = req.headers.get('idempotency-key');
  const idemKey = buildIdempotencyKey(payload.personal.email, idempotencyHeader);

  try {
    const gate = await beginSubmission(idemKey);

    if (gate.kind === 'duplicate') {
      return json(200, {
        ok: true,
        mode: env.submissionMode === 'live' ? 'live' : env.submissionMode,
        duplicate: true,
      });
    }

    if (gate.kind === 'in_flight') {
      return json(
        503,
        { ok: false, error: PUBLIC_ERROR },
        { 'Retry-After': '2' },
      );
    }

    if (gate.kind === 'finalize_submitted_at') {
      const snapshot = await getApplicationSubmissionSnapshot(
        payload.personal.email,
        payload.submittedAt,
      );
      const finalized = await finalizeSubmittedAtOnly(
        env,
        gate.contactId,
        payload,
        snapshot?.reviewFlags ?? [],
      );
      if (!finalized.ok) {
        return json(finalized.retryable ? 503 : 422, {
          ok: false,
          error: PUBLIC_ERROR,
        });
      }
      await completeSubmission(idemKey, {
        contactId: gate.contactId,
        opportunityId: gate.opportunityId,
        submittedAtWritten: true,
      });
      return json(200, {
        ok: true,
        mode: finalized.mode,
      });
    }

    const result = await submitApplicationToGhl(env, payload, {
      onCrmReady: async ({ contactId, opportunityId }) => {
        await completeSubmission(idemKey, {
          contactId,
          opportunityId,
          submittedAtWritten: false,
        });
      },
    });

    if (!result.ok) {
      await releaseSubmission(idemKey);
      const error =
        result.clientSafe && typeof result.error === 'string' && result.error.trim()
          ? result.error
          : PUBLIC_ERROR;
      return json(result.retryable ? 503 : 422, { ok: false, error });
    }

    await completeSubmission(idemKey, {
      contactId: result.contactId,
      opportunityId: result.opportunityId,
      submittedAtWritten: result.submittedAtWritten,
    });

    return json(200, {
      ok: true,
      mode: result.mode,
    });
  } catch (error) {
    if (error instanceof DurableStoreUnavailableError) {
      console.error('[submit-application]', {
        step: 'durable-store',
        code: error.code,
      });
      return json(503, { ok: false, error: PUBLIC_ERROR });
    }
    // BlobsConsistencyError and other store failures must fail closed, not 502.
    const name = error instanceof Error ? error.name : '';
    const message = error instanceof Error ? error.message : '';
    if (
      name === 'BlobsConsistencyError' ||
      message.includes('uncachedEdgeURL') ||
      message.includes('Netlify Blobs')
    ) {
      console.error('[submit-application]', {
        step: 'durable-store',
        error: name || 'blobs',
      });
      return json(503, { ok: false, error: PUBLIC_ERROR });
    }
    throw error;
  }
};

/** Keep the classic Functions URL used by the apply form. */
export const config: Config = {
  path: '/.netlify/functions/submit-application',
};
