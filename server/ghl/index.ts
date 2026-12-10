/** Server-only GoHighLevel helpers. Do not import from client-side Astro/React code. */

export { loadGhlEnv, loadGhlSubmissionEnv, describeGhlEnv, type GhlEnv } from './env.ts';
export { GhlClient, GhlApiError } from './client.ts';
export { discoverGhlSetup } from './discover.ts';
export { coachingApplicationFields, expectedFieldKey } from './fieldCatalog.ts';
export {
  buildCustomFieldSetupPlan,
  applyCustomFieldSetupPlan,
} from './setupCustomFields.ts';
export { VERIFIED_FIELD_MAPPING, fieldIdByPayloadPath } from './verifiedFieldMapping.ts';
export {
  VERIFIED_MARKETING_CONSENT_FOLDER,
  VERIFIED_MARKETING_CONSENT_FIELD_MAPPING,
  MARKETING_CONSENT_FIELD_IDS,
  marketingConsentFieldIdByPayloadPath,
} from './verifiedMarketingConsentMapping.ts';
export {
  buildMarketingConsentFieldSetupPlan,
  applyMarketingConsentFieldSetupPlan,
} from './setupMarketingConsentFields.ts';
export { mapPayloadToCustomFields } from './mapPayloadToCustomFields.ts';
export { validateSubmissionPayload } from './validatePayload.ts';
export { submitApplicationToGhl } from './submitApplicationToGhl.ts';
export type {
  GhlCustomField,
  GhlDiscoveryReport,
  GhlPipeline,
  GhlPipelineStage,
} from './types.ts';
