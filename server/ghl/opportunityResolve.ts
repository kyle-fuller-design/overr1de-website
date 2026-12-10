import { ONLINE_COACHING_STAGES } from './pipelineStages.ts';

export type OpportunityRecord = {
  id: string;
  status?: string | null;
  pipelineStageId?: string | null;
  name?: string | null;
};

export type OpportunityPlan =
  | {
      action: 'reuse';
      opportunityId: string;
      renameTo: string | null;
      reviewFlags: Array<'client_review'>;
    }
  | {
      action: 'create';
      reviewFlags: Array<'client_review'>;
    };

function statusOf(opp: OpportunityRecord): string {
  return (opp.status ?? 'open').toLowerCase();
}

function isOpen(opp: OpportunityRecord): boolean {
  return statusOf(opp) === 'open';
}

function isWon(opp: OpportunityRecord): boolean {
  return statusOf(opp) === 'won';
}

function isLost(opp: OpportunityRecord): boolean {
  return statusOf(opp) === 'lost';
}

function isSignedUpStage(opp: OpportunityRecord): boolean {
  return opp.pipelineStageId === ONLINE_COACHING_STAGES.signedUp;
}

function isNotProceedingStage(opp: OpportunityRecord): boolean {
  return opp.pipelineStageId === ONLINE_COACHING_STAGES.notProceeding;
}

function isClientOutcome(opp: OpportunityRecord): boolean {
  return isWon(opp) || isSignedUpStage(opp);
}

/** Open opportunities that should be reused (not terminal Not Proceeding). */
function isReusableOpen(opp: OpportunityRecord): boolean {
  return isOpen(opp) && !isNotProceedingStage(opp);
}

/**
 * Decide whether to reuse an open opportunity or create a new New Application.
 * Never moves an existing opportunity to an earlier stage.
 */
export function resolveOpportunityPlan(input: {
  opportunities: OpportunityRecord[];
  newApplicationStageId: string;
  applicantName: string;
}): OpportunityPlan {
  const { opportunities, newApplicationStageId, applicantName } = input;
  const reusableOpen = opportunities.filter(isReusableOpen);
  const hadClientOutcome = opportunities.some(isClientOutcome);

  if (reusableOpen.length > 0) {
    const target = reusableOpen[0]!;
    const renameTo =
      target.pipelineStageId === newApplicationStageId && target.name !== applicantName
        ? applicantName
        : null;
    return {
      action: 'reuse',
      opportunityId: target.id,
      renameTo,
      reviewFlags: isClientOutcome(target) ? ['client_review'] : [],
    };
  }

  if (hadClientOutcome) {
    return { action: 'create', reviewFlags: ['client_review'] };
  }

  // Lost, Not Proceeding, abandoned, or empty history → new New Application.
  void isLost;
  return { action: 'create', reviewFlags: [] };
}
