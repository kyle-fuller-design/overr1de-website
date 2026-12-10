import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GhlEnv } from './env.ts';

const fetchMock = vi.fn();
vi.stubGlobal('fetch', fetchMock);

describe('GhlClient.searchOpportunities', () => {
  afterEach(() => {
    fetchMock.mockReset();
  });

  it('uses camelCase query params required by HighLevel v3', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ opportunities: [] }),
    });

    const { GhlClient } = await import('./client.ts');
    const env: GhlEnv = {
      apiToken: 'test-token',
      locationId: 'loc_1',
      apiBaseUrl: 'https://example.test',
      apiVersion: 'v3',
      expectedPipelineName: 'Online Coaching',
      expectedStageName: 'New Application',
      expectedFolderName: 'Coaching Application',
      pipelineId: 'pipe_1',
      pipelineStageNewApplicationId: 'stage_1',
      expectedMarketingConsentFolderName: 'Marketing Consent',
      customFieldFolderCoachingApplicationId: 'folder_1',
      customFieldFolderMarketingConsentId: null,
    };

    const client = new GhlClient(env);
    await client.searchOpportunities({
      locationId: 'loc_1',
      pipelineId: 'pipe_1',
      contactId: 'contact_1',
    });

    expect(fetchMock).toHaveBeenCalledOnce();
    const calledUrl = String(fetchMock.mock.calls[0]?.[0] ?? '');
    const url = new URL(calledUrl);
    expect(url.pathname).toBe('/opportunities/search');
    expect(url.searchParams.get('locationId')).toBe('loc_1');
    expect(url.searchParams.get('pipelineId')).toBe('pipe_1');
    expect(url.searchParams.get('contactId')).toBe('contact_1');
    expect(url.searchParams.get('location_id')).toBeNull();
    expect(url.searchParams.get('pipeline_id')).toBeNull();
    expect(url.searchParams.get('contact_id')).toBeNull();
  });
});
