import type { ApplicationSubmissionPayload } from '../../src/data/apply/types.ts';
import type { IdentityReviewFlag } from './identityResolve.ts';
import { fieldIdByPayloadPath } from './verifiedFieldMapping.ts';
import {
  challengeLabelById,
  competitionPrepLabel,
  dateStatusLabelById,
  experienceLabelById,
  goalLabelById,
  investmentLabelById,
  motivationLabelById,
  readinessLabelById,
  referralLabelById,
  requireLabel,
} from './labelMaps.ts';

export type GhlCustomFieldValue = {
  id: string;
  fieldValue: string | number | string[];
};

export type MapCustomFieldsOptions = {
  /**
   * When false, omits Submitted At so the first contact write cannot trigger
   * Contact Changed notification workflows. Default true for mapping tests.
   */
  includeSubmittedAt?: boolean;
  /**
   * Identity-resolution flags for this submission (drives Identity Review).
   * Defaults to None when omitted.
   */
  reviewFlags?: readonly IdentityReviewFlag[];
};

const CLEAR = '';

export function identityReviewLabel(
  reviewFlags: readonly IdentityReviewFlag[] = [],
): 'None' | 'Identity Conflict' | 'Identifier Deferred' {
  if (reviewFlags.includes('identity_conflict')) return 'Identity Conflict';
  if (reviewFlags.includes('identifier_deferred')) return 'Identifier Deferred';
  return 'None';
}

/** Single-field payload for the final post-success Submitted At write. */
export function submittedAtCustomField(
  submittedAt: string,
): GhlCustomFieldValue {
  return {
    id: fieldIdByPayloadPath('submittedAt'),
    fieldValue: submittedAt,
  };
}

/**
 * Builds the Coaching Application custom-field set for a contact upsert.
 * Includes all answer fields so obsolete conditionals are cleared on resubmit.
 * Always includes Submitted Phone (application-faithful) and Identity Review.
 * Submitted At is optional — omit it until CRM success (see notification plan).
 */
export function mapPayloadToCustomFields(
  payload: ApplicationSubmissionPayload,
  options: MapCustomFieldsOptions = {},
): GhlCustomFieldValue[] {
  const includeSubmittedAt = options.includeSubmittedAt !== false;
  const motivation = payload.coaching.motivation;
  const eventDate = payload.conditionals.eventDate;
  const photoshootDate = payload.conditionals.photoshootDate;
  const competitionPrep = payload.conditionals.competitionPrep;
  const competitionNotes = payload.conditionals.competitionNotes;
  const referral = payload.referral;

  const includeEvent = motivation.includes('event') && Boolean(eventDate);
  const includePhotoshoot = motivation.includes('photoshoot') && Boolean(photoshootDate);
  const includeCompetition =
    motivation.includes('bodybuilding') && typeof competitionPrep === 'boolean';

  const fields: GhlCustomFieldValue[] = [
    {
      id: fieldIdByPayloadPath('personal.phone'),
      fieldValue: payload.personal.phone,
    },
    {
      id: fieldIdByPayloadPath('identity.reviewStatus'),
      fieldValue: identityReviewLabel(options.reviewFlags),
    },
    {
      id: fieldIdByPayloadPath('personal.age'),
      fieldValue: payload.personal.age,
    },
    {
      id: fieldIdByPayloadPath('personal.location'),
      fieldValue: payload.personal.location?.trim() || CLEAR,
    },
    {
      id: fieldIdByPayloadPath('coaching.goal'),
      fieldValue: requireLabel(goalLabelById, payload.coaching.goal, 'goal'),
    },
    {
      id: fieldIdByPayloadPath('coaching.motivation'),
      fieldValue: payload.coaching.motivation.map((id) =>
        requireLabel(motivationLabelById, id, 'motivation'),
      ),
    },
    {
      id: fieldIdByPayloadPath('coaching.experience'),
      fieldValue: requireLabel(experienceLabelById, payload.coaching.experience, 'experience'),
    },
    {
      id: fieldIdByPayloadPath('coaching.challenges'),
      fieldValue: payload.coaching.challenges.map((id) =>
        requireLabel(challengeLabelById, id, 'challenge'),
      ),
    },
    {
      id: fieldIdByPayloadPath('coaching.readiness'),
      fieldValue: requireLabel(readinessLabelById, payload.coaching.readiness, 'readiness'),
    },
    {
      id: fieldIdByPayloadPath('coaching.investment'),
      fieldValue: requireLabel(investmentLabelById, payload.coaching.investment, 'investment'),
    },
    {
      id: fieldIdByPayloadPath('conditionals.eventDate.status'),
      fieldValue: includeEvent
        ? requireLabel(dateStatusLabelById, eventDate!.status, 'eventDate.status')
        : CLEAR,
    },
    {
      id: fieldIdByPayloadPath('conditionals.eventDate.date'),
      fieldValue:
        includeEvent && eventDate?.status === 'confirmed' && eventDate.date
          ? eventDate.date
          : CLEAR,
    },
    {
      id: fieldIdByPayloadPath('conditionals.photoshootDate.status'),
      fieldValue: includePhotoshoot
        ? requireLabel(dateStatusLabelById, photoshootDate!.status, 'photoshootDate.status')
        : CLEAR,
    },
    {
      id: fieldIdByPayloadPath('conditionals.photoshootDate.date'),
      fieldValue:
        includePhotoshoot && photoshootDate?.status === 'confirmed' && photoshootDate.date
          ? photoshootDate.date
          : CLEAR,
    },
    {
      id: fieldIdByPayloadPath('conditionals.competitionPrep'),
      fieldValue: includeCompetition ? competitionPrepLabel(competitionPrep!) : CLEAR,
    },
    {
      id: fieldIdByPayloadPath('conditionals.competitionNotes'),
      fieldValue:
        includeCompetition && competitionPrep && competitionNotes?.trim()
          ? competitionNotes.trim()
          : CLEAR,
    },
    {
      id: fieldIdByPayloadPath('referral.source'),
      fieldValue: referral
        ? requireLabel(referralLabelById, referral.source, 'referral.source')
        : CLEAR,
    },
    {
      id: fieldIdByPayloadPath('referral.friendName'),
      fieldValue:
        referral?.source === 'friend' && referral.friendName?.trim()
          ? referral.friendName.trim()
          : CLEAR,
    },
    {
      id: fieldIdByPayloadPath('referral.otherDetail'),
      fieldValue:
        referral?.source === 'other' && referral.otherDetail?.trim()
          ? referral.otherDetail.trim()
          : CLEAR,
    },
  ];

  if (includeSubmittedAt) {
    fields.push(submittedAtCustomField(payload.submittedAt));
  }

  return fields;
}
