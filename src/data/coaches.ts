/**
 * Team data for homepage + profile shells.
 * Only include copy verified from approved sources.
 * Do not publish Francis or other former-coach photography.
 */

import kylePortrait from '../assets/home/coaches/kyle-fuller.jpg';

export type Coach = {
  slug: string;
  name: string;
  role: string;
  /** Short intro — placeholder when a cleared bio is not available */
  intro: string;
  introStatus: 'approved-summary' | 'pending-approval';
  portraitStatus: 'approved' | 'pending-approval';
  portraitSrc?: string;
  portraitAlt?: string;
  portraitNote?: string;
};

export const coaches: readonly Coach[] = [
  {
    slug: 'kyle-fuller',
    name: 'Kyle Fuller',
    role: 'Physique Coach',
    intro:
      'Physique transformation specialist helping driven individuals build elite physiques.',
    introStatus: 'approved-summary',
    portraitStatus: 'approved',
    portraitSrc: kylePortrait.src,
    portraitAlt: 'Kyle Fuller, physique coach at ØVERR1DE',
  },
  {
    slug: 'james-fleming',
    name: 'James Fleming',
    role: 'Physique Coach',
    intro: 'Introductory biography pending approval.',
    introStatus: 'pending-approval',
    portraitStatus: 'pending-approval',
    portraitNote:
      'No cleared James Fleming coach portrait in the reference library yet. Live site still shows Francis — not used here.',
  },
] as const;
