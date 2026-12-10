# Marketing email consent

Status: **live. Folder + six fields created and verified. IDs committed in `verifiedMarketingConsentMapping.ts`. Submission writes connected. `GHL_SUBMISSION_MODE` remains dry-run until intake go-live.**

Applicant wording (v1):

> I'd like to receive coaching tips, updates and exclusive offers from ØVERR1DE by email.

Unchecked by default. Declining does not block application submission. Transactional application emails (Application Received / internal report) are independent of this checkbox.

---

## Rules

| Rule | Behaviour |
| --- | --- |
| Unchecked ≠ consent | `emailOptIn` must be explicit `true` to grant |
| Unchecked ≠ automatic withdrawal | Does not overwrite an existing CRM **Opted In** status |
| Email-bound | Consent email must equal `personal.email`; never copied to another address |
| Suppression | If contact email DND is `active`/`permanent` (or global DND), do not set Opted In and never clear DND via API |
| Audit history | Append-only Netlify Blobs store `overr1de-marketing-consent` (not just latest CRM field) |
| Idempotency | Consent audit runs after CRM-ready checkpoint, before final `Submitted At` |

---

## HighLevel custom fields (Marketing Consent folder)

**Folder:** `Marketing Consent` (separate from **Coaching Application** — the existing 18 coaching fields are never modified by this setup).

| Name | Type | Key | Options / notes |
| --- | --- | --- | --- |
| Marketing Email Status | SINGLE_OPTIONS | `overr1de_marketing_email_status` | Opted In · Not Opted In · Opt-In Blocked (Suppressed) |
| Marketing Email Consent At | TEXT | `overr1de_marketing_email_consent_at` | ISO-8601 timestamp |
| Marketing Email Consent Email | TEXT | `overr1de_marketing_email_consent_email` | Address consent applies to |
| Marketing Email Consent Source | TEXT | `overr1de_marketing_email_consent_source` | e.g. `overr1de-website-apply` |
| Marketing Email Wording Version | TEXT | `overr1de_marketing_email_wording_version` | `v1`, `v2`, … |
| Marketing Email Last Decision | SINGLE_OPTIONS | `overr1de_marketing_email_last_decision` | Granted · Not Granted · Blocked (Suppressed) |

### Setup script (idempotent)

```bash
# Dry-run (default) — no writes
npm run ghl:setup-marketing-consent-fields

# Apply only after you approve the dry-run
GHL_ALLOW_WRITES=YES npm run ghl:setup-marketing-consent-fields -- --apply
```

Outputs (gitignored): `.ghl-discovery/setup-marketing-consent-fields-plan.json`, `marketing-consent-field-mapping.json`.

Verified (2026-12-09):

| Item | ID |
| --- | --- |
| Folder Marketing Consent | `CgifJKIne5IBigYtduok` |
| Status | `vBObemsSi19Hn1reStdv` |
| Consent At | `lRADep8nJQqpe7smdlYn` |
| Consent Email | `wZ6QdEDZj2TVh1iPoNHI` |
| Consent Source | `16GZYvf3DR4P5UUqy0Gn` |
| Wording Version | `QZGXvnxpGvNXN2LQBIzc` |
| Last Decision | `94ZgW65GVoAN9El6BakE` |

Production mapping: `server/ghl/verifiedMarketingConsentMapping.ts` (committed — not `.ghl-discovery`).

Do **not** use `npm run ghl:setup-fields` for these — that catalog is Coaching Application only.

---

## Recommended campaign segmentation

1. **Primary smart list / segment**  
   - Marketing Email Status = **Opted In**  
   - Email DND is **off** (inactive)  
   - Optional: Marketing Email Consent Email equals Contact Email  

2. **Preference Management (recommended)**  
   Create a preference category e.g. **Coaching tips & offers**, attach marketing campaigns to that category, and keep Application Received / internal alerts outside it (transactional). Category unsubscribes do not require clearing custom consent history.

3. **Do not** use Opportunity Created or application tags alone as a marketing audience.

4. **Never** bulk-enable email or clear DND from the website integration.

### How consent withdrawals affect eligibility

| Withdrawal path | What happens | Campaign eligibility |
| --- | --- | --- |
| Unsubscribe link / email DND | HighLevel sets email DND `active` or `permanent` | **Excluded** — smart list requires DND off, even if Status is still Opted In |
| Preference category opt-out | Category unsubscribed; Email DND may stay off | **Excluded** from campaigns tied to that preference |
| Website checkbox left unchecked on a later application | Records Not Granted in audit; does **not** clear prior Opted In | Still eligible until unsubscribe / manual Status change / DND |
| Manual Status → Not Opted In in CRM | Status no longer Opted In | **Excluded** from Status-based smart list |

Always AND Status with Email DND (and Preference category when used). Transactional application emails ignore marketing consent.

---

## Internal report

Internal template includes **Marketing Email Status** via `{{contact.overr1de_marketing_email_status}}` (blank until the live field exists). Applicant confirmation HTML is unchanged and not gated on consent.

---

## Privacy policy recommendations

`src/pages/privacy.astro` is still a route shell (no live policy copy). Before launch, the policy should cover at least:

1. **Application contact** — lawful basis / purpose for contacting applicants about their coaching application (already referenced beside the form).  
2. **Optional marketing email** — separate from application contact; only when the checkbox is ticked; quote or paraphrase the v1 wording; state that declining does not affect the application.  
3. **What is stored** — consent decision, timestamp, email, source, wording version, and that a history is retained for compliance.  
4. **Withdrawing** — how to unsubscribe (email footer / Preference Management) and that unsubscribes are respected; the site will not auto-resubscribe.  
5. **Controllers / retention** — who ØVERR1DE is, retention for applications vs marketing, and contact for privacy requests.  
6. **Cookies / analytics** — only if used on the marketing site.

Do not publish legacy BODYGEEK legal text. Draft the ØVERR1DE policy separately, then replace the shell.
