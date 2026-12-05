/**
 * Homepage “Override your excuses” interactive section.
 * Solution-focused copy — not judgmental. Illustrative visuals only.
 */

export type ExcuseVisualId =
  | 'schedule'
  | 'accountability'
  | 'nutrition'
  | 'progress'
  | 'flexibility'
  | 'restart';

export type ExcuseItem = {
  id: string;
  number: string;
  excuse: string;
  solutionTitle: string;
  solutionBody: string;
  bullets: readonly string[];
  visual: ExcuseVisualId;
};

export const excuseItems: readonly ExcuseItem[] = [
  {
    id: 'no-time',
    number: '01',
    excuse: "I don't have time",
    solutionTitle: 'Training that fits the week you actually have',
    solutionBody:
      'Sessions are programmed around your calendar — not an ideal schedule. When time is limited, volume and intensity are adjusted so progress continues without needing longer days in the gym.',
    bullets: [
      'Efficient session designs for 3–5 training days',
      'Prioritised lifts when the week gets compressed',
      'Clear minimum effective dose, not endless programming',
      'Weekly structure you can see and stick to',
    ],
    visual: 'schedule',
  },
  {
    id: 'consistency',
    number: '02',
    excuse: "I can't stay consistent",
    solutionTitle: 'Accountability that holds the standard',
    solutionBody:
      'Consistency improves when expectations are clear and someone is reviewing the work. Check-ins, direct coach feedback and a defined process keep momentum when motivation dips.',
    bullets: [
      'Structured check-ins with a real coach',
      'Same-day response windows on programme questions',
      'Standards reset when adherence slips',
      'A process you return to — not another restart fantasy',
    ],
    visual: 'accountability',
  },
  {
    id: 'nutrition',
    number: '03',
    excuse: "I don't know what to eat",
    solutionTitle: 'Nutrition guidance built for adherence',
    solutionBody:
      'Targets are set around your preferences and lifestyle — so eating supports the physique goal without requiring a perfect meal plan you will abandon in week two.',
    bullets: [
      'Personalised calorie and macro targets',
      'Guidance that fits real food preferences',
      'Adjustments based on progress, not guesswork',
      'Clarity without unnecessary restriction',
    ],
    visual: 'nutrition',
  },
  {
    id: 'no-results',
    number: '04',
    excuse: "I'm training but not seeing results",
    solutionTitle: 'Progress measured — then the plan moves',
    solutionBody:
      'Hard work without feedback loops stalls. We track the signals that matter, review them on a cadence, and refine training and nutrition so effort converts into visible change.',
    bullets: [
      'Structured progress reviews',
      'Training volume and intensity refined over time',
      'Nutrition adjusted from real check-in data',
      'Clear next actions after every review',
    ],
    visual: 'progress',
  },
  {
    id: 'life',
    number: '05',
    excuse: 'Life gets in the way',
    solutionTitle: 'A plan that bends without breaking',
    solutionBody:
      'Travel, work spikes and family weeks are expected — not treated as failure. The programme adapts so you stay in the system instead of falling off and starting over.',
    bullets: [
      'Adaptive weekly structures for busy periods',
      'Travel and disrupted-week protocols',
      'Priorities reordered without losing the goal',
      'Return paths that resume momentum quickly',
    ],
    visual: 'flexibility',
  },
  {
    id: 'tried-before',
    number: '06',
    excuse: "I've tried before",
    solutionTitle: 'A system built for the long game',
    solutionBody:
      'Previous attempts usually fail from vague plans or no oversight. ØVERR1DE replaces that with individualised programming, ongoing review and a coaching relationship designed to outlast a short burst of motivation.',
    bullets: [
      'Individualised programming from your starting point',
      'Ongoing adjustments as your physique evolves',
      'Direct coaching instead of another template plan',
      'A path through shred, build and refine — not a 6-week fad',
    ],
    visual: 'restart',
  },
] as const;
