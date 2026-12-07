/**
 * Homepage FAQ — addresses common objections before applying for coaching.
 */

export type FaqItem = {
  id: string;
  question: string;
  answer: string;
};

export const faqs: readonly FaqItem[] = [
  {
    id: 'suitability',
    question: 'Is ØVERR1DE coaching right for me?',
    answer:
      'Whether you want to lose body fat, build muscle or take your physique to the next level, we tailor our approach to your starting point, lifestyle and goals.',
  },
  {
    id: 'experience',
    question: 'Do I need previous training experience?',
    answer:
      'No. We work with individuals of varying experience levels, from those beginning their fitness journey to experienced lifters looking to elevate their physique.',
  },
  {
    id: 'online-how',
    question: 'How does online coaching work?',
    answer:
      "You'll receive personalised training and nutrition plans, ongoing support and regular check-ins. We monitor your progress and adapt your plan as you develop.",
  },
  {
    id: 'nutrition',
    question: 'Do I need to follow a strict diet?',
    answer:
      'No. Your nutrition is structured around your goals, food preferences and lifestyle, making it easier to stay consistent without unnecessary restrictions.',
  },
  {
    id: 'time-commitment',
    question: 'How much time do I need to commit?',
    answer:
      "Your training is built around your schedule. We'll establish a realistic approach that fits your lifestyle while supporting your goals.",
  },
  {
    id: 'results-timeline',
    question: 'How long will it take to see results?',
    answer:
      "This depends on your starting point, goals and consistency. We'll establish realistic expectations and a clear direction from the outset.",
  },
  {
    id: 'cost',
    question: 'How much does coaching cost?',
    answer:
      'Coaching options depend on your goals and the level of support you require. Apply to discuss the most suitable option for you.',
  },
  {
    id: 'application',
    question: 'What happens after I apply?',
    answer:
      "We'll review your application, discuss your goals and establish whether we're the right fit for each other. There's no obligation to get started.",
  },
] as const;
