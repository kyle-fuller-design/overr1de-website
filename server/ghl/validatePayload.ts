import type {
  ApplicationSubmissionPayload,
  ChallengeId,
  ExperienceId,
  GoalId,
  InvestmentId,
  MotivationId,
  ReadinessId,
  ReferralId,
} from '../../src/data/apply/types.ts';

const GOAL_IDS = new Set<GoalId>([
  'lose_fat',
  'build_muscle',
  'recomp',
  'refine',
  'performance',
]);
const MOTIVATION_IDS = new Set<MotivationId>([
  'look_feel_best',
  'confidence',
  'event',
  'photoshoot',
  'bodybuilding',
  'challenge',
]);
const EXPERIENCE_IDS = new Set<ExperienceId>(['beginner', 'intermediate', 'advanced']);
const CHALLENGE_IDS = new Set<ChallengeId>([
  'time',
  'nutrition',
  'consistency',
  'results',
  'starting',
  'accountability',
]);
const READINESS_IDS = new Set<ReadinessId>(['asap', 'month', 'three_months', 'exploring']);
const INVESTMENT_IDS = new Set<InvestmentId>(['ready_if_fit', 'discuss', 'not_now']);
const REFERRAL_IDS = new Set<ReferralId>([
  'instagram',
  'facebook',
  'tiktok',
  'google',
  'friend',
  'other',
]);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const E164_RE = /^\+[1-9]\d{6,14}$/;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_DATETIME_RE =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;

export type PayloadValidationResult =
  | { ok: true; payload: ApplicationSubmissionPayload }
  | { ok: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asTrimmedString(value: unknown, max = 200): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > max) return null;
  return trimmed;
}

function sanitizeText(value: string, max: number): string {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);
}

/**
 * Validates and sanitises an unknown JSON body into ApplicationSubmissionPayload.
 * Rejects unexpected shapes rather than coercing unsafe values.
 */
