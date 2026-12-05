import { applyCta, primaryNav } from './nav';

export const footerNav = [
  ...primaryNav,
  { label: applyCta.label, href: applyCta.href },
] as const;

export const legalLinks = [
  { label: 'Privacy Policy', href: '/privacy' },
  { label: 'Terms & Conditions', href: '/terms' },
] as const;

/**
 * No public ØVERR1DE contact channel has been approved for the rebuild yet.
 * Do not publish legacy BODYGEEK socials or unverified email addresses.
 */
export const contact = {
  status: 'pending-approval' as const,
  label: 'Contact details pending approval',
  applyHref: applyCta.href,
  applyLabel: 'Start your transformation',
};
