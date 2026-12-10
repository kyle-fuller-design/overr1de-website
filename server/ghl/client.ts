import type { GhlEnv } from './env';
import type { GhlCustomField, GhlPipeline } from './types';
import type { GhlCustomFieldValue } from './mapPayloadToCustomFields';

export class GhlApiError extends Error {
  readonly status: number;
  readonly path: string;

  constructor(status: number, path: string, message: string) {
    super(message);
    this.name = 'GhlApiError';
    this.status = status;
    this.path = path;
  }
}

type GhlRequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  query?: Record<string, string | undefined>;
  body?: unknown;
};

export type CreateContactCustomFieldInput = {
  name: string;
  dataType: string;
  model: 'contact';
  parentId: string;
  fieldKey: string;
  /**
   * Official Locations create schema historically omitted this, but v3 rejects
   * `picklistOptions` and requires `options` as a string array for choice fields.
   */
  options?: string[];
  position?: number;
};

export type GhlContactSummary = {
  id?: string;
  email?: string | null;
  phone?: string | null;
  additionalEmails?: Array<{ email?: string } | string> | null;
  additionalPhones?: Array<{ phone?: string } | string> | null;
  /** Global Do Not Disturb. */
  dnd?: boolean | null;
  /** Per-channel DND — email status `active`/`permanent` means suppressed. */
  dndSettings?: {
    email?: { status?: string | null; code?: string | null } | null;
  } | null;
};

export type UpsertContactInput = {
  locationId: string;
  firstName: string;
  lastName: string;
  name: string;
  email: string;
  phone?: string;
  source?: string;
  customFields: GhlCustomFieldValue[];
};

export type UpsertContactResult = {
  new?: boolean;
  contact?: GhlContactSummary & { id?: string };
};

export type UpdateContactInput = {
  firstName?: string;
  lastName?: string;
  name?: string;
  email?: string;
  phone?: string;
  source?: string;
  customFields?: GhlCustomFieldValue[];
  additionalEmails?: Array<{ email: string }>;
  additionalPhones?: Array<{ phone: string; phoneLabel?: string }>;
};

export type GhlOpportunity = {
  id?: string;
  name?: string;
  pipelineId?: string;
  pipelineStageId?: string;
  status?: string;
  contactId?: string;
};

export type CreateOpportunityInput = {
  locationId: string;
  pipelineId: string;
  pipelineStageId: string;
  contactId: string;
  name: string;
  status: 'open';
};

/**
 * Minimal HighLevel HTTP client.
 * Write methods only run when constructed with allowWrites: true.
 */
export class GhlClient {
  constructor(
    private readonly env: GhlEnv,
    private readonly options: { allowWrites?: boolean } = {},
  ) {}

  private get allowWrites(): boolean {
    return this.options.allowWrites === true;
  }

