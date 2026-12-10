/**
 * Idempotent setup for Marketing Consent custom-field folder + fields.
 * Does not touch Coaching Application or any other folders/fields.
 */

import type { GhlEnv } from './env.ts';
import { GhlApiError, GhlClient } from './client.ts';
import { expectedFieldKey, type PlannedCustomField } from './fieldCatalog.ts';
import {
  MARKETING_CONSENT_FOLDER_NAME,
  marketingConsentFields,
} from './marketingConsent.ts';
import type { GhlCustomField } from './types.ts';

export type FieldSetupAction = 'create' | 'skip' | 'conflict';
export type FolderSetupAction = 'create' | 'reuse' | 'conflict';

export type MarketingConsentFieldSetupItem = {
  action: FieldSetupAction;
  field: PlannedCustomField;
  fullFieldKey: string;
  folderId: string | null;
  folderName: string;
  existing?: {
    id: string;
    name: string;
    fieldKey: string;
    dataType: string;
    parentId: string | null;
  };
  reason: string;
  createBody?: {
    name: string;
    dataType: string;
    model: 'contact';
    parentId: string;
    fieldKey: string;
    options?: string[];
  };
};

export type MarketingConsentFieldSetupPlan = {
  mode: 'dry-run' | 'apply';
  fetchedAt: string;
  folder: {
    action: FolderSetupAction;
    id: string | null;
    name: string;
    reason: string;
  };
  coachingApplicationFolderId: string | null;
  items: MarketingConsentFieldSetupItem[];
  summary: {
    folderCreate: boolean;
    toCreate: number;
    toSkip: number;
    conflicts: number;
  };
  mappingPreview: Array<{
    payloadPath: string;
    name: string;
    fieldKey: string;
    dataType: string;
    fieldId: string | null;
    status: FieldSetupAction;
    options?: string[];
  }>;
  segmentationNotes: string[];
  notes: string[];
};

function asString(value: unknown): string {
  return typeof value === 'string' ? value : value == null ? '' : String(value);
}

function parentOf(field: GhlCustomField): string | null {
  return asString(field.parentId) || asString(field.folderId) || null;
}

function normalizeExisting(field: GhlCustomField) {
  return {
    id: asString(field.id),
    name: asString(field.name),
    fieldKey: asString(field.fieldKey),
    dataType: asString(field.dataType),
    parentId: parentOf(field),
  };
}

