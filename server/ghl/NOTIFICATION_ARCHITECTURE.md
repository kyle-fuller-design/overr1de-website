# Application notification migration plan

Status: **code + production HTML ready (dry-run). Do not change live HighLevel workflows until you execute the safe-test / cutover steps. See also `email-templates/PRODUCTION_CUTOVER.md`.**

Production HTML (paste into HL Code Editor):
- Applicant: `email-templates/application-received/application-received.html`
- Internal: `email-templates/new-application-internal/new-application-internal.html` (includes Marketing Email Status + Last Decision)

Dry-run remains enabled. No live workflow edits in the template-prep pass.

---

## 1. Goals

| Requirement | Approach |
| --- | --- |
| Every genuine application → 1 applicant + 1 internal email (including returns) | Fire both from a **final** `Submitted At` write after CRM success |
| Retries / accidental dupes → no duplicate emails | Durable idempotency + HL re-entry rules + single trigger family |
| Trigger only after full CRM success | **Omit** `Submitted At` from the first contact write; set it in a **final** update after opportunity + tags |
| Confirmation goes to submitted email | Resolve onto a contact whose **primary** email is the submitted address; never email an old primary |
| No auto-attach of unverified alt email/phone | Flag `overr1de-identity-review` only — **do not** write `additionalEmails` / `additionalPhones` |
| Identity-conflict internals = current submission only | Internal template already uses submission merge fields; do not merge other contacts’ data into the email |
| Preserve HTML templates | Paste existing approved HTML into Send Email → Custom Code |

---

## 2. Does HighLevel support “Submitted At changed”?

**Yes.** Use workflow trigger **Contact Changed** with filter:

- Field type: **Custom Field**
- Field: **Submitted At** (`contact.overr1de_submitted_at`)
- Operator: **Has Changed** (or “is updated” / equivalent in your UI)

