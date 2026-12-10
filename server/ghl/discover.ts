import type { GhlEnv } from './env';
import { GhlClient } from './client';
import type { GhlCustomField, GhlDiscoveryReport, GhlPipeline } from './types';

function asString(value: unknown): string {
  return typeof value === 'string' ? value : value == null ? '' : String(value);
}

function isLikelyFolder(field: GhlCustomField): boolean {
  const documentType = asString(field.documentType).toLowerCase();
  const dataType = asString(field.dataType).toLowerCase();
  if (documentType === 'folder') return true;
  if (dataType === 'folder') return true;
  // Folders often lack a fieldKey / picklist and sit as named containers.
  if (!field.fieldKey && field.name && !field.picklistOptions?.length) {
    return dataType === '' || dataType === 'folder';
  }
  return false;
}

function normalizeField(field: GhlCustomField) {
  const parentId =
    asString(field.parentId) || asString(field.folderId) || null;
  return {
    id: asString(field.id),
    name: asString(field.name),
    fieldKey: asString(field.fieldKey),
    dataType: asString(field.dataType) || '(unknown)',
    parentId: parentId || null,
    picklistOptions: Array.isArray(field.picklistOptions)
      ? field.picklistOptions.map(asString)
      : [],
    likelyFolder: isLikelyFolder(field),
  };
}

function normalizePipelines(pipelines: GhlPipeline[] | undefined, env: GhlEnv) {
  return (pipelines ?? [])
    .map((pipeline) => {
      const name = asString(pipeline.name);
      return {
        id: asString(pipeline.id),
        name,
        matchExpected: namesEqual(name, env.expectedPipelineName),
        stages: (pipeline.stages ?? []).map((stage) => {
          const stageName = asString(stage.name);
          return {
            id: asString(stage.id),
            name: stageName,
            matchExpected: namesEqual(stageName, env.expectedStageName),
          };
        }),
      };
    })
    .filter((pipeline) => pipeline.id);
}

function namesEqual(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

function folderCandidatesFrom(
  fields: ReturnType<typeof normalizeField>[],
  source: 'contact' | 'opportunity',
  expectedFolderName: string,
) {
  return fields
    .filter(
      (field) =>
        field.likelyFolder || namesEqual(field.name, expectedFolderName),
    )
    .map((field) => ({
      id: field.id,
      name: field.name,
      source,
      matchExpected: namesEqual(field.name, expectedFolderName),
    }));
}

/** Read-only snapshot of pipelines, stages, and custom fields for local review. */
export async function discoverGhlSetup(env: GhlEnv): Promise<GhlDiscoveryReport> {
  const client = new GhlClient(env);
  const notes: string[] = [
    'This report is read-only. No HighLevel records were created, updated, or deleted.',
    'API token is never written to this report.',
  ];

  const [pipelinesResponse, contactFieldsResponse, opportunityFieldsResponse] =
    await Promise.all([
      client.listPipelines(),
      client.listCustomFields('contact'),
      client.listCustomFields('opportunity'),
    ]);

  const pipelines = normalizePipelines(pipelinesResponse.pipelines, env);
  const contactCustomFields = (contactFieldsResponse.customFields ?? []).map(normalizeField);
  const opportunityCustomFields = (opportunityFieldsResponse.customFields ?? []).map(
    normalizeField,
  );

  const folderCandidates = [
    ...folderCandidatesFrom(contactCustomFields, 'contact', env.expectedFolderName),
    ...folderCandidatesFrom(
      opportunityCustomFields,
      'opportunity',
      env.expectedFolderName,
    ),
  ];

  if (!pipelines.some((p) => p.matchExpected)) {
    notes.push(
      `No pipeline named "${env.expectedPipelineName}" was found. Confirm the name in HighLevel or update GHL_EXPECTED_PIPELINE_NAME.`,
    );
  }
  if (
    !pipelines.some((p) => p.stages.some((s) => s.matchExpected))
  ) {
    notes.push(
      `No stage named "${env.expectedStageName}" was found. Confirm the stage under Online Coaching.`,
    );
  }
  if (!folderCandidates.some((f) => f.matchExpected)) {
    notes.push(
      `No custom-field folder candidate named "${env.expectedFolderName}" was detected in the custom-fields list. Folders may only appear via parentId on fields — review contactCustomFields.parentId after fields exist.`,
    );
  }

  return {
    fetchedAt: new Date().toISOString(),
    mode: 'read-only',
    location: {
      idConfigured: Boolean(env.locationId),
      idLength: env.locationId.length,
    },
    pipelines,
    contactCustomFields,
    opportunityCustomFields,
    folderCandidates,
    notes,
  };
}
