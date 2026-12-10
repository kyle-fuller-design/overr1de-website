import type { ApplicationSubmissionPayload } from '../../src/data/apply/types.ts';
import {
  recordApplicationSubmissionSnapshot,
} from './applicationSubmissionStore.ts';
import {
  GhlApiError,
  GhlClient,
  type GhlContactSummary,
  type GhlOpportunity,
} from './client.ts';
import type { GhlSubmissionEnv } from './env.ts';
import {
  contactHasEmail,
  contactHasPhone,
  resolveIdentityPlan,
  type IdentityContact,
  type IdentityPlan,
  type IdentityReviewFlag,
} from './identityResolve.ts';
import {
  mapPayloadToCustomFields,
} from './mapPayloadToCustomFields.ts';
import {
  buildMarketingConsentCustomFields,
  planMarketingConsentApply,
  recordMarketingConsentAudit,
} from './marketingConsent.ts';
import { resolveOpportunityPlan } from './opportunityResolve.ts';
import { REVIEW_TAGS } from './pipelineStages.ts';
import { emailsMatch, phonesMatch } from './phoneUtils.ts';

export type CrmSubmitResult =
  | {
      ok: true;
      mode: 'live' | 'dry-run';
      contactId: string;
      opportunityId: string | null;
      opportunityCreated: boolean;
      contactCreated: boolean;
      reviewFlags: string[];
      identityStrategy: 'create' | 'update';
      submittedAtWritten: boolean;
    }
  | {
      ok: false;
      error: string;
      retryable: boolean;
      /** When true, Netlify Function may return `error` verbatim to the browser. */
      clientSafe?: boolean;
    };

function fullName(payload: ApplicationSubmissionPayload): string {
  return `${payload.personal.firstName} ${payload.personal.lastName}`.trim().slice(0, 255);
}

function asIdentityContact(contact: GhlContactSummary | null | undefined): IdentityContact | null {
  if (!contact?.id) return null;
  return {
    id: contact.id,
    email: contact.email,
    phone: contact.phone,
    additionalEmails: contact.additionalEmails,
    additionalPhones: contact.additionalPhones,
  };
}

async function findEmailMatch(
  client: GhlClient,
  locationId: string,
  email: string,
): Promise<IdentityContact | null> {
  const dup = await client.getDuplicateContact({ locationId, email });
  const fromDup = asIdentityContact(dup.contact);
  if (fromDup && contactHasEmail(fromDup, email)) return fromDup;

  const search = await client.searchContacts({ locationId, query: email });
  for (const candidate of search.contacts ?? []) {
    const contact = asIdentityContact(candidate);
    if (contact && contactHasEmail(contact, email)) return contact;
  }
  return null;
}

async function findPhoneMatch(
  client: GhlClient,
  locationId: string,
  phone: string,
): Promise<IdentityContact | null> {
  const dup = await client.getDuplicateContact({ locationId, phone });
  const fromDup = asIdentityContact(dup.contact);
  if (fromDup && contactHasPhone(fromDup, phone)) return fromDup;

  const search = await client.searchContacts({ locationId, query: phone });
  for (const candidate of search.contacts ?? []) {
    const contact = asIdentityContact(candidate);
    if (contact && contactHasPhone(contact, phone)) return contact;
  }
  return null;
}

function needsIdentityReviewTag(flags: readonly string[]): boolean {
  return flags.includes('identity_conflict') || flags.includes('identifier_deferred');
}

function reviewTagsToAdd(flags: readonly string[]): string[] {
  const tags: string[] = [];
  if (needsIdentityReviewTag(flags)) {
    tags.push(REVIEW_TAGS.identityReview);
  }
  if (flags.includes('client_review')) {
    tags.push(REVIEW_TAGS.clientReview);
  }
  return tags;
}

/**
 * Keep overr1de-identity-review aligned with THIS submission's identity outcome.
 * Add when conflict/deferred; remove after a clean success. Never touches other tags.
 */
async function syncReviewTags(
  client: GhlClient,
  contactId: string,
  flags: readonly string[],
): Promise<void> {
  const toAdd = reviewTagsToAdd(flags);
  if (toAdd.length) {
    await client.addContactTags(contactId, toAdd);
  }
  if (!needsIdentityReviewTag(flags)) {
    await client.removeContactTags(contactId, [REVIEW_TAGS.identityReview]);
  }
}

