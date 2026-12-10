/**
 * Server-only GoHighLevel environment loading.
 * Never import this module from Astro pages, React islands, or other browser code.
 */

export type GhlEnv = {
  apiToken: string;
  locationId: string;
  apiBaseUrl: string;
  apiVersion: string;
  expectedPipelineName: string;
  expectedStageName: string;
  expectedFolderName: string;
  expectedMarketingConsentFolderName: string;
  pipelineId: string | null;
  pipelineStageNewApplicationId: string | null;
  customFieldFolderCoachingApplicationId: string | null;
  customFieldFolderMarketingConsentId: string | null;
};

export type GhlSubmissionMode = 'off' | 'dry-run' | 'live';

export type GhlSubmissionEnv = GhlEnv & {
  submissionMode: GhlSubmissionMode;
  contactSource: string;
  pipelineId: string;
  pipelineStageNewApplicationId: string;
};

function read(name: string): string {
  return (process.env[name] ?? '').trim();
}

function requireValue(name: string, value: string): string {
  if (!value) {
    throw new Error(
      `Missing required environment variable ${name}. Add it to the local .env file (never commit the real value).`,
    );
  }
  return value;
}

function parseSubmissionMode(raw: string): GhlSubmissionMode {
  if (raw === 'live' || raw === 'dry-run' || raw === 'off') return raw;
  // Back-compat: GHL_LIVE_SUBMISSIONS=YES enables live writes.
  if (read('GHL_LIVE_SUBMISSIONS') === 'YES') return 'live';
  return 'off';
}

/** Load and validate GHL env. Does not log secret values. */
export function loadGhlEnv(): GhlEnv {
  const apiToken = requireValue('GHL_API_TOKEN', read('GHL_API_TOKEN'));
  const locationId = requireValue('GHL_LOCATION_ID', read('GHL_LOCATION_ID'));

  return {
    apiToken,
    locationId,
    apiBaseUrl: read('GHL_API_BASE_URL') || 'https://services.leadconnectorhq.com',
    apiVersion: read('GHL_API_VERSION') || 'v3',
    expectedPipelineName: read('GHL_EXPECTED_PIPELINE_NAME') || 'Online Coaching',
    expectedStageName: read('GHL_EXPECTED_STAGE_NAME') || 'New Application',
    expectedFolderName: read('GHL_EXPECTED_FOLDER_NAME') || 'Coaching Application',
    expectedMarketingConsentFolderName:
      read('GHL_EXPECTED_MARKETING_CONSENT_FOLDER_NAME') || 'Marketing Consent',
    pipelineId: read('GHL_PIPELINE_ID') || null,
    pipelineStageNewApplicationId: read('GHL_PIPELINE_STAGE_NEW_APPLICATION_ID') || null,
    customFieldFolderCoachingApplicationId:
      read('GHL_CUSTOM_FIELD_FOLDER_COACHING_APPLICATION_ID') || null,
    customFieldFolderMarketingConsentId:
      read('GHL_CUSTOM_FIELD_FOLDER_MARKETING_CONSENT_ID') || null,
  };
}

/** Env required to process live or dry-run application submissions. */
export function loadGhlSubmissionEnv(): GhlSubmissionEnv {
  const base = loadGhlEnv();
  const pipelineId = requireValue('GHL_PIPELINE_ID', base.pipelineId ?? '');
  const pipelineStageNewApplicationId = requireValue(
    'GHL_PIPELINE_STAGE_NEW_APPLICATION_ID',
    base.pipelineStageNewApplicationId ?? '',
  );

  return {
    ...base,
    pipelineId,
    pipelineStageNewApplicationId,
    submissionMode: parseSubmissionMode(read('GHL_SUBMISSION_MODE')),
    contactSource: read('GHL_CONTACT_SOURCE') || 'ØVERR1DE Website Application',
  };
}

/** Safe summary for logs — never includes the API token. */
export function describeGhlEnv(env: GhlEnv): Record<string, string | boolean> {
  return {
    apiBaseUrl: env.apiBaseUrl,
    apiVersion: env.apiVersion,
    locationIdConfigured: Boolean(env.locationId),
    locationIdLength: String(env.locationId.length),
    apiTokenConfigured: Boolean(env.apiToken),
    apiTokenLength: String(env.apiToken.length),
    expectedPipelineName: env.expectedPipelineName,
    expectedStageName: env.expectedStageName,
    expectedFolderName: env.expectedFolderName,
    expectedMarketingConsentFolderName: env.expectedMarketingConsentFolderName,
    pipelineIdConfigured: Boolean(env.pipelineId),
    stageIdConfigured: Boolean(env.pipelineStageNewApplicationId),
    folderIdConfigured: Boolean(env.customFieldFolderCoachingApplicationId),
    marketingConsentFolderIdConfigured: Boolean(env.customFieldFolderMarketingConsentId),
  };
}
