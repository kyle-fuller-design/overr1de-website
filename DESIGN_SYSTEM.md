# ØVERR1DE — Design System

Visual and interaction rules for the Astro + Tailwind rebuild.  
Companion to `BRAND.md`. Implement tokens in code before building pages.

---

## 1. Design principles

1. **Brand first** — ØVERR1DE and the tagline must read as hero-level signals, not nav afterthoughts.
2. **One composition** — the first viewport is a single cinematic composition, not a dashboard of widgets.
3. **Restraint** — bold type and photography; quiet chrome.
4. **Editorial clarity** — one job per section; one headline; short support copy.
5. **Authentic media** — real coaching photography over abstract decoration.
6. **Motion with purpose** — 2–3 intentional motions on key surfaces; never noise.
7. **No card default** — cards only when they contain a genuine interaction or selectable choice.

---

## 2. Colour tokens

Map these 1:1 into CSS variables and Tailwind theme keys.

```css
:root {
  --color-obsidian: #08090B;
  --color-graphite: #181B1E;
  --color-white: #FFFFFF;
  --color-ice: #59FFFC;
  --color-silver: #B8C0C7;
  --color-glacier: #E7EEEF;

  --color-bg: var(--color-obsidian);
  --color-bg-elevated: var(--color-graphite);
  --color-bg-light: var(--color-glacier);
  --color-fg: var(--color-white);
  --color-fg-muted: var(--color-silver);
  --color-fg-on-light: var(--color-obsidian);
  --color-accent: var(--color-ice);
  --color-border: color-mix(in srgb, var(--color-silver) 28%, transparent);
}
```

### Usage guidance

| Context | Treatment |
|---|---|
| Dark sections | Obsidian or Graphite ground; White / Silver type |
| Light sections | Glacier or White ground; Obsidian type; Silver secondary |
| Accent | Ice teal for hover/focus feedback, header Apply Now, functional UI, rare brand punctuation — not default marketing CTA fills |
| Dividers | Hairline Silver at low opacity — not heavy borders |

**Forbidden:** pink, green, gold, purple, multi-colour gradients, neon glow stacks, metallic chrome textures.

---

## 3. Typography

### Families

| Role | Preferred | Temporary development |
|---|---|---|
| Display | Monument Extended — Bold / Ultrabold | **Archivo Variable** (weight + width axes) |
| UI / body | Inter | **Inter Variable** |

Structure font loading so Monument Extended can replace Archivo via a single token / `@font-face` swap later:

```css
--font-display: "Monument Extended", "Archivo Variable", "Archivo", system-ui, sans-serif;
--font-body: "Inter Variable", "Inter", system-ui, sans-serif;
```

Do **not** introduce additional families. Keep Archivo + Inter only.

### Hierarchy (utilities in `src/styles/global.css`)

Reserve maximum extended weight for brand moments. Use refined Archivo for other section titles, and Inter for functional UI headings.

| Utility | Family | Axes (approx.) | Case | Use |
|---|---|---|---|---|
| `.font-display-hero` | Archivo | `wght` 900 / `wdth` 125 | Uppercase | Hero headline |
| `.font-display` | Archivo | `wght` 800 / `wdth` 112 | Uppercase | Brand statements: **OUTLIER.**, **SHRED. BUILD. REFINE.**, Final CTA **OUTLIERS DON'T SETTLE.** |
| Brand marquee | Archivo | `wght` ~650 / `wdth` ~106 | Uppercase + `0.08em` tracking | Ice Teal band; Obsidian type; `/` separators (logo-adjacent); ~30% shorter than promotional banners |
| `.font-display-section` | Archivo | `wght` 650 / `wdth` 104 | Uppercase | Other major section headings (e.g. Every Detail, Expertise Behind, Your Questions, Beyond Weight Loss) |
| `.font-functional` | Inter | `wght` ~550 | **Sentence case** | Coaching experience accordion titles, FAQ questions, smaller functional subheads |
| Body / UI | Inter | `wght` 400 (labels/buttons 500–600) | Sentence case (labels may be uppercase) | Paragraphs, nav, forms, CTAs |

**Refinement, not minimalism** — section headings stay athletic and uppercase; they are simply less extended/heavy than brand statements. Avoid thin (≤300) display weights.

### Scale (fluid)

Use clamp-based steps; tune during implementation.

| Token | Approx. use | Notes |
|---|---|---|
| `display-xl` | Hero headline | `.font-display-hero` |
| `display-lg` | Brand statements (Outlier, Final CTA, method phases) | `.font-display` / hero |
| `display-md` | Major section headings | `.font-display-section` |
| `title` / functional | Accordion & FAQ titles | `.font-functional` |
| `body` | Paragraphs | Inter 400, line-height **1.65–1.7** |
| `body-sm` | Meta, captions, legal | Readable; avoid ≤0.6875rem for meaningful copy |
| `label` | Nav, buttons, overlines | Inter medium; wider tracking sparingly |

