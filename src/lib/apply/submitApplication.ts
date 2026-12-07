import { applyConfig } from '../../data/apply/config';
import type {
  ApplicationAnswers,
  ApplicationSubmissionPayload,
} from '../../data/apply/types';
import { formatInternationalPhone } from './phone';

/**
 * Builds the structured payload for future Netlify Function → GoHighLevel.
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

  return {
    submittedAt: new Date().toISOString(),
    source: 'overr1de-website-apply',
    mode: applyConfig.isDevelopmentPreview ? 'development-preview' : 'live',
    personal: {
      firstName: answers.details.firstName.trim(),
      lastName: answers.details.lastName.trim(),
      age: Number(answers.details.age),
      ...(answers.details.location.trim()
        ? { location: answers.details.location.trim() }
        : {}),
      email: answers.details.email.trim(),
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
  };
}

export type SubmitResult =
  | { ok: true; payload: ApplicationSubmissionPayload }
  | { ok: false; error: string };

/**
 * Development preview submitter.
 * Logs the payload locally and resolves successfully without network I/O.
 * Replace the body with a Netlify Function call when GoHighLevel is connected.
 */
export async function submitApplication(
  answers: ApplicationAnswers,
): Promise<SubmitResult> {
  try {
    const payload = buildSubmissionPayload(answers);

    if (import.meta.env.DEV) {
      console.info('[apply] development preview submission', payload);
    }

    // Simulate a brief async boundary so the UI can show submitting state.
    await new Promise((resolve) => setTimeout(resolve, 450));

    return { ok: true, payload };
  } catch {
    return {
      ok: false,
      error: 'Unable to prepare your application. Please try again.',
    };
  }
}
