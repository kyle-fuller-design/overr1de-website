/**
 * Homepage “Override your excuses” interactive section.
 * Visual-led: short headline + one line of support per roadblock.
 * Brochure (text-heavy) version preserved as excuses.brochure.ts
 */

export type ExcuseVisualId =
  | 'clock'
  | 'calendar'
  | 'macros'
  | 'graph'
  | 'roadmap';

export type ExcuseItem = {
  id: string;
  number: string;
  excuse: string;
  headline: string;
  support: string;
  visual: ExcuseVisualId;
};

export const excuseItems: readonly ExcuseItem[] = [
  {
    id: 'no-time',
    number: '01',
    excuse: "I don't have time",
    headline: 'Just 1.3% of your week.',
    support: 'Training built around your life.',
    visual: 'clock',
  },
  {
    id: 'nutrition',
    number: '02',
    excuse: "I don't know what to eat",
    headline: 'Nutrition. Simplified.',
    support: 'Personalised nutrition targets and meal plans.',
    visual: 'macros',
  },
  {
    id: 'consistency',
    number: '03',
    excuse: 'I struggle to stay consistent',
    headline: 'Consistency over perfection.',
    support: "You don't need perfect days. You need habits you can return to.",
    visual: 'calendar',
  },
  {
    id: 'no-results',
    number: '04',
    excuse: "I'm not seeing results",
    headline: 'Every element. Aligned.',
    support: 'Training hard is only part of the equation.',
    visual: 'graph',
  },
  {
    id: 'where-to-start',
    number: '05',
    excuse: "I don't know where to start",
    headline: 'Clarity over confusion.',
    support: 'A clear plan from day one.',
    visual: 'roadmap',
  },
] as const;
