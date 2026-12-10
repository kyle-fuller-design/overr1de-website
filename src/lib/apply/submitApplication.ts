import { applyConfig } from '../../data/apply/config';
import { MARKETING_EMAIL_CONSENT } from '../../data/apply/marketingConsent';
import type {
  ApplicationAnswers,
  ApplicationSubmissionPayload,
} from '../../data/apply/types';
import { formatInternationalPhone } from './phone';

/**
 * Builds the structured payload for Netlify Function → GoHighLevel.
 * Presentation components must not call external services directly.
 */
export function buildSubmissionPayload(
  answers: ApplicationAnswers,
): ApplicationSubmissionPayload {
  const conditionals: ApplicationSubmissionPayload['conditionals'] = {};

  if (answers.motivation.includes('event') && answers.eventDate) {
    conditionals.eventDate = answers.eventDate;
  }
  if (answers.motivation.includes('photoshoot') && answers.photoshootDate) {
    conditionals.photoshootDate = answers.photoshootDate;
  }
  if (answers.motivation.includes('bodybuilding') && answers.competitionPrep !== null) {
    conditionals.competitionPrep = answers.competitionPrep;
    if (answers.competitionPrep && answers.competitionNotes.trim()) {
      conditionals.competitionNotes = answers.competitionNotes.trim();
    }
  }

  let referral: ApplicationSubmissionPayload['referral'] = null;
  if (answers.referral) {
    referral = { source: answers.referral };
    if (answers.referral === 'friend' && answers.referralFriend.trim()) {
      referral.friendName = answers.referralFriend.trim();
    }
    if (answers.referral === 'other' && answers.referralOther.trim()) {
      referral.otherDetail = answers.referralOther.trim();
    }
  }

  const email = answers.details.email.trim();
  const submittedAt = new Date().toISOString();

  return {
    submittedAt,
    source: 'overr1de-website-apply',
    mode: applyConfig.isDevelopmentPreview ? 'development-preview' : 'live',
    personal: {
      firstName: answers.details.firstName.trim(),
      lastName: answers.details.lastName.trim(),
      age: Number(answers.details.age),
      ...(answers.details.location.trim()
        ? { location: answers.details.location.trim() }
        : {}),
      email,
      phone: formatInternationalPhone(
        answers.details.phoneCountry,
        answers.details.phone,
      ),
      phoneCountry: answers.details.phoneCountry,
    },
    coaching: {
      goal: answers.goal!,
      motivation: [...answers.motivation],
      experience: answers.experience!,
      challenges: [...answers.challenges],
      readiness: answers.readiness!,
      investment: answers.investment!,
    },
    conditionals,
    referral,
    marketingConsent: {
      // Explicit boolean — unchecked never becomes true by omission.
      emailOptIn: answers.marketingEmailOptIn === true,
      decidedAt: submittedAt,
      email,
      source: MARKETING_EMAIL_CONSENT.source,
      wordingVersion: MARKETING_EMAIL_CONSENT.version,
    },
  };
}

export type SubmissionResponseMode =
  | 'live'
  | 'dry-run'
  | 'development-preview'
  | 'off';

export type SubmitResult =
  | {
      ok: true;
      payload: ApplicationSubmissionPayload;
      /** Server-reported processing mode. Absent only for offline local preview. */
      mode?: SubmissionResponseMode;
    }
  | { ok: false; error: string };

export type SubmitApplicationOptions = {
  /** Hidden honeypot value — non-empty means bot traffic. */
  companyWebsite?: string;
};

const SUBMIT_URL = '/.netlify/functions/submit-application';

function newIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/**
 * Submits the application via the secure Netlify Function.
 * Development preview never claims a live CRM write.
 */
export async function submitApplication(
  answers: ApplicationAnswers,
  options: SubmitApplicationOptions = {},
): Promise<SubmitResult> {
  try {
    const payload = buildSubmissionPayload(answers);

    // Local Astro-only preview: keep offline unless Netlify Dev is serving functions.
    // When isDevelopmentPreview is true, the Function also refuses CRM writes.
    if (applyConfig.isDevelopmentPreview && import.meta.env.DEV) {
      // Still exercise the Function when Netlify Dev is available.
      // Fall through to fetch; if the Function is unreachable, soft-succeed as preview.
      try {
        const response = await fetch(SUBMIT_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Idempotency-Key': newIdempotencyKey(),
          },
          body: JSON.stringify({
            ...payload,
            companyWebsite: options.companyWebsite ?? '',
          }),
        });
        if (response.ok) {
          let mode: SubmissionResponseMode | undefined;
          try {
            const data = (await response.json()) as { mode?: string };
            if (
              data.mode === 'live' ||
              data.mode === 'dry-run' ||
              data.mode === 'development-preview' ||
              data.mode === 'off'
            ) {
              mode = data.mode;
            }
          } catch {
            mode = 'development-preview';
          }
          return { ok: true, payload, mode: mode ?? 'development-preview' };
        }
      } catch {
        // Function not running under plain `astro dev` — preview-only success.
      }
      return { ok: true, payload, mode: 'development-preview' };
    }

    const response = await fetch(SUBMIT_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': newIdempotencyKey(),
      },
      body: JSON.stringify({
        ...payload,
        companyWebsite: options.companyWebsite ?? '',
      }),
    });

    let data: { ok?: boolean; error?: string; mode?: string } | null = null;
    try {
      data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        mode?: string;
      };
    } catch {
      data = null;
    }

    if (!response.ok || !data?.ok) {
      return {
        ok: false,
        error:
          typeof data?.error === 'string' && data.error
            ? data.error
            : 'Unable to submit your application. Please try again.',
      };
    }

    const mode =
      data.mode === 'live' ||
      data.mode === 'dry-run' ||
      data.mode === 'development-preview' ||
      data.mode === 'off'
        ? data.mode
        : undefined;

    return { ok: true, payload, mode };
  } catch {
    return {
      ok: false,
      error: 'Unable to submit your application. Please try again.',
    };
  }
}
