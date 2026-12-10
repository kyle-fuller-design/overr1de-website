import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GhlEnv } from './env.ts';

const fetchMock = vi.fn();
vi.stubGlobal('fetch', fetchMock);

function testEnv(): GhlEnv {
  return {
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
}

describe('GhlClient request contracts', () => {
  afterEach(() => {
    fetchMock.mockReset();
  });

  it('searchOpportunities uses camelCase query params required by HighLevel v3', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ opportunities: [] }),
    });

    const { GhlClient } = await import('./client.ts');
    const client = new GhlClient(testEnv());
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
    const init = fetchMock.mock.calls[0]?.[1] as { headers?: Record<string, string> };
    expect(init.headers?.Version).toBe('v3');
  });

  it('getDuplicateContact uses /contacts/search/duplicate with number (not phone)', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ contact: null }),
    });

    const { GhlClient } = await import('./client.ts');
    const client = new GhlClient(testEnv());
    await client.getDuplicateContact({
      locationId: 'loc_1',
      phone: '+447700900123',
    });

    expect(fetchMock).toHaveBeenCalledOnce();
    const calledUrl = String(fetchMock.mock.calls[0]?.[0] ?? '');
    const url = new URL(calledUrl);
    expect(url.pathname).toBe('/contacts/search/duplicate');
    expect(url.searchParams.get('locationId')).toBe('loc_1');
    expect(url.searchParams.get('number')).toBe('+447700900123');
    expect(url.searchParams.get('phone')).toBeNull();
    // + must be percent-encoded in the wire URL
    expect(calledUrl).toContain('number=%2B447700900123');
    expect(calledUrl).not.toContain('/contacts/duplicate?');
  });

  it('getDuplicateContact URL-encodes plus-addressed emails', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        contact: { id: 'c1', email: 'test+abc@gmail.com' },
        matchingField: 'contactId',
      }),
    });

    const { GhlClient } = await import('./client.ts');
    const client = new GhlClient(testEnv());
    const result = await client.getDuplicateContact({
      locationId: 'loc_1',
      email: 'test+abc@gmail.com',
    });

    expect(result.contact?.id).toBe('c1');
    expect(result.matchingField).toBe('contactId');

    const calledUrl = String(fetchMock.mock.calls[0]?.[0] ?? '');
    const url = new URL(calledUrl);
    expect(url.pathname).toBe('/contacts/search/duplicate');
    expect(url.searchParams.get('email')).toBe('test+abc@gmail.com');
    expect(calledUrl).toContain('email=test%2Babc%40gmail.com');
    expect(url.searchParams.get('number')).toBeNull();
    expect(url.searchParams.get('phone')).toBeNull();
  });

  it('upsertContact / getContact / addContactTags / createOpportunity use documented paths', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ contact: { id: 'c1' }, opportunity: { id: 'o1' } }),
    });

    const { GhlClient } = await import('./client.ts');
    const client = new GhlClient(testEnv(), { allowWrites: true });

    await client.upsertContact({
      locationId: 'loc_1',
      firstName: 'A',
      lastName: 'B',
      name: 'A B',
      email: 'a@example.com',
      customFields: [],
    });
    expect(String(fetchMock.mock.calls.at(-1)?.[0])).toContain('/contacts/upsert');
    expect((fetchMock.mock.calls.at(-1)?.[1] as { method?: string }).method).toBe('POST');

    await client.getContact('contact_1');
    expect(String(fetchMock.mock.calls.at(-1)?.[0])).toMatch(/\/contacts\/contact_1$/);

    await client.addContactTags('contact_1', ['tag']);
    expect(String(fetchMock.mock.calls.at(-1)?.[0])).toMatch(/\/contacts\/contact_1\/tags$/);
    expect((fetchMock.mock.calls.at(-1)?.[1] as { method?: string }).method).toBe('POST');

    await client.removeContactTags('contact_1', ['overr1de-identity-review']);
    expect(String(fetchMock.mock.calls.at(-1)?.[0])).toMatch(/\/contacts\/contact_1\/tags$/);
    expect((fetchMock.mock.calls.at(-1)?.[1] as { method?: string }).method).toBe('DELETE');
    expect(JSON.parse(String((fetchMock.mock.calls.at(-1)?.[1] as { body?: string }).body))).toEqual({
      tags: ['overr1de-identity-review'],
    });

    await client.createOpportunity({
      locationId: 'loc_1',
      pipelineId: 'pipe_1',
      pipelineStageId: 'stage_1',
      contactId: 'contact_1',
      name: 'Test',
      status: 'open',
    });
    expect(String(fetchMock.mock.calls.at(-1)?.[0])).toMatch(/\/opportunities\/?$/);

    await client.updateOpportunity('opp_1', { name: 'Updated' });
    expect(String(fetchMock.mock.calls.at(-1)?.[0])).toMatch(/\/opportunities\/opp_1$/);

    await client.updateContact('contact_1', { firstName: 'A' });
    expect(String(fetchMock.mock.calls.at(-1)?.[0])).toMatch(/\/contacts\/contact_1$/);
    expect((fetchMock.mock.calls.at(-1)?.[1] as { method?: string }).method).toBe('PUT');
  });
});
