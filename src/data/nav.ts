export type NavLink = {
  label: string;
  href: string;
};

/**
 * Launch primary navigation — four core destinations.
 * Dedicated `/coaches` page is preserved but unpublished until photography is ready.
 * Reinstate via a Coaches link when that page ships.
 */
export const primaryNav: NavLink[] = [
  { label: 'Home', href: '/' },
  { label: 'Results', href: '/results/' },
  { label: 'Shred Calculator', href: '/shred-calculator/' },
];

export const applyCta = {
  label: 'Apply Now',
  href: '/apply/',
} as const;
