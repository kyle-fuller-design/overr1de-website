# ØVERR1DE — Project Plan

Complete rebuild on Astro + Tailwind + TypeScript, deployed via Netlify.  
Live site `overr1de.com` remains untouched until cutover is explicitly approved.

---

## 1. Goals

- Establish a premium, editorial marketing site for ØVERR1DE.
- Static-first architecture with interactive islands only where needed.
- New sitemap, messaging and UX — **not** a WordPress migration.
- Use `/reference` as a private asset/content library only.
- First visual milestone after foundation approval: **global navigation + animated homepage hero**.

---

## 2. Technical stack

| Layer | Choice |
|---|---|
| Framework | Astro (static-first) |
| Styling | Tailwind CSS + central design tokens |
| Language | TypeScript |
| Hosting | Netlify |
| Repo | GitHub |
| Forms (later) | Bespoke multi-step Apply flow; CRM/backend TBD |
| CMS / DB / payments | **Out of scope** for this phase |

### Non-goals (this phase)

- Custom CRM, database, CMS
- Payment integrations
- Legacy GHL / Stripe / FastPayDirect reuse
- Member portals or auth
- Production indexing before launch approval

---

## 3. Proposed Astro project structure

```text
overr1de-website/
├── BRAND.md
├── DESIGN_SYSTEM.md
├── PROJECT_PLAN.md
├── README.md
├── .gitignore                 # includes /reference/, local env, dist
├── .netlifyignore             # exclude /reference from deploy
├── astro.config.mjs
├── tailwind.config.ts
├── tsconfig.json
├── public/
│   ├── favicon.svg            # approved mark only
│   ├── robots.txt             # Disallow: / until launch approval
│   └── images/                # only promoted, approved static assets
├── src/
│   ├── assets/                # imported images/fonts (approved only)
│   │   ├── brand/
│   │   ├── coaches/
│   │   ├── transformations/
│   │   └── fonts/             # Archivo now; Monument Extended later
│   ├── components/
│   │   ├── layout/
│   │   │   ├── SiteHeader.astro
│   │   │   ├── SiteFooter.astro
│   │   │   └── BaseLayout.astro
│   │   ├── ui/
│   │   │   ├── Button.astro
│   │   │   ├── Container.astro
│   │   │   └── Section.astro
│   │   └── home/
│   │       ├── Hero.astro
│   │       └── RotatingWord.tsx   # client island if needed
│   ├── content/               # optional Astro content collections later
│   ├── data/                  # typed site copy, nav, FAQ stubs
│   ├── styles/
│   │   ├── tokens.css
│   │   └── global.css
│   └── pages/
│       ├── index.astro
│       ├── online-coaching.astro
│       ├── results.astro
│       ├── coaches/
│       │   ├── index.astro
│       │   └── [slug].astro
│       ├── about.astro
│       ├── apply.astro
│       ├── contact.astro
│       ├── privacy.astro
│       ├── terms.astro
│       └── cookies.astro
├── reference/                 # LOCAL ONLY — gitignored, never deployed
└── netlify.toml
```

Interactive components (`RotatingWord`, future multi-step form) ship as selective client islands (`client:visible` / `client:load` as appropriate). Everything else stays static Astro.

---

## 4. Provisional sitemap

| Route | Page | Priority |
|---|---|---|
| `/` | Home | P0 — first build |
| `/online-coaching` | Online Coaching | P1 |
| `/results` | Client Results | P1 |
| `/coaches` | Meet the Coaches | P1 |
| `/coaches/[slug]` | Individual coach profiles | P1 |
| `/about` | About ØVERR1DE | P2 |
| `/apply` | Apply for Coaching | P1 (structure first; full form later) |
| `/contact` | Contact | P2 |
| `/privacy` | Privacy Policy | P2 |
| `/terms` | Terms and Conditions | P2 |
| `/cookies` | Cookie Policy | P2 |

Sitemap remains provisional until you approve refinements.

### Provisional homepage sections

1. Navigation + cinematic hero  
2. Client transformations / social proof  
3. The Outlier Philosophy  
4. The ØVERR1DE Method — Shred. Build. Refine.  
5. The coaching experience  
6. Meet the coaches  
7. Client testimonials  
8. FAQs  
9. Final application CTA  
10. Footer  

Sections without approved content (testimonials, FAQs, extended bios) ship as **structured placeholders** or are deferred — never fabricated.

---

## 5. Development phases

### Phase 0 — Foundations *(this deliverable)*
- [x] Audit / reference extraction complete
- [x] `BRAND.md`
- [x] `DESIGN_SYSTEM.md`
- [x] `PROJECT_PLAN.md`
- [ ] Your approval of foundations + open decisions

