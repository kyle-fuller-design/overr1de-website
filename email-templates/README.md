# ØVERR1DE email design system

Standalone, email-client-compatible HTML templates. Separate from the Astro website — do not import these into the public site build.

**Cutover / workflow / Blobs:** see `PRODUCTION_CUTOVER.md`.

## Brand tokens

| Token | Value | Use |
| --- | --- | --- |
| Background | `#0B0B0C` | Outer + content backgrounds |
| Primary text | `#FFFFFF` | Body + headings |
| Secondary text | `#B8C0C7` | Supporting copy (site silver) |
| Accent | `#59FFFC` | Ice cyan emphasis |
| Content width | `600px` | Max inner table width |
| Display stack | `Helvetica, Arial, sans-serif` (weight 700) | Uppercase headings |
| Body stack | `Helvetica, Arial, sans-serif` | Paragraphs + report rows |

## Logo asset

**Source file (in this repo):** `email-templates/assets/overr1de-logo-long.png`  
Copied from `src/assets/brand/overr1de-logo-long.png` — the current ØVERR1DE wordmark (white + ice slash). Do **not** use any BDYGK assets.

### Public URL (HighLevel Media Storage)

```text
https://files.leadconnectorhq.com/file/6b19d222227d05b3b66e80d0/overr1de-logo.png
```

Production templates use this URL. Local preview still uses `assets/overr1de-logo-long.png` offline.

## Templates

| Template | Production file (paste into HighLevel) | Preview |
| --- | --- | --- |
| Application Received (applicant) | `application-received/application-received.html` | `preview/application-received.local.html` |
| New Application — Internal Notification | `new-application-internal/new-application-internal.html` | `preview/new-application-internal.local.html` |
| Reusable base shell | `base/base.html` | — |

### How to paste into HighLevel

1. Open the production HTML file for the template you need.
2. Copy the entire file contents into HighLevel’s Code Editor.
3. Confirm merge fields are unchanged (including `{{contact.first_name}}` / custom `contact.overr1de_*` keys).
4. Do **not** paste any `preview/*.local.html` file.

## Structure

```text
email-templates/
  README.md
  PRODUCTION_CUTOVER.md
  assets/overr1de-logo-long.png
  base/base.html
  application-received/application-received.html
  new-application-internal/new-application-internal.html
  preview/index.html
  preview/*.local.html
```

## HighLevel merge fields

### Applicant confirmation

```text
{{contact.first_name}}
{{email.unsubscribe_link}}
```

Transactional — independent of marketing consent. Unsubscribe link is styled (`#999999` + underline).

### Internal application report

Standard contact fields:

```text
{{contact.name}}
{{contact.email}}
{{contact.phone}}
{{contact.phone_raw}}
{{contact.id}}
{{location.id}}
```

#### All 24 registered custom fields

**Coaching Application (20)** — `server/ghl/verifiedFieldMapping.ts`:

```text
{{contact.overr1de_submitted_phone}}
{{contact.overr1de_identity_review}}
{{contact.overr1de_age}}
{{contact.overr1de_location}}
{{contact.overr1de_goal}}
{{contact.overr1de_motivation}}
{{contact.overr1de_experience}}
{{contact.overr1de_challenges}}
{{contact.overr1de_readiness}}
{{contact.overr1de_investment}}
{{contact.overr1de_event_date_status}}
{{contact.overr1de_event_date}}
{{contact.overr1de_photoshoot_date_status}}
{{contact.overr1de_photoshoot_date}}
{{contact.overr1de_competition_prep}}
{{contact.overr1de_competition_notes}}
{{contact.overr1de_referral_source}}
{{contact.overr1de_referral_friend_name}}
{{contact.overr1de_referral_other_detail}}
{{contact.overr1de_submitted_at}}
```

**Marketing Consent (6)** — `server/ghl/verifiedMarketingConsentMapping.ts`:

```text
{{contact.overr1de_marketing_email_status}}
{{contact.overr1de_marketing_email_consent_at}}
{{contact.overr1de_marketing_email_consent_email}}
{{contact.overr1de_marketing_email_consent_source}}
{{contact.overr1de_marketing_email_wording_version}}
{{contact.overr1de_marketing_email_last_decision}}
```

Internal HTML includes coaching answers + **Marketing Email Status** + **Marketing Email Last Decision** (plus Submitted At). Status = durable eligibility; Last Decision = this submission only.

Identity-review safe: body uses **this contact only** — never another contact’s record.

CTA deep link:

```text
https://app.gohighlevel.com/v2/location/{{location.id}}/contacts/detail/{{contact.id}}
```

## Conditional rendering (HighLevel)

HighLevel can hide blocks when fields are empty, but **only** via Conditional Visibility / Conditional Sending in the **visual Email Builder** (element Visibility tab: Is Empty / Is Present).

That UI logic is **not** available as liquid/mustache syntax inside custom HTML pasted into the Code Editor. Invented `{{#if}}` / similar tags will not work reliably.

The internal report therefore uses a **stable always-on layout**: every field row is rendered; empty CRM values simply appear blank. Prefer this for Code Editor templates.

## Local preview

```bash
open email-templates/preview/index.html
```

**Do not paste `*.local.html` into HighLevel.**

## Email-client notes

- Table layout + inline CSS only (no JS, Tailwind, or linked stylesheets in sendable HTML).
- `bgcolor` attributes mirror background colours for Outlook.
- Meta `color-scheme` / `supported-color-schemes` hint dark rendering.
- Images: explicit width, `display:block`, and alt text.
- Test in Gmail, Outlook, and Apple Mail before production sends.

## Planned templates

Reuse `base/base.html` for:

- Consultation confirmation
- Appointment reminder
- Client onboarding
- Coaching renewal