Official reference: [Contact Changed trigger](https://help.gohighlevel.com/support/solutions/articles/155000002477-workflow-trigger-contact-changed) — custom field updates are a supported filter.

### Important limitation

**Contact Changed applies to updates on an existing contact.** It does **not** reliably replace “contact created” by itself.

Therefore the integration must:

1. Create/update the contact and opportunity **without** bumping `Submitted At` as the sole success signal mid-flight, then  
2. Perform a **final** `PUT` that sets `Submitted At` only after opportunity handling succeeds.

That final update is what Contact Changed watches — for both first-time and returning applicants (after create, the contact already exists before the final write).

---

## 3. Code prerequisites (implement before switching live emails)

Do these in the repo (still dry-run / no live workflow edits until ready):

1. **Stop auto-attaching** unverified alternative emails/phones (`additionalEmails` / `additionalPhones`). Flag `overr1de-identity-review` instead.  
2. **Phone-only match + different email:** create/update a contact whose **primary email is the submitted email**, omit the conflicting phone, tag identity-review (so confirmation is addressable). Never send to the other contact’s primary email.  
3. **Split identity (email on A, phone on B):** write application fields + final Submitted At on **A** only; never modify B; never attach B’s phone; tag identity-review.  
4. **Finalise order:** contact write (answers, name, safe identifiers) → opportunity reuse/create → review tags → **last** write `Submitted At`.  
5. **Durable idempotency** (see §5) so retries do not re-write `Submitted At`.

Until (1)–(4) ship, do not cut over workflows.

---

## 4. Exact HighLevel workflow changes (manual)

You will end with **two** workflows (or one workflow with two email actions). Names below are suggestions.

### 4.1 Applicant confirmation — `ØVERR1DE — Application Received`

| Setting | Value |
| --- | --- |
| Trigger | **Contact Changed** |
| Trigger name | `Submitted At changed` |
| Filter | Custom Field → **Submitted At** → **Has Changed** |
| Allow re-entry | **ON** (returning applicants must get another confirmation) |
| While already active | HL will **not** double-enrol if still in-workflow; keep workflow short (send email → end) so re-entry works on later submissions |
| Stop on reply / DND | Follow your normal compliance prefs |
| Actions | **Send Email** → Custom HTML / Code Editor → paste `application-received.html` |
| To | Contact email (primary) — must be the submitted address per §3 |
| From | Your verified ØVERR1DE sending domain |
| Skip if | Optional: Source does not contain `ØVERR1DE Website Application` (only if you also set source elsewhere) |

### 4.2 Internal report — `ØVERR1DE — New Application Internal`

| Setting | Value |
| --- | --- |
| Trigger | **Contact Changed** |
| Filter | Custom Field → **Submitted At** → **Has Changed** |
| Allow re-entry | **ON** |
| Actions | **Send Email** → paste `new-application-internal.html` |
| To | Your internal inbox (Kyle), **not** the contact |
| Subject | e.g. `New application — {{contact.name}}` + optional ` [IDENTITY REVIEW]` / ` [CLIENT REVIEW]` via If/Else on tags `overr1de-identity-review` / `overr1de-client-review` |
| Body data | Merge fields from **this** contact only (current submission custom fields). Do not look up or insert another contact’s record |

### 4.3 Re-entry settings (both workflows)

- **Allow Re-entry: ON** — required for returning applicants.  
- Keep workflows to **email then complete** (no multi-day waits) so a second submission after a few minutes can re-enter.  
- Do **not** update `Submitted At` inside these workflows (loop risk).

### 4.4 Filters to avoid noise

- Prefer **Has Changed** on Submitted At only (not “any contact change”).  
- Optional: If/Else → Submitted At is not empty.  
- Do not trigger on tag-only changes.

---

## 5. Idempotency (implemented)

Implementation (`server/ghl/idempotency.ts` + Netlify Function):

| Piece | Choice |
| --- | --- |
| Store | **Netlify Blobs** store `overr1de-application-idempotency`, **strong** consistency |
| Atomic claim | `setJSON(..., { onlyIfNew: true })` before CRM work |
| Checkpoint | After contact + opportunity + tags → `completed` with `submittedAtWritten: false` |
| Notify | Final `Submitted At` write → `submittedAtWritten: true` |
| Failure | `releaseSubmission` deletes processing claim so retries can proceed |
| Recovery | Retry with `submittedAtWritten: false` runs `finalizeSubmittedAtOnly` only |
| Genuine repeat | New client `Idempotency-Key` → new blob key → full CRM + new Submitted At |
| Accidental retry | Same key within ~15m TTL → `duplicate` / `in_flight` (503 + Retry-After) |
| Local / Vitest | In-memory only under Vitest (or `GHL_ALLOW_MEMORY_STORE=YES` off-Netlify) |
| Netlify / production | **No memory fallback** — missing Blobs → 503 |

**Blobs suitability:** Conditional `onlyIfNew` is atomic create-only (suitable for claim-a-key). Strong consistency gives read-after-write across instances. Blobs is not a general database — we only store short-lived idempotency records (no counters / read-modify-write). No extra paid service required on standard Netlify plans.

| Risk | Mitigation |
| --- | --- |
| Serverless cold start / new instance | Shared Blobs store |
| Concurrent requests on two instances | `onlyIfNew` — one proceeds, other `in_flight` |
| Crash after CRM, before Submitted At | Checkpoint → finalize-only recovery |
| Crash after Submitted At, before final flag | Rare second finalize write; prefer HL short workflows |
| Same user double-clicks with **new** key | Treated as genuine repeat (correct) |

---

## 6. Migration order (do not skip)

1. **Ship code prerequisites** (§3) behind dry-run; run full automated tests.  
2. **Clone** (do not edit in place) existing Application Received / internal workflows → rename with `v2 – Submitted At`.  
3. Build v2 triggers/filters/actions per §4; paste the **same** approved HTML.  
4. **Publish v2 as draft / unpublished** or published but with a temporary test filter (e.g. contact email contains `+workflowtest`) if your HL plan allows.  
5. Controlled live tests (unique contacts):  
   - First-time applicant → 1 confirmation + 1 internal  
   - Immediate retry same Idempotency-Key → no second emails (after durable idempotency)  
   - Returning applicant (new Submitted At) → 1 + 1 again  
   - Identity-conflict fixture → emails only about **submission** contact; review tag present  
6. Confirm no emails from **Opportunity Created** during tests (or disable those email actions first on a clone).  
7. **Cutover:** disable **Send Email** actions on the old Opportunity Created workflows (leave other non-email automation if needed). Publish v2 without the test filter.  
8. Monitor 24h; rollback = re-enable old Send Email actions and pause v2.

### During migration window

Never leave **both** Opportunity Created and Submitted At email actions active for the same templates without a mutual exclusion filter — that causes duplicate emails on first-time creates.

---

## 7. Partial updates vs email timing

| Stage | Contact fields | Opportunity | Submitted At | Emails |
| --- | --- | --- | --- | --- |
| Failed identity/CRM mid-flight | May be partial | Not created | **Not** finalised | **None** |
| Success | Answers + safe IDs | Reused or created | Final write | Contact Changed fires once |

Identity-conflict success still gets emails for the **submission contact** only; unrelated contact B is untouched and never appears in merge fields.

### Residual HighLevel notification timing limitation (accepted)

Internal and applicant emails are driven by **Contact Changed → Submitted At Has Changed**. Merge fields in those emails are resolved by HighLevel at **send/render time** from the contact record.

Mitigations already in place (keep these; do **not** introduce a second notification architecture yet):

- Final CRM write is **atomic**: full Coaching Application custom-field set (including **Submitted Phone** + **Identity Review**) + **Submitted At** in one update, so the trigger and the answer set move together for that submission.
- **Netlify Blobs** submission snapshots (`overr1de-application-submissions`, keyed by email + `submittedAt`) retain the exact payload if contact fields are later overwritten by another application.
- Durable idempotency prevents accidental double Submitted At writes for the same client key.

**Residual risk:** if two genuine applications for the **same contact** finalize milliseconds apart, HighLevel may still deliver one of the Contact Changed emails after the second final write. In that narrow race, merge fields in the delayed email can reflect the later application. Ops truth for the earlier submission remains the Blobs snapshot + CRM history, not a guarantee that every delayed HL email body matches its original Submitted At. Changing this would require a different notification architecture (out of scope for now).

### Identity review tag sync

`overr1de-identity-review` is added when this submission has `identity_conflict` or `identifier_deferred`, and **removed** after a successful clean submission (no unresolved identity flags). Unrelated tags are never removed. The Identity Review **custom field** remains the report source of truth in the internal email (neutral Personal Details row; Submitted Phone always shown).

---

## 8. Location dedupe (unchanged)

| Setting | Value |
| --- | --- |
| `allowDuplicateContact` | `false` |
| `allowDuplicateOpportunity` | `false` |
| `contactUniqueIdentifiers` | `email`, `phone` |

Do not flip these for this migration.

---

## 9. Approval checklist

- [x] Code: no auto-attach of alt email/phone; flag review instead  
- [x] Code: final Submitted At write only after opportunity success  
- [x] Code: durable idempotency (Netlify Blobs + memory fallback)  
- [ ] HL: v2 workflows built with Contact Changed → Submitted At Has Changed  
- [ ] HL: Allow Re-entry ON; short path; no Submitted At writes inside workflow  
- [ ] HL: old Opportunity Created **email** actions disabled at cutover  
- [x] Templates: internal HTML uses Submitted Phone + neutral Identity Review row (paste from repo when updating HL)  
- [x] Dry-run until live test window  
- [x] Residual HL notification timing limitation documented (§7); no alternate architecture yet  