export function validateSubmissionPayload(input: unknown): PayloadValidationResult {
  if (!isRecord(input)) return { ok: false, error: 'Invalid application payload.' };

  if (input.source !== 'overr1de-website-apply') {
    return { ok: false, error: 'Invalid application source.' };
  }
  if (input.mode !== 'development-preview' && input.mode !== 'live') {
    return { ok: false, error: 'Invalid application mode.' };
  }
  if (typeof input.submittedAt !== 'string' || !ISO_DATETIME_RE.test(input.submittedAt)) {
    return { ok: false, error: 'Invalid submission timestamp.' };
  }

  if (!isRecord(input.personal)) return { ok: false, error: 'Invalid personal details.' };
  const firstName = asTrimmedString(input.personal.firstName, 80);
  const lastName = asTrimmedString(input.personal.lastName, 80);
  const emailRaw = asTrimmedString(input.personal.email, 160);
  const phone = asTrimmedString(input.personal.phone, 20);
  const phoneCountry = asTrimmedString(input.personal.phoneCountry, 2);
  if (!firstName || !lastName || !emailRaw || !phone || !phoneCountry) {
    return { ok: false, error: 'Personal details are incomplete.' };
  }
  const email = emailRaw.toLowerCase();
  if (!EMAIL_RE.test(email) || !E164_RE.test(phone) || phoneCountry.length !== 2) {
    return { ok: false, error: 'Personal details are invalid.' };
  }
  if (typeof input.personal.age !== 'number' || !Number.isInteger(input.personal.age)) {
    return { ok: false, error: 'Age is invalid.' };
  }
  if (input.personal.age < 18 || input.personal.age > 100) {
    return { ok: false, error: 'Age is out of range.' };
  }
  let location: string | undefined;
  if (input.personal.location !== undefined) {
    if (typeof input.personal.location !== 'string') {
      return { ok: false, error: 'Location is invalid.' };
    }
    const cleaned = sanitizeText(input.personal.location, 120);
    if (cleaned) location = cleaned;
  }

  if (!isRecord(input.coaching)) return { ok: false, error: 'Invalid coaching answers.' };
  const goal = input.coaching.goal;
  const experience = input.coaching.experience;
  const readiness = input.coaching.readiness;
  const investment = input.coaching.investment;
  if (typeof goal !== 'string' || !GOAL_IDS.has(goal as GoalId)) {
    return { ok: false, error: 'Goal is invalid.' };
  }
  if (typeof experience !== 'string' || !EXPERIENCE_IDS.has(experience as ExperienceId)) {
    return { ok: false, error: 'Experience is invalid.' };
  }
  if (typeof readiness !== 'string' || !READINESS_IDS.has(readiness as ReadinessId)) {
    return { ok: false, error: 'Readiness is invalid.' };
  }
  if (typeof investment !== 'string' || !INVESTMENT_IDS.has(investment as InvestmentId)) {
    return { ok: false, error: 'Investment is invalid.' };
  }
  if (!Array.isArray(input.coaching.motivation) || input.coaching.motivation.length < 1) {
    return { ok: false, error: 'Motivation is required.' };
  }
  if (!Array.isArray(input.coaching.challenges) || input.coaching.challenges.length < 1) {
    return { ok: false, error: 'Challenges are required.' };
  }
  const motivation: MotivationId[] = [];
  for (const id of input.coaching.motivation) {
    if (typeof id !== 'string' || !MOTIVATION_IDS.has(id as MotivationId)) {
      return { ok: false, error: 'Motivation is invalid.' };
    }
    if (!motivation.includes(id as MotivationId)) motivation.push(id as MotivationId);
  }
  const challenges: ChallengeId[] = [];
  for (const id of input.coaching.challenges) {
    if (typeof id !== 'string' || !CHALLENGE_IDS.has(id as ChallengeId)) {
      return { ok: false, error: 'Challenges are invalid.' };
    }
    if (!challenges.includes(id as ChallengeId)) challenges.push(id as ChallengeId);
  }

  if (!isRecord(input.conditionals)) {
    return { ok: false, error: 'Invalid conditional answers.' };
  }
  const conditionals: ApplicationSubmissionPayload['conditionals'] = {};

  if (motivation.includes('event')) {
    if (!isRecord(input.conditionals.eventDate)) {
      return { ok: false, error: 'Event date is required.' };
    }
    const status = input.conditionals.eventDate.status;
    if (status !== 'confirmed' && status !== 'unconfirmed') {
      return { ok: false, error: 'Event date status is invalid.' };
    }
    if (status === 'confirmed') {
      const date = input.conditionals.eventDate.date;
      if (typeof date !== 'string' || !ISO_DATE_RE.test(date)) {
        return { ok: false, error: 'Event date is invalid.' };
      }
      conditionals.eventDate = { status, date };
    } else {
      conditionals.eventDate = { status };
    }
  }

  if (motivation.includes('photoshoot')) {
    if (!isRecord(input.conditionals.photoshootDate)) {
      return { ok: false, error: 'Photoshoot date is required.' };
    }
    const status = input.conditionals.photoshootDate.status;
    if (status !== 'confirmed' && status !== 'unconfirmed') {
      return { ok: false, error: 'Photoshoot date status is invalid.' };
    }
    if (status === 'confirmed') {
      const date = input.conditionals.photoshootDate.date;
      if (typeof date !== 'string' || !ISO_DATE_RE.test(date)) {
        return { ok: false, error: 'Photoshoot date is invalid.' };
      }
      conditionals.photoshootDate = { status, date };
    } else {
      conditionals.photoshootDate = { status };
    }
  }

  if (motivation.includes('bodybuilding')) {
    if (typeof input.conditionals.competitionPrep !== 'boolean') {
      return { ok: false, error: 'Competition prep is required.' };
    }
    conditionals.competitionPrep = input.conditionals.competitionPrep;
    if (input.conditionals.competitionPrep) {
      if (
        input.conditionals.competitionNotes !== undefined &&
        typeof input.conditionals.competitionNotes === 'string' &&
        input.conditionals.competitionNotes.trim()
      ) {
        conditionals.competitionNotes = sanitizeText(input.conditionals.competitionNotes, 500);
      }
    }
  }

  let referral: ApplicationSubmissionPayload['referral'] = null;
  if (input.referral !== null && input.referral !== undefined) {
    if (!isRecord(input.referral)) return { ok: false, error: 'Referral is invalid.' };
    const source = input.referral.source;
    if (typeof source !== 'string' || !REFERRAL_IDS.has(source as ReferralId)) {
      return { ok: false, error: 'Referral source is invalid.' };
    }
    referral = { source: source as ReferralId };
    if (source === 'friend' && typeof input.referral.friendName === 'string') {
      const friendName = sanitizeText(input.referral.friendName, 120);
      if (friendName) referral.friendName = friendName;
    }
    if (source === 'other' && typeof input.referral.otherDetail === 'string') {
      const otherDetail = sanitizeText(input.referral.otherDetail, 200);
      if (otherDetail) referral.otherDetail = otherDetail;
    }
  }

  if (!isRecord(input.marketingConsent)) {
    return { ok: false, error: 'Marketing consent is required.' };
  }
  if (typeof input.marketingConsent.emailOptIn !== 'boolean') {
    return { ok: false, error: 'Marketing consent decision is invalid.' };
  }
  if (
    typeof input.marketingConsent.decidedAt !== 'string' ||
    !ISO_DATETIME_RE.test(input.marketingConsent.decidedAt)
  ) {
    return { ok: false, error: 'Marketing consent timestamp is invalid.' };
  }
  const consentEmailRaw = asTrimmedString(input.marketingConsent.email, 160);
  if (!consentEmailRaw || !EMAIL_RE.test(consentEmailRaw.toLowerCase())) {
    return { ok: false, error: 'Marketing consent email is invalid.' };
  }
  const consentEmail = consentEmailRaw.toLowerCase();
  if (consentEmail !== email) {
    return { ok: false, error: 'Marketing consent email must match the submitted email.' };
  }
  if (input.marketingConsent.source !== 'overr1de-website-apply') {
    return { ok: false, error: 'Marketing consent source is invalid.' };
  }
  const wordingVersion = asTrimmedString(input.marketingConsent.wordingVersion, 32);
  if (!wordingVersion) {
    return { ok: false, error: 'Marketing consent wording version is invalid.' };
  }

  const payload: ApplicationSubmissionPayload = {
    submittedAt: input.submittedAt,
    source: 'overr1de-website-apply',
    mode: input.mode,
    personal: {
      firstName: sanitizeText(firstName, 80),
      lastName: sanitizeText(lastName, 80),
      age: input.personal.age,
      ...(location ? { location } : {}),
      email,
      phone,
      phoneCountry: phoneCountry.toUpperCase(),
    },
    coaching: {
      goal: goal as GoalId,
      motivation,
      experience: experience as ExperienceId,
      challenges,
      readiness: readiness as ReadinessId,
      investment: investment as InvestmentId,
    },
    conditionals,
    referral,
    marketingConsent: {
      emailOptIn: input.marketingConsent.emailOptIn === true,
      decidedAt: input.marketingConsent.decidedAt,
      email: consentEmail,
      source: 'overr1de-website-apply',
      wordingVersion,
    },
  };

  return { ok: true, payload };
}