/** Non-sensitive identity-resolution log (no emails/phones/tokens). */
function logIdentityResolution(input: {
  strategy: IdentityPlan['strategy'];
  writePhone: boolean;
  writeEmail: boolean;
  reviewFlags: readonly IdentityReviewFlag[];
  emailMatched: boolean;
  phoneMatched: boolean;
  sameContact: boolean;
}): void {
  console.info('[ghl-identity]', {
    strategy: input.strategy,
    writePhone: input.writePhone,
    writeEmail: input.writeEmail,
    reviewFlags: [...input.reviewFlags],
    emailMatched: input.emailMatched,
    phoneMatched: input.phoneMatched,
    sameContact: input.sameContact,
  });
}

/**
 * Final notification write: full application field set + Submitted At in one
 * update so concurrent submissions cannot leave the Contact Changed trigger
 * reading a mix of two applications' answers.
 */
async function writeNotificationCustomFields(
  client: GhlClient,
  contactId: string,
  payload: ApplicationSubmissionPayload,
  reviewFlags: readonly IdentityReviewFlag[],
): Promise<void> {
  await client.updateContact(contactId, {
    customFields: mapPayloadToCustomFields(payload, {
      includeSubmittedAt: true,
      reviewFlags,
    }),
  });
}

/**
 * Recovery path: CRM already succeeded but the final notification field write did not.
 * Re-writes the full application field set + Submitted At (not Submitted At alone).
 */
export async function finalizeSubmittedAtOnly(
  env: GhlSubmissionEnv,
  contactId: string,
  payload: ApplicationSubmissionPayload,
  reviewFlags: readonly IdentityReviewFlag[] = [],
): Promise<CrmSubmitResult> {
  if (env.submissionMode === 'dry-run') {
    return {
      ok: true,
      mode: 'dry-run',
      contactId,
      opportunityId: null,
      opportunityCreated: false,
      contactCreated: false,
      reviewFlags: [...reviewFlags],
      identityStrategy: 'update',
      submittedAtWritten: true,
    };
  }
  if (env.submissionMode !== 'live') {
    return {
      ok: false,
      error: 'CRM submissions are not enabled.',
      retryable: false,
    };
  }

  const client = new GhlClient(env, { allowWrites: true });
  try {
    await writeNotificationCustomFields(client, contactId, payload, reviewFlags);
    return {
      ok: true,
      mode: 'live',
      contactId,
      opportunityId: null,
      opportunityCreated: false,
      contactCreated: false,
      reviewFlags: [...reviewFlags],
      identityStrategy: 'update',
      submittedAtWritten: true,
    };
  } catch (error) {
    if (error instanceof GhlApiError) {
      console.error('[ghl-submit]', {
        step: 'submitted-at-finalize',
        status: error.status,
        path: error.path,
      });
      const retryable =
        error.status >= 500 || error.status === 429 || error.status === 408;
      return {
        ok: false,
        error: 'Unable to sync application to CRM.',
        retryable,
      };
    }
    return {
      ok: false,
      error: 'Unable to sync application to CRM.',
      retryable: true,
    };
  }
}

function verifyPrimaryEmail(
  persisted: GhlContactSummary,
  submittedEmail: string,
): boolean {
  return emailsMatch(submittedEmail, persisted.email);
}

function expectPhoneOnContact(identity: IdentityPlan): boolean {
  if (identity.strategy === 'create') return identity.writePhone;
  return identity.writePhone;
}

export type SubmitApplicationOptions = {
  /**
   * Called after contact + opportunity + tags succeed and before the final
   * notification field write. Use to durably checkpoint idempotency so a crash can
   * resume with finalizeSubmittedAtOnly instead of re-running CRM creates.
   */
  onCrmReady?: (ids: {
    contactId: string;
    opportunityId: string | null;
    reviewFlags: IdentityReviewFlag[];
  }) => Promise<void>;
};

/**
 * Upserts/updates the contact with Coaching Application fields, then ensures an
 * Online Coaching opportunity exists per reuse/create rules — without moving
 * later-stage deals backwards or merging contacts.
 *
 * Submitted At is written only after contact + opportunity + tags succeed so
 * HighLevel Contact Changed workflows cannot fire on partial updates.
 * The final write includes the full application field set (incl. Submitted Phone)
 * so notifications always reflect this submission.
 */
