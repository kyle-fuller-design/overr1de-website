# ØVERR1DE website

Complete rebuild of [overr1de.com](https://overr1de.com) — Astro, Tailwind CSS, TypeScript, Netlify.

## Foundations

- [`BRAND.md`](./BRAND.md)
- [`DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md)
- [`PROJECT_PLAN.md`](./PROJECT_PLAN.md)

## Develop

```bash
npm install
npm run dev
```

Local preview defaults to `http://127.0.0.1:4321/`.

| Command | Action |
|---|---|
| `npm run dev` | Start local development server |
| `npm run build` | Build static site to `./dist/` |
| `npm run preview` | Preview production build |

## Notes

- `/reference` is a local audit library only — gitignored and Netlify-ignored. Promote approved assets into `src/assets` or `public`.
- Site ships with `noindex` / `robots.txt` Disallow until launch approval.
- Temporary hero video: `public/media/hero-temp.mp4` (compressed from existing coaching footage). Replace with professional hero media when ready.
- Temporary logo: `src/assets/brand/overr1de-logo-long.png`. Swap for vector assets when supplied.
- Display font: Archivo Variable (expanded). Ready to swap for Monument Extended via `--font-display-family`.
- Coaching team in data: Kyle Fuller and James Fleming.

## Current milestone

Global navigation + animated homepage hero. Remaining homepage sections not yet built.