### Contrast & readability

- Body on dark: target roughly `white/72–75` for supporting copy (not ≤55 for long text).
- Body on light: target roughly `obsidian/68–75` for secondary paragraphs.
- Prefer comfortable line-height over tight stacking on body and FAQ answers.
- Optical alignment over mechanical centering when type sits over photography.
- Responsive type must remain readable on small screens; reduce size before collapsing letter-spacing to illegibility.

### Rules

- Brand moments only: maximum width + weight Archivo.
- Section headings: refined Archivo (`.font-display-section`), still uppercase.
- Functional headings: Inter sentence case (`.font-functional`) — not Archivo, not all-caps.
- Body, nav, forms, buttons: Inter — never Archivo for long paragraphs.
- Avoid all-caps body copy.

---

## 4. Spacing & layout

### Spacing scale

Base unit `4px`. Prefer Tailwind spacing with a small custom extension if needed:

`1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48`

### Layout

| Token | Value | Use |
|---|---|---|
| Max content | `1200–1280px` | Standard sections |
| Max editorial | `720–800px` | Long-form / philosophy measure |
| Gutter mobile | `20–24px` | Side padding |
| Gutter desktop | `40–64px` | Side padding |
| Section Y | `96–160px` desktop / `64–96px` mobile | Vertical rhythm |

### Composition

- Full-bleed hero visual plane by default (edge-to-edge photography or cinematic field).
- Hero budget: brand, one headline, one supporting sentence, one CTA group, one dominant visual.
- Alternate dark / light sections for rhythm; avoid identical stacked templates.
- Occasional asymmetric layouts (text/media offset) — intentional, not chaotic.
- Generous whitespace is a feature.

---

## 5. Imagery & media

- Prefer authentic, cinematic coaching / physique photography.
- Transformations: honest pairs or sequences — no fabricated results.
- Do not overlay floating badges, promo chips or stickers on hero media.
- Soft vignette / grade OK if subtle and brand-consistent; no neon overlays.
- Optimise with Astro/`sharp`/`Image`: modern formats, responsive `srcset`, lazy-load below fold.
- Video: muted, optional, never autoplay with sound; provide reduced-motion fallback (static poster).

Promote **only approved** files from `/reference/media` into `src/assets` or `public`. Never commit the full reference dump.

---

## 6. Surfaces & effects

| Effect | When |
|---|---|
| Frosted glass | Sparse — sticky nav, rare overlays; keep blur subtle |
| Borders | Hairline, low-contrast; avoid heavy rounded card chrome |
| Shadows | Minimal or none; depth via colour blocking |
| Radius | Small and consistent if used (e.g. buttons). Prefer sharper editorial geometry over pill-heavy UI |
| Gradients | Avoid as primary decoration; flat brand colours first |

---

## 7. Components (principles only)

Build few, reusable primitives:

- `SiteHeader` / `SiteFooter`
- `Button` (surface-aware marketing CTAs — see below)
- `Container` / `Section`
- `RotatingWord` (hero)
- `MediaFrame` (image/video with consistent crop/aspect helpers)
- Later: `Accordion` (FAQ), `Testimonial` (only with real quotes), `CoachCard` (profile teaser — avoid card chrome unless interactive)

### Buttons

Marketing CTAs use black/white foundations; Ice Teal is reserved for hover, accents, and exceptions.

| Variant | Surface | Default | Hover |
|---|---|---|---|
| `primary` | Dark (Obsidian) | White fill + border; Obsidian label/arrow | Ice Teal fill + border; Obsidian label/arrow |
| `secondary` | Dark | Transparent; white label; subtle grey border | Transparent; Ice Teal label + border |
| `primaryLight` | Light (Ivory / white / Glacier) | Obsidian fill + border; white label/arrow | Ice Teal fill + border; Obsidian label/arrow |
| `outline` | Light | Transparent; Obsidian label + border | Obsidian fill; white label/arrow |
| `onIce` | Ice Teal band (Final CTA) | Obsidian fill + border; Ice Teal label/arrow | Transparent; Obsidian label + border |
| `ghost` | Dark | Text only; white → Ice Teal |

**Exceptions (keep Ice Teal fill via `.btn-ice-fill`):**

- Global header **Apply Now** (desktop + mobile menu) — recognisable nav primary
- Functional UI: apply Continue/Submit, calculator CTAs/progress, selected answers, FAQ interactive states

Do not hardcode Ice fills on marketing section CTAs when a `Button` variant applies.

- Dimensions, radius, type, letter-spacing, and arrows stay shared across variants.
- Colour transitions: ~150–200ms; arrow nudge on hover/focus without layout shift.
- Focus: visible ring (Ice on dark/primary; Obsidian on light outline / onIce); never remove focus styles.

