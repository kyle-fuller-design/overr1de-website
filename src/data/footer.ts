import { applyCta, primaryNav } from './nav';

export const footerNav = [
  ...primaryNav,
  { label: applyCta.label, href: applyCta.href },
] as const;

export const legalLinks = [
  { label: 'Privacy Policy', href: '/privacy/' },
  { label: 'Terms & Conditions', href: '/terms/' },
] as const;

export type SocialNetwork = 'facebook' | 'instagram' | 'tiktok';

export type SocialProfile = {
  id: SocialNetwork;
  label: string;
  /** Confirmed public URL only — null keeps the icon non-interactive. */
  href: string | null;
};

/**
 * Confirmed public ØVERR1DE social profiles only.
 * Leave `href` null until official handles are approved — never publish
 * fabricated or legacy BODYGEEK links.
 */
export const socialProfiles: readonly SocialProfile[] = [
  { id: 'facebook', label: 'Facebook', href: null },
  { id: 'instagram', label: 'Instagram', href: null },
  { id: 'tiktok', label: 'TikTok', href: null },
] as const;

/** @deprecated Prefer `socialProfiles`. */
export const socialLinks = [] as const;

/** @deprecated Removed from the live footer; kept for archive component compatibility. */
export const footerTagline = 'Premium online physique coaching.';

/** @deprecated Removed from the live footer; kept for archive component compatibility. */
export const contact = {
  status: 'pending-approval' as const,
  label: 'Contact details pending approval',
  applyHref: applyCta.href,
  applyLabel: 'Start your transformation',
};
