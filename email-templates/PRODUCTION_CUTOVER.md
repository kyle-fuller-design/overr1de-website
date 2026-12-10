# Production email templates & notification cutover

Status: **templates ready for HighLevel paste. Keep `GHL_SUBMISSION_MODE=dry-run`. Do not edit live workflows until you complete the safe-test plan below.**

No website design, CRM record, or deploy changes in this pass.

---

## Production HTML paths (paste these)

| Email | Absolute path |
| --- | --- |
| Applicant confirmation | `/Users/kylefuller/Documents/overr1de-website/email-templates/application-received/application-received.html` |
| Internal application report | `/Users/kylefuller/Documents/overr1de-website/email-templates/new-application-internal/new-application-internal.html` |

Repo-relative:

- `email-templates/application-received/application-received.html`
- `email-templates/new-application-internal/new-application-internal.html`

**Do not** paste `email-templates/preview/*.local.html`.

---

## Applicant confirmation — checklist

Verified in production HTML:

| Item | Status |
| --- | --- |
| Brand logo (HL Media HTTPS) | `https://files.leadconnectorhq.com/file/6b19d222227d05b3b66e80d0/overr1de-logo.png` |
| Brand colours | `#0B0B0C` / `#FFFFFF` / `#B8C0C7` / `#59FFFC` |
| Greeting merge | `{{contact.first_name}}` |
| Styled unsubscribe | `{{email.unsubscribe_link}}` — `#999999` + underline (customer emails only) |
| Marketing consent | Not required; transactional and independent of opt-in |

---

## Internal report — checklist

| Item | Status |
| --- | --- |
| Merge fields | This contact only (`{{contact.*}}` / `{{location.id}}`) — never another contact |
| Marketing Email Status | `{{contact.overr1de_marketing_email_status}}` — durable campaign signal |
| Marketing Email Last Decision | `{{contact.overr1de_marketing_email_last_decision}}` — this submission only |
| Identity review | Backend writes submission contact A only; template cannot show contact B |
| Unsubscribe | Omitted (internal) |

**Reading Status vs Last Decision**

| Status | Last Decision | Meaning |
| --- | --- | --- |
| Opted In | Granted | This submit granted / confirmed opt-in |
| Opted In | Not Granted | Prior Opted In retained; this submit did not grant again |
| Opt-In Blocked (Suppressed) | Blocked (Suppressed) | Wanted opt-in but email DND / suppression blocked it |
| (blank / Not Opted In) | Not Granted | No campaign Opted In from this path |

---

## All 24 registered custom-field merge keys

### Coaching Application (18) — `verifiedFieldMapping.ts`

