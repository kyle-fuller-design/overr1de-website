/**
 * Coach profiles for /coaches and related surfaces.
 * Only publish verified facts and approved photography.
 * Do not publish Francis or other former-coach photography.
 */

import type { ImageMetadata } from 'astro';
import kylePortrait from '../assets/coaches/kyle-portrait.jpg';
import kyleBefore from '../assets/coaches/kyle-before.jpg';
import kyleAfter from '../assets/coaches/kyle-after.jpg';
import kylePhysique from '../assets/coaches/kyle-physique.jpg';
import kyleCoaching from '../assets/coaches/kyle-coaching.jpg';

export type Coach = {
  slug: string;
  name: string;
  role: string;
  /** Short intro — placeholder when a cleared bio is not available */
  intro: string;
  introStatus: 'approved-summary' | 'pending-approval';
  portraitStatus: 'approved' | 'pending-approval';
  portraitSrc?: ImageMetadata;
  portraitAlt?: string;
  portraitNote?: string;
};

export type CoachPageContent = {
  slug: string;
  name: string;
  role: string;
  eyebrow: string;
  lead: string;
  story: readonly string[];
  philosophyHeading: string;
  philosophy: string;
  philosophyStatus: 'draft' | 'pending-approval';
  highlights?: readonly string[];
  photos: {
    portrait?: { src: ImageMetadata; alt: string };
    before?: { src: ImageMetadata; alt: string };
    after?: { src: ImageMetadata; alt: string };
    lifestyle?: { src: ImageMetadata; alt: string };
    coaching?: { src: ImageMetadata; alt: string };
  };
  photosPendingNote?: string;
};

export const coaches: readonly Coach[] = [
  {
    slug: 'kyle-fuller',
    name: 'Kyle Fuller',
    role: 'Founder & Physique Coach',
    intro:
      'Physique transformation specialist helping driven individuals build elite physiques.',
    introStatus: 'approved-summary',
    portraitStatus: 'approved',
    portraitSrc: kylePortrait,
    portraitAlt: 'Kyle Fuller, founder and physique coach at ØVERR1DE',
  },
  {
    slug: 'james-fleming',
    name: 'James Fleming',
    role: 'Physique Coach',
    intro:
      'Competitive bodybuilding background with Mr World and Mr Universe Pro titles — bringing elite physique standards to ØVERR1DE coaching.',
    introStatus: 'approved-summary',
    portraitStatus: 'pending-approval',
    portraitNote:
      'No cleared James Fleming coach portrait in the asset library yet. Francis photography must not be used. Transformation files labelled “james” appear to be Kyle’s early progress composites — not used here.',
  },
] as const;

export const coachesPageIntro = {
  eyebrow: 'The people behind ØVERR1DE',
  heading: 'MEET YOUR COACHES.',
  body: 'ØVERR1DE is led by coaches who hold themselves to the same standard they ask of every client — ambitious, experienced and uncompromising about how physiques are built.',
} as const;

export const coachesPagePhilosophy = {
  eyebrow: 'Our philosophy',
  headingLines: ["OUTLIERS", "DON'T SETTLE."] as const,
  body: [
    'Every coaching relationship is individual. We diagnose the physique in front of us, then build the plan around the person — not a template.',
    'High standards, direct accountability and sustainable progress sit at the centre of how we work. Progress is measured honestly. Adjustments are continuous. Settling is not part of the process.',
  ] as const,
} as const;

export const coachProfiles: readonly CoachPageContent[] = [
  {
    slug: 'kyle-fuller',
    name: 'Kyle Fuller',
    role: 'Founder & Online Physique Coach',
    eyebrow: 'Founder',
    lead: 'Kyle built ØVERR1DE from his own transformation — proof that ambition, structure and accountability can rewrite what a physique becomes.',
    story: [
      'Kyle has lost over five stone through his own physique journey. That experience is not a footnote — it is the foundation of how he coaches.',
      'Living the process himself shaped a deep understanding of fat loss, muscle development and the discipline required when progress feels slow. He knows what it takes to change, because he has done it.',
      'Today he coaches ambitious individuals who want more than short-term weight loss: clearer structure, honest feedback and a physique built with intention.',
    ],
    philosophyHeading: 'How Kyle coaches',
    philosophy:
      'Kyle’s approach is personal and exacting. He meets clients where they are, then holds a clear standard for training, nutrition and follow-through — informed by lived experience rather than theory alone.',
    philosophyStatus: 'draft',
    photos: {
      portrait: {
        src: kylePortrait,
        alt: 'Kyle Fuller, founder and physique coach at ØVERR1DE',
      },
      before: {
        src: kyleBefore,
        alt: 'Kyle Fuller before his physique transformation',
      },
      after: {
        src: kyleAfter,
        alt: 'Kyle Fuller after his physique transformation',
      },
      lifestyle: {
        src: kylePhysique,
        alt: 'Kyle Fuller holding dumbbells in a studio setting',
      },
      coaching: {
        src: kyleCoaching,
        alt: 'Kyle Fuller with a client in a coaching session',
      },
    },
  },
  {
    slug: 'james-fleming',
    name: 'James Fleming',
    role: 'Physique Coach',
    eyebrow: 'Physique Coach',
    lead: 'James brings competitive bodybuilding experience and elite physique standards into every coaching relationship at ØVERR1DE.',
    story: [
      'James’s background is rooted in competitive bodybuilding — years spent refining stage-ready physiques under the highest level of scrutiny.',
      'His achievements include Mr World and Mr Universe Pro titles, reflecting a depth of experience in muscle development, conditioning and the details that separate good physiques from exceptional ones.',
      'At ØVERR1DE, that competitive lens informs how he coaches clients who want precision, structure and a higher standard of physique development.',
    ],
    philosophyHeading: 'How James coaches',
    philosophy:
      'Individual coaching philosophy copy for James is pending approval. Until then, this section reflects only verified competitive background and titles.',
    philosophyStatus: 'pending-approval',
    highlights: ['Mr World', 'Mr Universe Pro', 'Competitive bodybuilding'],
    photos: {},
    photosPendingNote:
      'Cleared James Fleming coach photography is not yet available in the asset library. Do not use Francis imagery or mislabelled transformation files.',
  },
];