  private buildUrl(path: string, query?: Record<string, string | undefined>): string {
    const url = new URL(path.replace(/^\//, ''), `${this.env.apiBaseUrl.replace(/\/$/, '')}/`);
    if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined && value !== '') url.searchParams.set(key, value);
      }
    }
    return url.toString();
  }

  async getJson<T>(path: string, query?: Record<string, string | undefined>): Promise<T> {
    return this.request<T>(path, { method: 'GET', query });
  }

  private async request<T>(path: string, options: GhlRequestOptions): Promise<T> {
    const method = options.method ?? 'GET';
    if (method !== 'GET' && !this.allowWrites) {
      throw new Error(
        'GhlClient write methods are disabled. Re-run with explicit write approval to enable POST.',
      );
    }

    const url = this.buildUrl(path, options.query);
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.env.apiToken}`,
      Version: this.env.apiVersion,
      Accept: 'application/json',
    };
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(url, {
      method,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });

    if (!response.ok) {
      let detail = '';
      try {
        const errorBody = (await response.json()) as { message?: unknown; error?: string };
        const message = errorBody.message;
        if (typeof message === 'string') detail = message;
        else if (Array.isArray(message)) detail = message.map(String).join('; ');
        else if (errorBody.error) detail = errorBody.error;
      } catch {
        // Ignore body parse failures; status/path remain safe.
      }
      // Never echo raw bodies that might include tokens; keep status + path + sanitized detail.
      throw new GhlApiError(
        response.status,
        path,
        detail
          ? `HighLevel request failed with HTTP ${response.status} for ${path}: ${detail}`
          : `HighLevel request failed with HTTP ${response.status} for ${path}`,
      );
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  }

  listPipelines(): Promise<{ pipelines?: GhlPipeline[] }> {
    return this.getJson('/opportunities/pipelines', {
      locationId: this.env.locationId,
    });
  }

  listCustomFields(model: 'contact' | 'opportunity' | 'all'): Promise<{
    customFields?: GhlCustomField[];
  }> {
    return this.getJson(`/locations/${encodeURIComponent(this.env.locationId)}/customFields`, {
      model,
    });
  }

  /** Folders + fields for the contact object (includes empty folders). */
  listContactObjectFields(): Promise<{
    fields?: GhlCustomField[];
    folders?: Array<{ id?: string; name?: string; parentId?: string }>;
  }> {
    return this.getJson('/custom-fields/object-key/contact', {
      locationId: this.env.locationId,
    });
  }

  createContactCustomField(
    input: CreateContactCustomFieldInput,
  ): Promise<{ customField?: GhlCustomField }> {
    return this.request(`/locations/${encodeURIComponent(this.env.locationId)}/customFields`, {
      method: 'POST',
      body: input,
    });
  }

  /**
   * Create a contact custom-field folder.
   * Public Locations v3 contract: POST …/customFields with documentType=folder
   * (see GoHighLevel/highlevel-api-docs#354). Response may wrap as
   * customFieldFolder or customField.
   */
  createContactCustomFieldFolder(input: {
    name: string;
  }): Promise<{
    customFieldFolder?: GhlCustomField;
    customField?: GhlCustomField;
  }> {
    return this.request(`/locations/${encodeURIComponent(this.env.locationId)}/customFields`, {
      method: 'POST',
      body: {
        name: input.name,
        model: 'contact',
        documentType: 'folder',
      },
    });
  }

  upsertContact(input: UpsertContactInput): Promise<UpsertContactResult> {
    return this.request('/contacts/upsert', {
      method: 'POST',
      body: input,
    });
  }

  updateContact(
    contactId: string,
    body: UpdateContactInput,
  ): Promise<{ contact?: GhlContactSummary }> {
    return this.request(`/contacts/${encodeURIComponent(contactId)}`, {
      method: 'PUT',
      body,
    });
  }

  addContactTags(contactId: string, tags: string[]): Promise<unknown> {
    return this.request(`/contacts/${encodeURIComponent(contactId)}/tags`, {
      method: 'POST',
      body: { tags },
    });
  }

  /**
   * Remove specific tags from a contact (DELETE /contacts/{id}/tags).
   * Tags the contact does not have are ignored. Unrelated tags are preserved.
   */
  removeContactTags(contactId: string, tags: string[]): Promise<unknown> {
    return this.request(`/contacts/${encodeURIComponent(contactId)}/tags`, {
      method: 'DELETE',
      body: { tags },
    });
  }

  /** Read-only contact fetch — used to verify required fields after write. */
  getContact(contactId: string): Promise<{ contact?: GhlContactSummary }> {
    return this.getJson(`/contacts/${encodeURIComponent(contactId)}`);
  }

  /**
   * Official duplicate lookup (Contacts API v3).
   * GET /contacts/search/duplicate — Version: v3 header (no /v3 path prefix).
   * Query: locationId (required) + email and/or number (phone).
   * Values are URL-encoded via URLSearchParams (e.g. + → %2B).
   * Response: { contact: Contact | null, matchingField?: string }.
   * Read-only — never logs applicant PII.
   */
  getDuplicateContact(params: {
    locationId: string;
    email?: string;
    phone?: string;
  }): Promise<{ contact?: GhlContactSummary | null; matchingField?: string }> {
    return this.getJson('/contacts/search/duplicate', {
      locationId: params.locationId,
      email: params.email,
      // Official query key is `number`, not `phone`.
      number: params.phone,
    });
  }

  /** Read-only contact search (email/phone query). Never logs or returns secrets. */
  searchContacts(params: {
    locationId: string;
    query: string;
  }): Promise<{ contacts?: GhlContactSummary[] }> {
    return this.getJson('/contacts/', {
      locationId: params.locationId,
      query: params.query,
      limit: '20',
    });
  }

  searchOpportunities(params: {
    locationId: string;
    pipelineId: string;
    contactId: string;
  }): Promise<{ opportunities?: GhlOpportunity[] }> {
    // HighLevel v3 rejects snake_case query keys (422). Use camelCase.
    return this.getJson('/opportunities/search', {
      locationId: params.locationId,
      pipelineId: params.pipelineId,
      contactId: params.contactId,
      status: 'all',
      limit: '20',
    });
  }

  createOpportunity(
    input: CreateOpportunityInput,
  ): Promise<{ opportunity?: GhlOpportunity; new?: boolean }> {
    return this.request('/opportunities/', {
      method: 'POST',
      body: input,
    });
  }

  updateOpportunity(
    opportunityId: string,
    body: { name?: string; pipelineStageId?: string; status?: string },
  ): Promise<{ opportunity?: GhlOpportunity }> {
    return this.request(`/opportunities/${encodeURIComponent(opportunityId)}`, {
      method: 'PUT',
      body,
    });
  }
}
