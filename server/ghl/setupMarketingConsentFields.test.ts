import { describe, expect, it, vi } from 'vitest';
import type { GhlEnv } from './env.ts';

vi.mock('./client.ts', () => {
  const listCustomFields = vi.fn();
  const listContactObjectFields = vi.fn();
  const createContactCustomField = vi.fn();
  const createContactCustomFieldFolder = vi.fn();
  class GhlClient {
    listCustomFields = listCustomFields;
    listContactObjectFields = listContactObjectFields;
    createContactCustomField = createContactCustomField;
    createContactCustomFieldFolder = createContactCustomFieldFolder;
  }
  class GhlApiError extends Error {
    status: number;
    path: string;
    constructor(status: number, path: string, message: string) {
      super(message);
      this.status = status;
      this.path = path;
    }
  }
  return {
    GhlClient,
    GhlApiError,
    __mocks: {
      listCustomFields,
      listContactObjectFields,
      createContactCustomField,
      createContactCustomFieldFolder,
    },
  };
});

import { buildMarketingConsentFieldSetupPlan } from './setupMarketingConsentFields.ts';
import * as clientModule from './client.ts';
import { marketingConsentFields } from './marketingConsent.ts';

const mocks = (clientModule as unknown as {
  __mocks: {
    listCustomFields: ReturnType<typeof vi.fn>;
    listContactObjectFields: ReturnType<typeof vi.fn>;
    createContactCustomField: ReturnType<typeof vi.fn>;
    createContactCustomFieldFolder: ReturnType<typeof vi.fn>;
  };
}).__mocks;

const env: GhlEnv = {
  apiToken: 'test-token',
  locationId: 'loc_1',
  apiBaseUrl: 'https://example.test',
  apiVersion: 'v3',
  expectedPipelineName: 'Online Coaching',
  expectedStageName: 'New Application',
  expectedFolderName: 'Coaching Application',
  expectedMarketingConsentFolderName: 'Marketing Consent',
  pipelineId: 'pipe_1',
  pipelineStageNewApplicationId: 'stage_1',
  customFieldFolderCoachingApplicationId: 'folder_coaching',
  customFieldFolderMarketingConsentId: null,
};

describe('buildMarketingConsentFieldSetupPlan', () => {
  it('plans folder create and six field creates without touching coaching fields', async () => {
    mocks.listCustomFields.mockResolvedValue({
      customFields: [
        {
          id: 'coaching_age',
          name: 'Age',
          fieldKey: 'contact.overr1de_age',
          dataType: 'NUMERICAL',
          parentId: 'folder_coaching',
        },
      ],
    });
    mocks.listContactObjectFields.mockResolvedValue({
      folders: [
        { id: 'folder_coaching', name: 'Coaching Application' },
      ],
    });

    const plan = await buildMarketingConsentFieldSetupPlan(env);
    expect(plan.folder.action).toBe('create');
    expect(plan.folder.name).toBe('Marketing Consent');
    expect(plan.summary.folderCreate).toBe(true);
    expect(plan.summary.toCreate).toBe(marketingConsentFields.length);
    expect(plan.summary.conflicts).toBe(0);
    expect(plan.coachingApplicationFolderId).toBe('folder_coaching');
    expect(plan.items.every((item) => item.action === 'create')).toBe(true);
    expect(plan.mappingPreview.map((f) => f.fieldKey)).toEqual([
      'contact.overr1de_marketing_email_status',
      'contact.overr1de_marketing_email_consent_at',
      'contact.overr1de_marketing_email_consent_email',
      'contact.overr1de_marketing_email_consent_source',
      'contact.overr1de_marketing_email_wording_version',
      'contact.overr1de_marketing_email_last_decision',
    ]);
    expect(
      plan.segmentationNotes.some((n) => /Email DND/i.test(n)),
    ).toBe(true);
  });

  it('reuses an existing Marketing Consent folder and skips matching keys', async () => {
    mocks.listCustomFields.mockResolvedValue({
      customFields: [
        {
          id: 'status_1',
          name: 'Marketing Email Status',
          fieldKey: 'contact.overr1de_marketing_email_status',
          dataType: 'SINGLE_OPTIONS',
          parentId: 'folder_marketing',
        },
      ],
    });
    mocks.listContactObjectFields.mockResolvedValue({
      folders: [
        { id: 'folder_coaching', name: 'Coaching Application' },
        { id: 'folder_marketing', name: 'Marketing Consent' },
      ],
    });

    const plan = await buildMarketingConsentFieldSetupPlan(env);
    expect(plan.folder.action).toBe('reuse');
    expect(plan.folder.id).toBe('folder_marketing');
    expect(plan.summary.toSkip).toBe(1);
    expect(plan.summary.toCreate).toBe(marketingConsentFields.length - 1);
    const status = plan.items.find(
      (item) => item.field.fieldKey === 'overr1de_marketing_email_status',
    );
    expect(status?.action).toBe('skip');
  });

  it('conflicts when a marketing field key already lives in Coaching Application', async () => {
    mocks.listCustomFields.mockResolvedValue({
      customFields: [
        {
          id: 'bad',
          name: 'Marketing Email Status',
          fieldKey: 'contact.overr1de_marketing_email_status',
          dataType: 'SINGLE_OPTIONS',
          parentId: 'folder_coaching',
        },
      ],
    });
    mocks.listContactObjectFields.mockResolvedValue({
      folders: [
        { id: 'folder_coaching', name: 'Coaching Application' },
        { id: 'folder_marketing', name: 'Marketing Consent' },
      ],
    });

    const plan = await buildMarketingConsentFieldSetupPlan(env);
    const status = plan.items.find(
      (item) => item.field.fieldKey === 'overr1de_marketing_email_status',
    );
    expect(status?.action).toBe('conflict');
    expect(status?.reason).toMatch(/Coaching Application/);
    expect(plan.summary.conflicts).toBeGreaterThan(0);
  });
});