function namesEqual(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

function resolveFolder(input: {
  folders: Array<{ id?: string; name?: string }>;
  configuredId: string | null;
  expectedName: string;
  coachingFolderId: string | null;
}): MarketingConsentFieldSetupPlan['folder'] {
  const { folders, configuredId, expectedName, coachingFolderId } = input;

  if (configuredId) {
    const byId = folders.find((entry) => asString(entry.id) === configuredId);
    if (!byId) {
      return {
        action: 'conflict',
        id: configuredId,
        name: expectedName,
        reason: `Configured GHL_CUSTOM_FIELD_FOLDER_MARKETING_CONSENT_ID was not found among contact folders.`,
      };
    }
    const name = asString(byId.name);
    if (!namesEqual(name, expectedName)) {
      return {
        action: 'conflict',
        id: configuredId,
        name,
        reason: `Configured folder ID points to "${name}", expected "${expectedName}".`,
      };
    }
    if (coachingFolderId && configuredId === coachingFolderId) {
      return {
        action: 'conflict',
        id: configuredId,
        name,
        reason: 'Marketing Consent folder must not reuse the Coaching Application folder ID.',
      };
    }
    return {
      action: 'reuse',
      id: configuredId,
      name,
      reason: 'Using configured Marketing Consent folder ID.',
    };
  }

  const byName = folders.find((entry) => namesEqual(asString(entry.name), expectedName));
  if (byName?.id) {
    const id = asString(byName.id);
    if (coachingFolderId && id === coachingFolderId) {
      return {
        action: 'conflict',
        id,
        name: asString(byName.name),
        reason: 'A folder named Marketing Consent resolves to the Coaching Application folder ID.',
      };
    }
    return {
      action: 'reuse',
      id,
      name: asString(byName.name),
      reason: `Found existing contact folder named "${expectedName}".`,
    };
  }

  return {
    action: 'create',
    id: null,
    name: expectedName,
    reason: `No folder named "${expectedName}" found; will create on apply.`,
  };
}

export async function buildMarketingConsentFieldSetupPlan(
  env: GhlEnv,
): Promise<MarketingConsentFieldSetupPlan> {
  const client = new GhlClient(env);
  const expectedName =
    env.expectedMarketingConsentFolderName || MARKETING_CONSENT_FOLDER_NAME;

  const [fieldsResponse, objectResponse] = await Promise.all([
    client.listCustomFields('contact'),
    client.listContactObjectFields(),
  ]);

  const existingFields = fieldsResponse.customFields ?? [];
  const folders = objectResponse.folders ?? [];
  const coachingFolderId = env.customFieldFolderCoachingApplicationId;

  const folder = resolveFolder({
    folders,
    configuredId: env.customFieldFolderMarketingConsentId,
    expectedName,
    coachingFolderId,
  });

  const byKey = new Map<string, GhlCustomField>();
  const byNameInFolder = new Map<string, GhlCustomField>();
  for (const field of existingFields) {
    const key = asString(field.fieldKey).toLowerCase();
    if (key) byKey.set(key, field);
    if (folder.id && parentOf(field) === folder.id) {
      byNameInFolder.set(asString(field.name).toLowerCase(), field);
    }
  }

  const notes: string[] = [
    'Coaching Application fields (18) and legacy fields are never modified or deleted by this script.',
    'Idempotency matches on contact.{fieldKey} first, then exact name inside the Marketing Consent folder.',
    'Live writes require GHL_ALLOW_WRITES=YES and --apply after dry-run approval.',
  ];

  const segmentationNotes: string[] = [
    'Campaign smart list: Marketing Email Status = Opted In AND Email DND is off (inactive).',
    'Unsubscribe / email DND (active or permanent) always excludes the contact from marketing — custom Status alone is not enough.',
    'Consent withdrawal via HighLevel unsubscribe sets email DND; eligibility ends even if Status remains Opted In until manually reconciled.',
    'Website unchecked box does not auto-withdraw prior Opted In; use unsubscribe / Preference Management for withdrawals.',
    'Optional Preference category “Coaching tips & offers” for topic-level opt-out without clearing audit history.',
  ];

  const items: MarketingConsentFieldSetupItem[] = marketingConsentFields.map((planned) => {
    const fullFieldKey = expectedFieldKey(planned.fieldKey);
    const existingByKey = byKey.get(fullFieldKey.toLowerCase());
    const existingByName = byNameInFolder.get(planned.name.toLowerCase());

    const createBody =
      folder.id != null
        ? {
            name: planned.name,
            dataType: planned.dataType,
            model: 'contact' as const,
            parentId: folder.id,
            fieldKey: planned.fieldKey,
            ...(planned.options?.length ? { options: [...planned.options] } : {}),
          }
        : undefined;

    if (folder.action === 'conflict') {
      return {
        action: 'conflict',
        field: planned,
        fullFieldKey,
        folderId: folder.id,
        folderName: folder.name,
        reason: `Folder conflict blocks field planning: ${folder.reason}`,
        createBody,
      };
    }

    if (existingByKey) {
      const existing = normalizeExisting(existingByKey);
      const inFolder = folder.id != null && existing.parentId === folder.id;
      const inCoaching =
        coachingFolderId != null && existing.parentId === coachingFolderId;

      if (inFolder && existing.name === planned.name) {
        return {
          action: 'skip',
          field: planned,
          fullFieldKey,
          folderId: folder.id,
          folderName: folder.name,
          existing,
          reason: 'Field key already exists in Marketing Consent folder.',
        };
      }

      return {
        action: 'conflict',
        field: planned,
        fullFieldKey,
        folderId: folder.id,
        folderName: folder.name,
        existing,
        reason: inCoaching
          ? `Field key already exists inside Coaching Application (parentId=${existing.parentId}). Refusing to collide with coaching fields.`
          : inFolder
            ? `Field key exists in Marketing Consent folder but name differs ("${existing.name}").`
            : `Field key already exists outside Marketing Consent (parentId=${existing.parentId ?? 'none'}).`,
        createBody,
      };
    }

    if (existingByName) {
      const existing = normalizeExisting(existingByName);
      return {
        action: 'conflict',
        field: planned,
        fullFieldKey,
        folderId: folder.id,
        folderName: folder.name,
        existing,
        reason: `Name "${planned.name}" already exists in Marketing Consent with key ${existing.fieldKey || '—'}; refusing duplicate in-folder name.`,
        createBody,
      };
    }

    if (!folder.id) {
      return {
        action: 'create',
        field: planned,
        fullFieldKey,
        folderId: null,
        folderName: folder.name,
        reason: 'Folder will be created first on apply; field is then safe to create.',
        // createBody filled after folder create during apply
      };
    }

    return {
      action: 'create',
      field: planned,
      fullFieldKey,
      folderId: folder.id,
      folderName: folder.name,
      reason: 'No matching key or in-folder name; safe to create.',
      createBody,
    };
  });

  return {
    mode: 'dry-run',
    fetchedAt: new Date().toISOString(),
    folder,
    coachingApplicationFolderId: coachingFolderId,
    items,
    summary: {
      folderCreate: folder.action === 'create',
      toCreate: items.filter((item) => item.action === 'create').length,
      toSkip: items.filter((item) => item.action === 'skip').length,
      conflicts: items.filter((item) => item.action === 'conflict').length +
        (folder.action === 'conflict' ? 1 : 0),
    },
    mappingPreview: items.map((item) => ({
      payloadPath: item.field.payloadPath,
      name: item.field.name,
      fieldKey: item.fullFieldKey,
      dataType: item.field.dataType,
      fieldId: item.existing?.id ?? null,
      status: item.action,
      ...(item.field.options?.length ? { options: [...item.field.options] } : {}),
    })),
    segmentationNotes,
    notes,
  };
}

function folderIdFromCreateResponse(response: {
  customFieldFolder?: GhlCustomField;
  customField?: GhlCustomField;
}): string | null {
  const folder = response.customFieldFolder ?? response.customField;
  const id = asString(folder?.id);
  return id || null;
}

async function ensureMarketingConsentFolder(
  client: GhlClient,
  env: GhlEnv,
  plan: MarketingConsentFieldSetupPlan,
): Promise<{ id: string; name: string; created: boolean }> {
  if (plan.folder.action === 'reuse' && plan.folder.id) {
    return { id: plan.folder.id, name: plan.folder.name, created: false };
  }
  if (plan.folder.action === 'conflict') {
    throw new Error(`Cannot apply while folder conflict remains: ${plan.folder.reason}`);
  }

  try {
    const created = await client.createContactCustomFieldFolder({
      name: plan.folder.name,
    });
    const id = folderIdFromCreateResponse(created);
    if (!id) {
      throw new Error('Folder create returned no id.');
    }
    return { id, name: plan.folder.name, created: true };
  } catch (error) {
    // Duplicate folder name — recover existing ID when HighLevel returns it.
    if (error instanceof GhlApiError && error.status === 400) {
      const refreshed = await buildMarketingConsentFieldSetupPlan({
        ...env,
        customFieldFolderMarketingConsentId: null,
      });
      if (refreshed.folder.action === 'reuse' && refreshed.folder.id) {
        return {
          id: refreshed.folder.id,
          name: refreshed.folder.name,
          created: false,
        };
      }
    }
    throw error;
  }
}

export async function applyMarketingConsentFieldSetupPlan(
  env: GhlEnv,
  plan: MarketingConsentFieldSetupPlan,
): Promise<MarketingConsentFieldSetupPlan> {
  if (plan.summary.conflicts > 0 || plan.folder.action === 'conflict') {
    throw new Error('Refusing to apply while conflicts remain. Resolve conflicts and re-run dry-run.');
  }

  const client = new GhlClient(env, { allowWrites: true });
  const folder = await ensureMarketingConsentFolder(client, env, plan);

  let createdCount = 0;
  for (const item of plan.items) {
    if (item.action !== 'create') continue;
    const body = {
      name: item.field.name,
      dataType: item.field.dataType,
      model: 'contact' as const,
      parentId: folder.id,
      fieldKey: item.field.fieldKey,
      ...(item.field.options?.length ? { options: [...item.field.options] } : {}),
    };
    await client.createContactCustomField(body);
    createdCount += 1;
  }

  const refreshed = await buildMarketingConsentFieldSetupPlan({
    ...env,
    customFieldFolderMarketingConsentId: folder.id,
  });

  return {
    ...refreshed,
    mode: 'apply',
    notes: [
      ...refreshed.notes,
      `Apply completed. Folder ${folder.created ? 'created' : 'reused'}: ${folder.name} (${folder.id}).`,
      `Fields created in this run: ${createdCount}.`,
      'Set GHL_CUSTOM_FIELD_FOLDER_MARKETING_CONSENT_ID to the folder id, then register field IDs in MARKETING_CONSENT_FIELD_IDS.',
    ],
  };
}
