/**
 * Internal path helpers for Astro `trailingSlash: 'always'`.
 * Root stays `/`. Asset / file paths with extensions are left unchanged.
 */

const FILE_EXT = /\.[a-z0-9]+$/i;

/** Ensure an internal path ends with `/` (unless it looks like a file). */
export function withTrailingSlash(path: string): string {
  if (!path || path === '/') return '/';
  if (/^https?:\/\//i.test(path) || path.startsWith('mailto:') || path.startsWith('tel:')) {
    return path;
  }

  const hashIndex = path.indexOf('#');
  const queryIndex = path.indexOf('?');
  let pathname = path;
  let suffix = '';

  if (hashIndex >= 0) {
    suffix = path.slice(hashIndex);
    pathname = path.slice(0, hashIndex);
  } else if (queryIndex >= 0) {
    suffix = path.slice(queryIndex);
    pathname = path.slice(0, queryIndex);
  }

  if (!pathname || pathname === '/') {
    return `/${suffix}`;
  }

  if (FILE_EXT.test(pathname.split('/').pop() || '')) {
    return `${pathname}${suffix}`;
  }

  const normalized = pathname.endsWith('/') ? pathname : `${pathname}/`;
  return `${normalized}${suffix}`;
}

/** Canonical absolute URL for a pathname on the site origin. */
export function canonicalUrl(siteOrigin: string, pathname: string): string {
  return new URL(withTrailingSlash(pathname), siteOrigin).toString();
}
