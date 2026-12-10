// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import react from '@astrojs/react';

// https://astro.build/config
export default defineConfig({
  site: 'https://overr1de.com',
  // Allow both `/shred-calculator` and `/shred-calculator/` without host redirects.
  // Prefer trailing-slash hrefs in nav/sitemap; do not 404 the bare path.
  trailingSlash: 'ignore',
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
  },
});