### Navigation

- Minimal links; clear Apply CTA.
- Desktop links use the animated underline interaction (§8).
- Mobile: accessible disclosure; trap focus when open; Esc to close.
- Brand mark left; links right (desktop).

---

## 8. Motion & hover interactions

Tokens live in `src/styles/tokens.css`. Shared utilities live in `src/styles/global.css`.

| Token | Value | Use |
|---|---|---|
| `--ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | Default interaction easing |
| `--duration-fast` | `200ms` | Small colour shifts |
| `--duration-hover` | `280ms` | Standard hover (nav, arrows, lifts) |
| `--duration-med` | `350ms` | Primary colour-sweep, media zoom |
| `--interact-lift` | `-3px` | Clickable card lift |
| `--interact-arrow` | `3px` | CTA arrow nudge |
| `--interact-media-zoom` | `1.015` (~1.5%) | Clickable photography |

### Hover interaction rules

Apply **only** to genuinely interactive elements (`a`, `button`, or other controls). Do not decorate static text, non-linked images, or decorative chrome.

| Element | Interaction | Utility / implementation | Do not |
|---|---|---|---|
| **Marketing primary CTAs** | Colour swap to Ice Teal fill (dark: from white; light: from Obsidian); Obsidian label on Ice | `Button` `primary` / `primaryLight` | Ice-as-default fill on marketing sections; lift, scale, glow |
| **Marketing secondary CTAs** | Dark: Ice text + border only (stay transparent). Light: fill to Obsidian with white label | `Button` `secondary` / `outline` | Treating secondary like primary; Ice fill on light secondary |
| **Header Apply / functional Ice CTAs** | Directional white colour-sweep; label stays Obsidian | `.btn-ice-fill` (+ `__label`) on header Apply Now and apply/calculator controls | Using Ice fill for general marketing primaries |
| **Final CTA on Ice** | Obsidian fill → transparent; Ice label → Obsidian | `Button` `onIce` | Ice fill button on the Ice band |
| **CTA arrow icons** | Translate `3px` right on parent hover / `:focus-visible` | `.btn-arrow` inside the control | Bounce, rotate, or independent hover targets |
| **Navigation links** | Subtle underline scales in from the left; colour may strengthen | `.nav-link` on desktop header links | Heavy bars, glow, or letter-spacing jumps |
| **Clickable coach profile cards** | Restrained `3px` upward translation | `.interact-lift` wrapping the whole card link | Shadows, large lifts, or card chrome for non-links |
| **Clickable photography** | Image zooms ≤ **1–2%** inside an overflow clip | `.media-zoom` on the media frame | Zoom on the interactive **Outlier** transformation stack; zoom on non-linked photos |

### Focus & reduced motion

- Mirror hover affordances on `:focus-visible` where the control is keyboard-reachable.
- Keep the global `:focus-visible` Ice ring (`outline: 2px solid var(--color-accent)`).
- Under `prefers-reduced-motion: reduce`: disable transforms / sweeps; prefer instant colour or opacity swaps; stop loops (e.g. rotating headline word → static).

### Section / ambient motion (non-hover)

| Motion | Intent |
|---|---|
| Hero rotating word | Smooth crossfade or vertical wipe; calm pacing (~3–4s) |
| Nav / reveal | Subtle opacity/translate on scroll or load |

**Forbidden motion:** excessive shadows, bouncing, glowing blooms, exaggerated scaling (>2% on media; any scale/lift on marketing or Ice CTAs).

---

## 9. Iconography

- Minimal, consistent stroke set only when meaning needs it.
- Prefer no icons in hero and philosophy sections.
- Do not use emoji as UI.

---

## 10. Accessibility

- Semantic landmarks (`header`, `nav`, `main`, `footer`).
- Colour contrast: white on obsidian / obsidian on glacier meet WCAG AA for text.
- Ice teal on obsidian: verify button label contrast; darken text on teal fills if needed (e.g. obsidian label on ice button).
- Keyboard operable menus, accordions, form controls.
- Meaningful `alt` on content images; empty `alt` for pure decoration.

---

## 11. Anti-patterns (explicit ban list)

- Generic AI website kits (purple gradients, cream-serif terracotta, newspaper broadsheet kits)
- Excessive cards and rounded containers
- Neon lighting / glowing borders
- Excessive gradients or metallic textures
- Repetitive section templates
- Unnecessary icon rows and pill clusters
- Conventional bodybuilding “hardcore” cliché layouts
- Software dashboard aesthetics
- Fabricated testimonials, stats, qualifications or results
- Inset / side-panel / collage hero treatments as the default

---

## 12. Implementation note

Centralise tokens in:

- `src/styles/tokens.css` (CSS variables)
- `tailwind.config.ts` (theme extension mapping to those variables)

Components consume tokens — no hard-coded one-off hex values in page files.
