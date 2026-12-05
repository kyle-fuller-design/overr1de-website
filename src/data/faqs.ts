/**
 * Homepage FAQ drafts for review.
 * Answers stay high-level — no pricing, commitments, guarantees or unverified service detail.
 */

export type FaqItem = {
  id: string;
  question: string;
  /** Draft answer — always shown with a review marker in the UI */
  answer: string;
  status: 'draft-for-review';
};

export const faqs: readonly FaqItem[] = [
  {
    id: 'suitability',
    question: 'Is ØVERR1DE coaching right for me?',
    answer:
      'ØVERR1DE is built for ambitious individuals who want structured physique development — whether you are beginning a transformation or refining an already advanced physique. Suitability is assessed through the application process so both sides can confirm fit before coaching begins.',
    status: 'draft-for-review',
  },
  {
    id: 'experience',
    question: 'Do I need previous training experience?',
    answer:
      'No. Clients join with a range of training backgrounds. Programming and coaching support are individualised to your current experience, schedule and goals rather than assuming a single starting level.',
    status: 'draft-for-review',
  },
  {
    id: 'online-how',
    question: 'How does online coaching work?',
    answer:
      'Coaching is delivered remotely through a structured process covering training, nutrition guidance, progress review and ongoing communication with your coach. Exact tools and check-in cadence are confirmed once you are accepted onto the programme.',
    status: 'draft-for-review',
  },
  {
    id: 'timelines',
    question: 'How long does a transformation typically take?',
    answer:
      'Timelines vary by starting point, goal and consistency. Some clients focus on an initial transformation phase; others continue into longer-term build and refine work. Your coach will outline a realistic path based on your individual situation — there is no single fixed duration that applies to everyone.',
    status: 'draft-for-review',
  },
  {
    id: 'application',
    question: 'What happens after I apply?',
    answer:
      'Submit the application form with accurate details about your goals and current situation. The team reviews applications to assess fit. If there is alignment, you will be contacted about next steps. Applying does not guarantee a coaching place.',
    status: 'draft-for-review',
  },
] as const;