export async function submitApplicationToGhl(
  env: GhlSubmissionEnv,
  payload: ApplicationSubmissionPayload,
  options: SubmitApplicationOptions = {},
): Promise<CrmSubmitResult> {
  if (payload.mode === 'development-preview') {
    return {
      ok: false,
      error: 'Development preview submissions cannot enter the live CRM.',
      retryable: false,
    };
  }

  if (env.submissionMode === 'off') {
    return {
      ok: false,
      error: 'CRM submissions are not enabled.',
      retryable: false,
    };
  }

  const name = fullName(payload);

  if (env.submissionMode === 'dry-run') {
    return {
      ok: true,
      mode: 'dry-run',
      contactId: 'dry-run-contact',
      opportunityId: 'dry-run-opportunity',
      opportunityCreated: true,
      contactCreated: true,
      reviewFlags: [],
      identityStrategy: 'create',
      submittedAtWritten: true,
    };
  }

  const client = new GhlClient(env, { allowWrites: true });
  let step:
    | 'identity-lookup'
    | 'contact-write'
    | 'contact-verify'
    | 'contact-tags'
    | 'opportunity-search'
    | 'opportunity-create'
    | 'opportunity-update'
    | 'submission-snapshot'
    | 'marketing-consent'
    | 'submitted-at' = 'identity-lookup';

  try {
    step = 'identity-lookup';
    const emailMatch = await findEmailMatch(client, env.locationId, payload.personal.email);
    const phoneMatch = await findPhoneMatch(client, env.locationId, payload.personal.phone);
    const identity = resolveIdentityPlan({
      email: payload.personal.email,
      phone: payload.personal.phone,
      emailMatch,
      phoneMatch,
    });

    logIdentityResolution({
      strategy: identity.strategy,
      writePhone: identity.writePhone,
      writeEmail: identity.writeEmail,
      reviewFlags: identity.reviewFlags,
      emailMatched: Boolean(emailMatch),
      phoneMatched: Boolean(phoneMatch),
      sameContact: Boolean(
        emailMatch && phoneMatch && emailMatch.id === phoneMatch.id,
      ),
    });

    // Omit Submitted At from the first write — finalised after opportunity success.
    const customFields = mapPayloadToCustomFields(payload, {
      includeSubmittedAt: false,
      reviewFlags: identity.reviewFlags,
    });

    step = 'contact-write';
    let contactId: string;
    let contactCreated = false;

    if (identity.strategy === 'create') {
      const upserted = await client.upsertContact({
        locationId: env.locationId,
        firstName: payload.personal.firstName,
        lastName: payload.personal.lastName,
        name,
        email: payload.personal.email,
        ...(identity.writePhone ? { phone: payload.personal.phone } : {}),
        source: env.contactSource,
        customFields,
      });
      if (!upserted.contact?.id) {
        return { ok: false, error: 'Contact sync failed.', retryable: true };
      }
      contactId = upserted.contact.id;
      contactCreated = Boolean(upserted.new);
    } else {
      contactId = identity.contactId;
      // Application answers always refresh on the resolved contact.
      // Never attach unverified additional emails/phones.
      await client.updateContact(contactId, {
        firstName: payload.personal.firstName,
        lastName: payload.personal.lastName,
        name,
        source: env.contactSource,
        customFields,
        ...(identity.writeEmail ? { email: payload.personal.email } : {}),
        ...(identity.writePhone ? { phone: payload.personal.phone } : {}),
      });
      contactCreated = false;
    }

    step = 'contact-verify';
    const fetched = await client.getContact(contactId);
    const persisted = fetched.contact;
    if (!persisted) {
      return { ok: false, error: 'Contact sync failed.', retryable: true };
    }

    // Confirmation emails must target the submitted address (primary email).
    if (!verifyPrimaryEmail(persisted, payload.personal.email)) {
      console.error('[ghl-submit]', {
        step,
        status: 'primary-email-mismatch',
        path: '/contacts',
      });
      return {
        ok: false,
        error: 'Contact sync failed.',
        retryable: true,
      };
    }

    if (expectPhoneOnContact(identity)) {
      const phoneOk =
        phonesMatch(payload.personal.phone, persisted.phone) ||
        contactHasPhone(
          {
            id: contactId,
            email: persisted.email,
            phone: persisted.phone,
            additionalEmails: persisted.additionalEmails,
            additionalPhones: persisted.additionalPhones,
          },
          payload.personal.phone,
        );
      if (!phoneOk) {
        console.error('[ghl-submit]', {
          step,
          status: 'phone-not-persisted',
          path: '/contacts',
        });
        return {
          ok: false,
          error:
            'We couldn’t save your phone number because it’s already linked to another application. Please try a different number, or contact us if you need help.',
          retryable: false,
          clientSafe: true,
        };
      }
    }

    step = 'opportunity-search';
    const search = await client.searchOpportunities({
      locationId: env.locationId,
      pipelineId: env.pipelineId,
      contactId,
    });
    const opportunities = (search.opportunities ?? []).filter(
      (opp): opp is GhlOpportunity & { id: string } => Boolean(opp.id),
    );
    const opportunityPlan = resolveOpportunityPlan({
      opportunities: opportunities.map((opp) => ({
        id: opp.id!,
        status: opp.status,
        pipelineStageId: opp.pipelineStageId,
        name: opp.name,
      })),
      newApplicationStageId: env.pipelineStageNewApplicationId,
      applicantName: name,
    });

    const reviewFlags = Array.from(
      new Set([...identity.reviewFlags, ...opportunityPlan.reviewFlags]),
    );
    const identityFlags = identity.reviewFlags;

    step = 'contact-tags';
    await syncReviewTags(client, contactId, reviewFlags);

    let opportunityId: string | null = null;
    let opportunityCreated = false;

    if (opportunityPlan.action === 'reuse') {
      opportunityId = opportunityPlan.opportunityId;
      opportunityCreated = false;
      if (opportunityPlan.renameTo) {
        step = 'opportunity-update';
        await client.updateOpportunity(opportunityPlan.opportunityId, {
          name: opportunityPlan.renameTo,
        });
      }
    } else {
      step = 'opportunity-create';
      try {
        const created = await client.createOpportunity({
          locationId: env.locationId,
          pipelineId: env.pipelineId,
          pipelineStageId: env.pipelineStageNewApplicationId,
          contactId,
          name,
          status: 'open',
        });
        opportunityId = created.opportunity?.id ?? null;
        if (!opportunityId) {
          return {
            ok: false,
            error: 'Opportunity creation failed.',
            retryable: true,
          };
        }
        opportunityCreated = true;
      } catch (createError) {
        if (
          createError instanceof GhlApiError &&
          createError.status === 400 &&
          /duplicate/i.test(createError.message)
        ) {
          // Location disallows duplicate open opportunities — treat as reuse success.
          opportunityId = null;
          opportunityCreated = false;
        } else {
          throw createError;
        }
      }
    }

    // Durable snapshot before notification write — survives concurrent overwrites.
    step = 'submission-snapshot';
    await recordApplicationSubmissionSnapshot({
      submittedAt: payload.submittedAt,
      email: payload.personal.email,
      phone: payload.personal.phone,
      contactId,
      opportunityId,
      identityStrategy: identity.strategy,
      writePhone: identity.writePhone,
      reviewFlags: identityFlags,
      payload,
      recordedAt: new Date().toISOString(),
    });

    if (options.onCrmReady) {
      await options.onCrmReady({
        contactId,
        opportunityId,
        reviewFlags: identityFlags,
      });
    }

    // Marketing consent — bound to submitted email only; never clears DND / resubscribes.
    step = 'marketing-consent';
    const consentPlan = planMarketingConsentApply({
      decision: payload.marketingConsent,
      contactPrimaryEmail: persisted.email,
      contact: {
        email: persisted.email,
        dnd: persisted.dnd,
        dndSettings: persisted.dndSettings,
      },
    });
    await recordMarketingConsentAudit({
      decision: payload.marketingConsent,
      contactId,
      plan: consentPlan,
    });
    const marketingFields = buildMarketingConsentCustomFields({
      decision: payload.marketingConsent,
      plan: consentPlan,
    });
    if (marketingFields.length) {
      await client.updateContact(contactId, { customFields: marketingFields });
    }

    // Final notification signal — full application answers + Submitted At together.
    // Transactional application emails are independent of marketingConsent.emailOptIn.
    step = 'submitted-at';
    await writeNotificationCustomFields(client, contactId, payload, identityFlags);

    return {
      ok: true,
      mode: 'live',
      contactId,
      opportunityId,
      opportunityCreated,
      contactCreated,
      reviewFlags,
      identityStrategy: identity.strategy,
      submittedAtWritten: true,
    };
  } catch (error) {
    if (error instanceof GhlApiError) {
      console.error('[ghl-submit]', {
        step,
        status: error.status,
        path: error.path,
      });
      const retryable =
        error.status >= 500 || error.status === 429 || error.status === 408;
      return {
        ok: false,
        error: 'Unable to sync application to CRM.',
        retryable,
      };
    }
    console.error('[ghl-submit]', { step, status: 'unknown' });
    return {
      ok: false,
      error: 'Unable to sync application to CRM.',
      retryable: true,
    };
  }
}

// Re-export helpers used by tests / notification docs.
export { phonesMatch, emailsMatch } from './phoneUtils.ts';
