import type { GhlEnv } from './env';
import { GhlClient } from './client';
import {
  coachingApplicationFields,
  expectedFieldKey,
  type PlannedCustomField,
} from './fieldCatalog';
import type { GhlCustomField } from './types';

export type FieldSetupAction = 'create' | 'skip' | 'conflict';

export type FieldSetupPlanItem = {
  action: FieldSetupAction;
  field: PlannedCustomField;
  fullFieldKey: string;
  folderId: string;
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

export type FieldSetupPlan = {
  mode: 'dry-run' | 'apply';
  fetchedAt: string;
  folder: { id: string; name: string };
  dateTimeSupport: {
    labsOnlyPerDocs: true;
    existingDateTimeFields: number;
    existingDateFields: number;
    submittedAtStrategy: 'TEXT';
    recommendation: string;
  };
  items: FieldSetupPlanItem[];
  summary: {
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
  }>;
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

function requireFolderId(env: GhlEnv): string {
  const folderId = env.customFieldFolderCoachingApplicationId;
  if (!folderId) {
    throw new Error(
      'Missing GHL_CUSTOM_FIELD_FOLDER_COACHING_APPLICATION_ID in .env. Populate it from discovery before setup.',
    );
  }
  return folderId;
}

export async function buildCustomFieldSetupPlan(env: GhlEnv): Promise<FieldSetupPlan> {
  const client = new GhlClient(env);
  const folderId = requireFolderId(env);

  const [fieldsResponse, objectResponse] = await Promise.all([
    client.listCustomFields('contact'),
    client.listContactObjectFields(),
  ]);

  const existingFields = fieldsResponse.customFields ?? [];
  const folders = objectResponse.folders ?? [];
  const folder = folders.find((entry) => asString(entry.id) === folderId);
  const folderName = folder ? asString(folder.name) : env.expectedFolderName;

  if (!folder) {
    throw new Error(
      `Configured folder ID was not found among contact custom-field folders. Expected name "${env.expectedFolderName}".`,
    );
  }
  if (folderName.toLowerCase() !== env.expectedFolderName.toLowerCase()) {
    throw new Error(
      `Folder ID points to "${folderName}", but GHL_EXPECTED_FOLDER_NAME is "${env.expectedFolderName}".`,
    );
  }

  const byKey = new Map<string, GhlCustomField>();
  const byNameInFolder = new Map<string, GhlCustomField>();
  for (const field of existingFields) {
    const key = asString(field.fieldKey).toLowerCase();
    if (key) byKey.set(key, field);
    if (parentOf(field) === folderId) {
      byNameInFolder.set(asString(field.name).toLowerCase(), field);
    }
  }

  const existingDateTimeFields = existingFields.filter(
    (field) => asString(field.dataType).toUpperCase() === 'DATE_TIME',
  ).length;
  const existingDateFields = existingFields.filter(
    (field) => asString(field.dataType).toUpperCase() === 'DATE',
  ).length;

  const notes: string[] = [
    'Legacy fields outside Coaching Application are never modified or deleted.',
    'Idempotency matches on contact.{fieldKey} first, then exact name inside the Coaching Application folder.',
    'Phone Country, Application Mode, and Application Source are intentionally omitted from this catalog.',
  ];

  const items: FieldSetupPlanItem[] = coachingApplicationFields.map((planned) => {
    const fullFieldKey = expectedFieldKey(planned.fieldKey);
    const existingByKey = byKey.get(fullFieldKey.toLowerCase());
    const existingByName = byNameInFolder.get(planned.name.toLowerCase());

    const createBody = {
      name: planned.name,
      dataType: planned.dataType,
      model: 'contact' as const,
      parentId: folderId,
      fieldKey: planned.fieldKey,
      ...(planned.options?.length ? { options: [...planned.options] } : {}),
    };

    if (existingByKey) {
      const existing = normalizeExisting(existingByKey);
      const inFolder = existing.parentId === folderId;
      if (inFolder && existing.name === planned.name) {
        return {
          action: 'skip',
          field: planned,
          fullFieldKey,
          folderId,
          folderName,
          existing,
          reason: 'Field key already exists in Coaching Application folder.',
        };
      }
      return {
        action: 'conflict',
        field: planned,
        fullFieldKey,
        folderId,
        folderName,
        existing,
        reason: inFolder
          ? `Field key exists in folder but name differs ("${existing.name}").`
          : `Field key already exists outside the Coaching Application folder (parentId=${existing.parentId ?? 'none'}).`,
        createBody,
      };
    }

    if (existingByName) {
      const existing = normalizeExisting(existingByName);
      return {
        action: 'conflict',
        field: planned,
        fullFieldKey,
        folderId,
        folderName,
        existing,
        reason: `Name "${planned.name}" already exists in Coaching Application with key ${existing.fieldKey || '—'}; refusing to create a duplicate name in-folder.`,
        createBody,
      };
    }

    return {
      action: 'create',
      field: planned,
      fullFieldKey,
      folderId,
      folderName,
      reason: 'No matching key or in-folder name; safe to create.',
      createBody,
    };
  });

  const summary = {
    toCreate: items.filter((item) => item.action === 'create').length,
    toSkip: items.filter((item) => item.action === 'skip').length,
    conflicts: items.filter((item) => item.action === 'conflict').length,
  };

  return {
    mode: 'dry-run',
    fetchedAt: new Date().toISOString(),
    folder: { id: folderId, name: folderName },
    dateTimeSupport: {
      labsOnlyPerDocs: true,
      existingDateTimeFields,
      existingDateFields,
      submittedAtStrategy: 'TEXT',
      recommendation:
        existingDateTimeFields === 0
          ? 'DATE_TIME is documented as Labs-only and is unused in this location. Use TEXT with a full ISO-8601 timestamp for Submitted At.'
          : 'DATE_TIME fields exist in this location; still prefer TEXT for Submitted At unless Labs DATE_TIME write support is confirmed for API creates.',
    },
    items,
    summary,
    mappingPreview: items.map((item) => ({
      payloadPath: item.field.payloadPath,
      name: item.field.name,
      fieldKey: item.fullFieldKey,
      dataType: item.field.dataType,
      fieldId: item.existing?.id ?? null,
      status: item.action,
    })),
    notes,
  };
}

export async function applyCustomFieldSetupPlan(
  env: GhlEnv,
  plan: FieldSetupPlan,
): Promise<FieldSetupPlan> {
  if (plan.summary.conflicts > 0) {
    throw new Error('Refusing to apply while conflicts remain. Resolve conflicts and re-run dry-run.');
  }

  const client = new GhlClient(env, { allowWrites: true });
  const appliedItems: FieldSetupPlanItem[] = [];

  for (const item of plan.items) {
    if (item.action !== 'create' || !item.createBody) {
      appliedItems.push(item);
      continue;
    }

    const response = await client.createContactCustomField(item.createBody);
    const created = response.customField;
    appliedItems.push({
      ...item,
      action: 'skip',
      reason: 'Created in this apply run.',
      existing: created
        ? {
            id: asString(created.id),
            name: asString(created.name),
            fieldKey: asString(created.fieldKey),
            dataType: asString(created.dataType),
            parentId: parentOf(created),
          }
        : item.existing,
    });
  }

  // Rebuild from live state so mapping IDs are authoritative after apply.
  const refreshed = await buildCustomFieldSetupPlan(env);
  return {
    ...refreshed,
    mode: 'apply',
    notes: [
      ...refreshed.notes,
      'Apply completed. Mapping field IDs reflect the live HighLevel state after creation.',
      `Created in this run: ${appliedItems.filter((item) => item.reason === 'Created in this apply run.').length}`,
    ],
  };
}
