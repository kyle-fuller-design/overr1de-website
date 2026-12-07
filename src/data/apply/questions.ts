import type {
  ChallengeId,
  ExperienceId,
  GoalId,
  InvestmentId,
  MotivationId,
  ReadinessId,
  ReferralId,
} from './types';

export type SelectOption<T extends string> = {
  id: T;
  label: string;
};

export const goalOptions: readonly SelectOption<GoalId>[] = [
  { id: 'lose_fat', label: 'Lose body fat' },
  { id: 'build_muscle', label: 'Build muscle' },
  { id: 'recomp', label: 'Lose fat & build muscle' },
  { id: 'refine', label: 'Refine my physique' },
  { id: 'performance', label: 'Improve my performance' },
] as const;

export const motivationOptions: readonly SelectOption<MotivationId>[] = [
  { id: 'look_feel_best', label: 'Look and feel my best' },
  { id: 'confidence', label: 'Improve my confidence' },
  { id: 'event', label: 'Prepare for an upcoming event' },
  { id: 'photoshoot', label: 'Prepare for a photoshoot' },
  { id: 'bodybuilding', label: 'Compete in bodybuilding' },
  { id: 'challenge', label: 'Challenge myself and reach my potential' },
] as const;

export const experienceOptions: readonly SelectOption<ExperienceId>[] = [
  { id: 'beginner', label: 'Beginner' },
  { id: 'intermediate', label: 'Intermediate' },
  { id: 'advanced', label: 'Advanced' },
] as const;

export const challengeOptions: readonly SelectOption<ChallengeId>[] = [
  { id: 'time', label: 'Finding time to train' },
  { id: 'nutrition', label: 'Knowing what to eat' },
  { id: 'consistency', label: 'Staying consistent' },
  { id: 'results', label: 'Not seeing results' },
  { id: 'starting', label: 'Knowing where to start' },
  { id: 'accountability', label: 'Lack of accountability' },
] as const;

export const readinessOptions: readonly SelectOption<ReadinessId>[] = [
  { id: 'asap', label: 'As soon as possible' },
  { id: 'month', label: 'Within the next month' },
  { id: 'three_months', label: 'Within the next 3 months' },
  { id: 'exploring', label: "I'm currently exploring my options" },
] as const;

export const investmentOptions: readonly SelectOption<InvestmentId>[] = [
  { id: 'ready_if_fit', label: 'Yes, if the coaching is right for me' },
  { id: 'discuss', label: "I'd like to discuss the options" },
  { id: 'not_now', label: 'Not right now' },
] as const;

export const referralOptions: readonly SelectOption<ReferralId>[] = [
  { id: 'instagram', label: 'Instagram' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'tiktok', label: 'TikTok' },
  { id: 'google', label: 'Google' },
  { id: 'friend', label: 'Friend or referral' },
  { id: 'other', label: 'Other' },
] as const;

export const dateStatusOptions = [
  { id: 'confirmed' as const, label: 'I have a confirmed date' },
  { id: 'unconfirmed' as const, label: 'Date not yet confirmed' },
] as const;

export const competitionOptions = [
  { id: 'yes' as const, label: 'Yes, I am preparing for a competition' },
  { id: 'no' as const, label: 'Not for a specific competition' },
] as const;
