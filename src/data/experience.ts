/**
 * Coaching experience inclusions — homepage editorial list.
 */

export type ExperienceInclusion = {
  id: string;
  title: string;
  description: string;
  icon: 'training' | 'nutrition' | 'progress' | 'support' | 'checkins' | 'adjustments';
};

export const experienceInclusions: readonly ExperienceInclusion[] = [
  {
    id: 'training',
    title: 'Individualised training',
    description: 'Programming built around you.',
    icon: 'training',
  },
  {
    id: 'nutrition',
    title: 'Personalised nutrition',
    description: 'Clear targets and meal plans.',
    icon: 'nutrition',
  },
  {
    id: 'progress',
    title: 'Progress monitoring',
    description: 'Measure what matters.',
    icon: 'progress',
  },
  {
    id: 'support',
    title: 'Direct coach support',
    description: 'Guidance and accountability.',
    icon: 'support',
  },
  {
    id: 'checkins',
    title: 'Regular check-ins',
    description: 'Review. Assess. Refine.',
    icon: 'checkins',
  },
  {
    id: 'adjustments',
    title: 'Continuous adjustments',
    description: 'Your plan evolves with you.',
    icon: 'adjustments',
  },
] as const;

/** @deprecated Interactive showcase features — retained for ExperienceShowcase.* snapshots */
export type ExperienceFeature = {
  id: 'training' | 'nutrition' | 'progress' | 'accountability' | 'adjustments';
  number: string;
  title: string;
  tabLabel: string;
  description: string;
};

/** @deprecated Use experienceInclusions for the active homepage section */
export const experienceFeatures: readonly ExperienceFeature[] = [
  {
    id: 'training',
    number: '01',
    title: 'Individualised training',
    tabLabel: 'Training',
    description:
      'Programming built around your physique goals, schedule and training experience.',
  },
  {
    id: 'nutrition',
    number: '02',
    title: 'Personalised nutrition',
    tabLabel: 'Nutrition',
    description:
      'Nutrition guidance tailored to your preferences, adherence and physique targets.',
  },
  {
    id: 'progress',
    number: '03',
    title: 'Progress monitoring',
    tabLabel: 'Progress',
    description:
      'Structured check-ins and review so adjustments stay grounded in real progress.',
  },
  {
    id: 'accountability',
    number: '04',
    title: 'Accountability and support',
    tabLabel: 'Support',
    description:
      'Direct coaching support to keep standards high when motivation fluctuates.',
  },
  {
    id: 'adjustments',
    number: '05',
    title: 'Ongoing programme adjustments',
    tabLabel: 'Adjustments',
    description:
      'Training and nutrition refined continuously as your physique and goals evolve.',
  },
] as const;