### Phase 1 — Scaffold + design tokens
- Initialise Astro + Tailwind + TypeScript
- Wire tokens, fonts (Archivo + Inter), BaseLayout
- `robots.txt` noindex; Netlify preview config
- GitHub repo + Netlify (preview deploys only)
- Harden `.gitignore` / `.netlifyignore` for `/reference`

### Phase 2 — First visual milestone
- Global navigation
- Animated homepage hero (rotating word + CTAs + cinematic field)
- Responsive + reduced-motion behaviour
- Review on desktop / tablet / mobile

### Phase 3 — Homepage body (content-gated)
- Build remaining homepage sections as approved copy/media arrive
- Defer testimonials / FAQ / detailed coach claims until provided

### Phase 4 — Core marketing pages
- Online Coaching, Results, Coaches (+ profiles), About, Contact
- Legal pages rewritten for ØVERR1DE

### Phase 5 — Apply experience
- Bespoke multi-step application UI
- Backend / CRM integration decision + secure submission
- No legacy GHL embed by default

### Phase 6 — Launch readiness
- Performance pass, SEO metadata, redirects from legacy URLs
- Indexing enabled only after approval
- DNS cutover plan (live site untouched until then)

---

## 6. Reference directory isolation

| Control | Status / plan |
|---|---|
| `.gitignore` → `/reference/` | Already present; keep |
| `.netlifyignore` → `/reference/` | Add at scaffold |
| Never import from `../../reference` in app code | Rule: copy approved files into `src/assets` or `public` |
| No bulk client imagery in Git | Promote selectively after your approval |
| Production deploy | Static `dist/` only; reference never bundled |

`/reference` remains a local audit library (~3.5GB+). It is not part of the product codebase.

---

## 7. Most useful existing assets (candidates)

Pending your explicit approval before promotion into the repo:

### Brand
- `6803-Ice-blue-icon-scaled.png` — current ice mark  
- `6448-OVERR1DE-LOGO-Long-Slash-scaled.png` / `6603-OVERR1DE-LOGO-Long-scaled.png` — wordmark candidates  
- Prefer eventual **SVG / vector** pack if you can supply it (none found publicly)

### Coaches
- Current team: **Kyle Fuller** and **James Fleming** (do not use Francis or other outdated coach info)
- Kyle candidates: `6540-Kyle-OVERR1DE.jpg`, `6611-kyle-website.jpg`, `6780-Kyle-Profile-pic.png`
- James: approve/supply photography (legacy files may be mislabelled)

### Transformations
- Strong named Front/Back/Side sets in `reference/media/transformations/`  
- Homepage collage/results imagery for mood reference  
- You choose which clients may appear publicly

### App / product
- `3875-App-demo.mp4`, `2969-FITNESS-APP.mp4` — review quality  
- Most library “screenshots” look dated — fresh captures recommended

### Copy reference (rewrite, don’t paste blindly)
- Method pillar ideas (training / nutrition / accountability / performance)  
- Short Kyle & Francis blurbs  
- Application question set → `reference/content/reusable/application-questions.md`  
- Legal text as starting point for rewrite only

---

## 8. Outstanding requirements (need your input)

### Must decide before / during Phase 2
1. **Logo source** — approve raster candidates or supply SVG/Monument-aligned wordmark.  
2. **Hero media** — photography, video loop, or typographic/cinematic field only?  
3. **Nav items** for launch MVP — full provisional sitemap vs shorter set.  
4. **Social URLs** — keep `bodygeekhq` temporarily or withhold until ØVERR1DE handles exist?

### Needed before related homepage sections ship
5. **Written testimonials** (none found publicly).  
6. **FAQs** (none published).  
7. **Extended coach bios / qualifications / achievements**.  
8. **Approved client results set** (names + images cleared for web).  
9. **Monument Extended** font files (licensed) when ready.  
10. **Contact channel** — email, form, calendar (no legacy booking embeds without approval).  
11. **Apply backend** timing — UI shell now vs wait for CRM decision.  
12. **Cookie policy** approach — minimal static policy vs consent banner vendor (none without approval).

---

## 9. SEO & launch controls

- Semantic HTML, unique titles/descriptions per page when built.
- Canonical URLs on Netlify domain / final domain when known.
- `noindex, nofollow` until launch approval.
- Redirect map drafted from `reference/content/legacy/url-catalog.md` near cutover (especially `/` and `/apply/`).
- Image optimisation and minimal JS for performance budgets.

---

## 10. Immediate next step after approval

1. Scaffold Astro + Tailwind + TypeScript with tokens from `DESIGN_SYSTEM.md`.  
2. Implement `BaseLayout`, `SiteHeader`, hero + `RotatingWord`.  
3. Preview via local + Netlify draft URL.  
4. Pause for visual review before building further homepage sections.
