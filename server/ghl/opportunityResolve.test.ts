import { describe, expect, it } from 'vitest';
import { resolveOpportunityPlan } from './opportunityResolve.ts';
import { ONLINE_COACHING_STAGES } from './pipelineStages.ts';

const stageNew = ONLINE_COACHING_STAGES.newApplication;

describe('resolveOpportunityPlan', () => {
  it('reuses an open opportunity without renaming later stages', () => {
    const plan = resolveOpportunityPlan({
      opportunities: [
        {
          id: 'opp_open',
          status: 'open',
          pipelineStageId: ONLINE_COACHING_STAGES.consultationBooked,
          name: 'Old Name',
        },
      ],
      newApplicationStageId: stageNew,
      applicantName: 'Alex Taylor',
    });
    expect(plan).toEqual({
      action: 'reuse',
      opportunityId: 'opp_open',
      renameTo: null,
      reviewFlags: [],
    });
  });

  it('renames only when reusing New Application', () => {
    const plan = resolveOpportunityPlan({
      opportunities: [
        {
          id: 'opp_new',
          status: 'open',
          pipelineStageId: stageNew,
          name: 'Old Name',
        },
      ],
      newApplicationStageId: stageNew,
      applicantName: 'Alex Taylor',
    });
    expect(plan.action).toBe('reuse');
    if (plan.action !== 'reuse') return;
    expect(plan.renameTo).toBe('Alex Taylor');
  });

  it('creates when previous opportunities are Lost or Not Proceeding', () => {
    expect(
      resolveOpportunityPlan({
        opportunities: [
          {
            id: 'opp_lost',
            status: 'lost',
            pipelineStageId: ONLINE_COACHING_STAGES.followUp,
            name: 'Alex',
          },
        ],
        newApplicationStageId: stageNew,
        applicantName: 'Alex Taylor',
      }).action,
    ).toBe('create');

    expect(
      resolveOpportunityPlan({
        opportunities: [
          {
            id: 'opp_np',
            status: 'open',
            pipelineStageId: ONLINE_COACHING_STAGES.notProceeding,
            name: 'Alex',
          },
        ],
        newApplicationStageId: stageNew,
        applicantName: 'Alex Taylor',
      }).action,
    ).toBe('create');
  });

  it('flags signed-up / won clients for manual review and creates when none open', () => {
    const plan = resolveOpportunityPlan({
      opportunities: [
        {
          id: 'opp_won',
          status: 'won',
          pipelineStageId: ONLINE_COACHING_STAGES.signedUp,
          name: 'Alex',
        },
      ],
      newApplicationStageId: stageNew,
      applicantName: 'Alex Taylor',
    });
    expect(plan).toEqual({
      action: 'create',
      reviewFlags: ['client_review'],
    });
  });

  it('reuses open signed-up opportunity and flags client review (no duplicate open)', () => {
    const plan = resolveOpportunityPlan({
      opportunities: [
        {
          id: 'opp_client',
          status: 'open',
          pipelineStageId: ONLINE_COACHING_STAGES.signedUp,
          name: 'Alex',
        },
      ],
      newApplicationStageId: stageNew,
      applicantName: 'Alex Taylor',
    });
    expect(plan.action).toBe('reuse');
    if (plan.action !== 'reuse') return;
    expect(plan.opportunityId).toBe('opp_client');
    expect(plan.reviewFlags).toContain('client_review');
  });
});