```text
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

### Marketing Consent (6) — `verifiedMarketingConsentMapping.ts`

```text
{{contact.overr1de_marketing_email_status}}
{{contact.overr1de_marketing_email_consent_at}}
{{contact.overr1de_marketing_email_consent_email}}
{{contact.overr1de_marketing_email_consent_source}}
{{contact.overr1de_marketing_email_wording_version}}
{{contact.overr1de_marketing_email_last_decision}}
```

Internal HTML surfaces the coaching answers + **Status** + **Last Decision** (+ Submitted At). The other four marketing keys are written by the Function and available in HL / smart lists; they are intentionally not all duplicated in the email body.

Standard merges also used:

```text
{{contact.first_name}}   {{contact.name}}   {{contact.email}}
{{contact.phone}}        {{contact.phone_raw}}
{{contact.id}}           {{location.id}}
{{email.unsubscribe_link}}
```

---

## Final HighLevel workflow configuration (manual)

Clone existing workflows — **do not edit live Opportunity Created email actions in place until cutover.**

### A. `ØVERR1DE — Application Received v2`

| Setting | Value |
| --- | --- |
| Trigger | Contact Changed |
| Filter | Custom Field → **Submitted At** → **Has Changed** |
| Allow re-entry | **ON** |
| Path | Send Email → end (no waits) |
| Send Email | Code Editor → paste `application-received.html` |
| To | Contact email (primary = submitted address) |
| From | Verified ØVERR1DE domain |
| Do not | Write Submitted At inside the workflow |

### B. `ØVERR1DE — New Application Internal v2`

| Setting | Value |
| --- | --- |
| Trigger | Contact Changed |
| Filter | Custom Field → **Submitted At** → **Has Changed** |
| Allow re-entry | **ON** |
| Path | Send Email → end |
| Send Email | Code Editor → paste `new-application-internal.html` |
| To | Your internal inbox only |
| Subject | `New application — {{contact.name}}` + optional If/Else on tags `overr1de-identity-review` / `overr1de-client-review` |

Full migration order: `server/ghl/NOTIFICATION_ARCHITECTURE.md` §6.

---

## Safe testing without duplicate emails

**Never** leave Opportunity Created **and** Submitted At email actions active for the same templates without exclusion.

Recommended sequence:

1. **Clone** old Application Received / Internal workflows → build **v2** with Submitted At trigger.  
2. On v2 only, add a temporary filter such as: contact email **contains** `+workflowtest` (or your preferred unique test marker).  
3. **Disable Send Email** on the **old** Opportunity Created workflows (or pause those workflows) **before** any live test that would create opportunities — or use a test contact that you know will only hit v2’s filter.  
4. Submit one controlled live test (after Blobs check + temporarily setting submission mode live for that window only — separately approved).  
5. Confirm: 1 applicant email + 1 internal; no second copy from Opportunity Created.  
6. Remove the `+workflowtest` filter; keep old Send Email actions disabled; publish v2.  
7. Rollback = re-enable old Send Email, pause/unpublish v2.

If you must keep old Opportunity Created non-email automation, disable **only** the Send Email steps.

---

## Netlify Blobs verification (before live submissions)

Stores used by the Function:

| Store | Purpose |
| --- | --- |
| `overr1de-application-idempotency` | Durable submit claims / retry collapse |
| `overr1de-marketing-consent` | Append-only consent audit history |

**Fail-closed:** On Netlify / `netlify dev`, missing Blobs → HTTP 503 (no in-memory fallback). Vitest may use memory.

### Checklist

1. **Login + link** — `netlify login` then `netlify link` so `.netlify/state.json` contains a site id (not geolocation-only).  
2. **Blobs available** — Netlify UI → Site → Blobs, or:
   ```bash
   npx netlify blobs:list overr1de-application-idempotency
   npx netlify blobs:list overr1de-marketing-consent
   ```
   Empty lists are OK before first live submit.  
3. **Local with Blobs** — linked `netlify dev`; Function must not 503 on durable-store during dry-run submits.  
4. **Deploy preview** (when you approve a non-prod deploy) — dry-run submit; Function logs show no `DURABLE_STORE_UNAVAILABLE`.  
5. **Claim behaviour** — temporary live window (approved):  
   - Idempotency-Key `K1` → success.  
   - Replay `K1` → `duplicate: true`, **no** second `Submitted At` / emails.  
   - New key `K2` → genuine repeat.  
6. **Partial recovery** — if CRM succeeds but Submitted At fails, retry with same key → `finalize_submitted_at` only (no duplicate opportunity).  
7. **Consent audit** — after a live opt-in, blob exists under `overr1de-marketing-consent`.  
8. **Keep `GHL_SUBMISSION_MODE=dry-run`** until steps 1–4 pass and V2 test filter is ready.

### Remaining infrastructure blockers (as of last local check)

- Netlify CLI was **not logged in**.  
- Repo `.netlify/state.json` had **no site link** (geolocation only) — remote `blobs:list` cannot run until linked.  
- V1 published + V2 draft is fine; do not publish V2 until Blobs + controlled live tests pass.

---

## Out of scope for this document

- Changing live HL workflows (manual when you execute cutover)  
- Website UI / design  
- Deploy / flipping `GHL_SUBMISSION_MODE` to live  
