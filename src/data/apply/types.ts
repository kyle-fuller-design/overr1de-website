export type GoalId =
  | 'lose_fat'
  | 'build_muscle'
  | 'recomp'
  | 'refine'
  | 'performance';

export type MotivationId =
  | 'look_feel_best'
  | 'confidence'
  | 'event'
  | 'photoshoot'
  | 'bodybuilding'
  | 'challenge';

export type ExperienceId = 'beginner' | 'intermediate' | 'advanced';

export type ChallengeId =
  | 'time'
  | 'nutrition'
  | 'consistency'
  | 'results'
  | 'starting'
  | 'accountability';

export type ReadinessId = 'asap' | 'month' | 'three_months' | 'exploring';

export type InvestmentId = 'ready_if_fit' | 'discuss' | 'not_now';

export type ReferralId =
  | 'instagram'
  | 'facebook'
  | 'tiktok'
  | 'google'
  | 'friend'
  | 'other';

export type DateAnswer = {
  status: 'confirmed' | 'unconfirmed';
  /** ISO date string when confirmed; omitted when unconfirmed. */
  date?: string;
};

export type PersonalDetails = {
  firstName: string;
  lastName: string;
  age: string;
  /** Optional country / location. */
  location: string;
  email: string;
  /** ISO country used for the dialling-code selector (e.g. GB). */
  phoneCountry: string;
  /** National phone number without the international dialling code. */
  phone: string;
};

export type ApplicationAnswers = {
  goal: GoalId | null;
  motivation: MotivationId[];
  eventDate: DateAnswer | null;
  photoshootDate: DateAnswer | null;
  competitionPrep: boolean | null;
  competitionNotes: string;
  experience: ExperienceId | null;
  challenges: ChallengeId[];
  readiness: ReadinessId | null;
  investment: InvestmentId | null;
  details: PersonalDetails;
  referral: ReferralId | null;
  referralFriend: string;
  referralOther: string;
  /**
   * Optional marketing email opt-in. Unchecked by default.
   * Does not block application submission when false.
   */
  marketingEmailOptIn: boolean;
};

/** Main questionnaire screens, conditional follow-ups, and shell / terminal states. */
export type ApplicationStepId =
  | 'intro'
  | 'goal'
  | 'motivation'
  | 'eventDate'
  | 'photoshootDate'
  | 'competition'
  | 'experience'
  | 'challenges'
  | 'readiness'
  | 'investment'
  | 'details'
  | 'ineligible'
  | 'confirmation';

/** Clean payload for future Netlify Function → GoHighLevel integration. */
export type ApplicationSubmissionPayload = {
  submittedAt: string;
  source: 'overr1de-website-apply';
  mode: 'development-preview' | 'live';
  personal: {
    firstName: string;
    lastName: string;
    age: number;
    /** Omitted when the optional location field is left blank. */
    location?: string;
    email: string;
    /** Full E.164 international number for GoHighLevel. */
    phone: string;
    phoneCountry: string;
  };
  coaching: {
    goal: GoalId;
    motivation: MotivationId[];
    experience: ExperienceId;
    challenges: ChallengeId[];
    readiness: ReadinessId;
    investment: InvestmentId;
  };
  conditionals: {
    eventDate?: DateAnswer;
    photoshootDate?: DateAnswer;
    competitionPrep?: boolean;
    competitionNotes?: string;
  };
  referral: {
    source: ReferralId;
    friendName?: string;
    otherDetail?: string;
  } | null;
  /**
   * Explicit marketing email consent decision for this submission.
   * Always present. `emailOptIn: false` means no consent granted — never treat
   * absence/unchecked as an opt-in. Bound to `email` (must match personal.email).
   */
  marketingConsent: {
    emailOptIn: boolean;
    decidedAt: string;
    email: string;
    source: 'overr1de-website-apply';
    wordingVersion: string;
  };
};

export const emptyAnswers = (): ApplicationAnswers => ({
  goal: null,
  motivation: [],
  eventDate: null,
  photoshootDate: null,
  competitionPrep: null,
  competitionNotes: '',
  experience: null,
  challenges: [],
  readiness: null,
  investment: null,
  details: {
    firstName: '',
    lastName: '',
    age: '',
    location: '',
    email: '',
    phoneCountry: 'GB',
    phone: '',
  },
  referral: null,
  referralFriend: '',
  referralOther: '',
  marketingEmailOptIn: false,
});
