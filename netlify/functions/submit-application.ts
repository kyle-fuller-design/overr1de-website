/**
 * Secure application intake:
 *   Browser → POST /.netlify/functions/submit-application → HighLevel (server-only)
 *
 * Credentials never leave the Function environment.
 */

import type { Handler, HandlerEvent } from '@netlify/functions';
import { connectLambda } from '@netlify/blobs';
import { loadGhlSubmissionEnv } from '../../server/ghl/env.ts';
import { validateSubmissionPayload } from '../../server/ghl/validatePayload.ts';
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

const JSON_HEADERS = {
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
};

const PUBLIC_ERROR = 'Unable to submit your application. Please try again.';

function json(statusCode: number, body: Record<string, unknown>, extraHeaders?: Record<string, string>) {
  return {
    statusCode,
    headers: { ...JSON_HEADERS, ...extraHeaders },
    body: JSON.stringify(body),
  };
}

function clientIp(event: HandlerEvent): string {
  const forwarded = event.headers['x-forwarded-for'] ?? event.headers['X-Forwarded-For'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0]?.trim() || 'unknown';
  }
  return event.headers['client-ip'] || event.headers['x-nf-client-connection-ip'] || 'unknown';
}

function parseBody(event: HandlerEvent): unknown {
  if (!event.body) return null;
  const raw = event.isBase64Encoded
    ? Buffer.from(event.body, 'base64').toString('utf8')
    : event.body;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

function connectBlobsIfPresent(event: HandlerEvent): void {
  const blobs = (event as HandlerEvent & { blobs?: unknown }).blobs;
  if (typeof blobs === 'string' && blobs.length > 0) {
    // Required for classic Functions so @netlify/blobs can authenticate.
    // Failure is not swallowed — beginSubmission / consent audit fail closed
    // when Blobs is unavailable in Netlify runtimes.
    connectLambda(event as Parameters<typeof connectLambda>[0]);
  }
}

export const handler: Handler = async (event: HandlerEvent) => {
  try {
    connectBlobsIfPresent(event);
  } catch (error) {
    console.error('[submit-application]', {
      step: 'connect-blobs',
      error: error instanceof Error ? error.message : 'unknown',
    });
    return json(503, { ok: false, error: PUBLIC_ERROR });
  }

  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 204,
      headers: {
        ...JSON_HEADERS,
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Idempotency-Key',
      },
      body: '',
    };
  }

  if (event.httpMethod !== 'POST') {
    return json(405, { ok: false, error: 'Method not allowed.' });
  }

  const ip = clientIp(event);
  const ipLimit = consumeRateLimit(`ip:${ip}`, 8, 15 * 60 * 1000);
  if (!ipLimit.allowed) {
    return json(
      429,
      { ok: false, error: 'Too many requests. Please try again shortly.' },
      { 'Retry-After': String(ipLimit.retryAfterSec) },
    );
  }

  const body = parseBody(event);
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
    return json(400, { ok: false, error: 'Please check your application details and try again.' });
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

  const idempotencyHeader =
    event.headers['idempotency-key'] ?? event.headers['Idempotency-Key'] ?? null;
  const idemKey = buildIdempotencyKey(
    payload.personal.email,
    typeof idempotencyHeader === 'string' ? idempotencyHeader : null,
  );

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
      const finalized = await finalizeSubmittedAtOnly(
        env,
        gate.contactId,
        payload.submittedAt,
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
    throw error;
  }
};
