export type NavLink = {
  label: string;
  href: string;
};

/**
 * Team / coaches destination — keep defined for easy reinstatement.
 * Set `teamNavEnabled` to true when the dedicated team page is ready
 * (professional photography + approved biographies).
 */
export const teamNavLink = {
  label: 'The Team',
  href: '/coaches',
} as const satisfies NavLink;

export const teamNavEnabled = false;

export const primaryNav: NavLink[] = [
  { label: 'Coaching', href: '/online-coaching' },
  { label: 'Results', href: '/results' },
  { label: 'Shred Calculator', href: '/shred-calculator' },
  ...(teamNavEnabled ? [teamNavLink] : []),
];

export const applyCta = {
  label: 'Apply Now',
  href: '/apply',
} as const;
