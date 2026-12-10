import { describe, expect, it } from 'vitest';
import { canonicalUrl, withTrailingSlash } from './paths';

describe('withTrailingSlash', () => {
  it('keeps root as /', () => {
    expect(withTrailingSlash('/')).toBe('/');
    expect(withTrailingSlash('')).toBe('/');
  });

  it('appends a trailing slash to page paths', () => {
    expect(withTrailingSlash('/shred-calculator')).toBe('/shred-calculator/');
    expect(withTrailingSlash('/apply/')).toBe('/apply/');
    expect(withTrailingSlash('/coaches/kyle-fuller')).toBe('/coaches/kyle-fuller/');
  });

  it('leaves asset paths unchanged', () => {
    expect(withTrailingSlash('/favicon.png')).toBe('/favicon.png');
    expect(withTrailingSlash('/sitemap.xml')).toBe('/sitemap.xml');
  });

  it('preserves hash and query', () => {
    expect(withTrailingSlash('/results#gallery')).toBe('/results/#gallery');
    expect(withTrailingSlash('/apply?ref=1')).toBe('/apply/?ref=1');
  });
});

describe('canonicalUrl', () => {
  it('builds absolute trailing-slash URLs', () => {
    expect(canonicalUrl('https://overr1de.com', '/shred-calculator')).toBe(
      'https://overr1de.com/shred-calculator/',
    );
    expect(canonicalUrl('https://overr1de.com', '/')).toBe('https://overr1de.com/');
  });
});
