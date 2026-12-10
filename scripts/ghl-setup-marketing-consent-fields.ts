/**
 * Idempotent Marketing Consent custom-field folder + field setup.
 *
 * Default (safe):
 *   npm run ghl:setup-marketing-consent-fields
 *   npm run ghl:setup-marketing-consent-fields -- --dry-run
 *
 * Apply (requires explicit approval after dry-run review):
 *   GHL_ALLOW_WRITES=YES npm run ghl:setup-marketing-consent-fields -- --apply
 *
 * Never modifies Coaching Application fields. Never prints GHL_API_TOKEN.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describeGhlEnv, loadGhlEnv } from '../server/ghl/env.ts';
import { GhlApiError } from '../server/ghl/client.ts';
import {
  applyMarketingConsentFieldSetupPlan,
  buildMarketingConsentFieldSetupPlan,
  type MarketingConsentFieldSetupPlan,
} from '../server/ghl/setupMarketingConsentFields.ts';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(rootDir, '.ghl-discovery');

function parseArgs(argv: string[]) {
  const apply = argv.includes('--apply');
  const dryRun = argv.includes('--dry-run') || !apply;
  return { apply, dryRun: apply ? false : dryRun };
}

function printPlan(plan: MarketingConsentFieldSetupPlan): void {
  console.log(`Mode: ${plan.mode}`);
  console.log(
    `Folder: [${plan.folder.action.toUpperCase()}] ${plan.folder.name}` +
      (plan.folder.id ? ` (${plan.folder.id})` : ' (id pending create)'),
  );
  console.log(`  reason: ${plan.folder.reason}`);
  if (plan.coachingApplicationFolderId) {
    console.log(
      `Coaching Application folder (untouched): ${plan.coachingApplicationFolderId}`,
    );
  }
  console.log('');
  console.log(
    `Summary: folderCreate=${plan.summary.folderCreate} create=${plan.summary.toCreate} skip=${plan.summary.toSkip} conflicts=${plan.summary.conflicts}`,
  );
  console.log('');

  for (const item of plan.items) {
    console.log(
      `[${item.action.toUpperCase()}] ${item.field.name} (${item.field.dataType}) key=${item.fullFieldKey}`,
    );
    console.log(`  payload: ${item.field.payloadPath}`);
    console.log(`  folder: ${item.folderName}`);
    if (item.field.options?.length) {
      console.log(`  options: ${item.field.options.map((o) => JSON.stringify(o)).join(' · ')}`);
    }
    if (item.existing) {
      console.log(
        `  existing: id=${item.existing.id} key=${item.existing.fieldKey} type=${item.existing.dataType} parent=${item.existing.parentId ?? 'none'}`,
      );
    }
    console.log(`  reason: ${item.reason}`);
    if (item.field.notes?.length) {
      for (const note of item.field.notes) console.log(`  note: ${note}`);
    }
    console.log('');
  }

  console.log('Campaign segmentation / withdrawals');
  for (const note of plan.segmentationNotes) console.log(`  • ${note}`);
  console.log('');
  console.log('Notes');
  for (const note of plan.notes) console.log(`  • ${note}`);
}

async function writeOutputs(plan: MarketingConsentFieldSetupPlan): Promise<void> {
  await mkdir(outDir, { recursive: true });
  const planPath = path.join(outDir, 'setup-marketing-consent-fields-plan.json');
  const mappingPath = path.join(outDir, 'marketing-consent-field-mapping.json');

  await writeFile(planPath, `${JSON.stringify(plan, null, 2)}\n`, 'utf8');
  await writeFile(
    mappingPath,
    `${JSON.stringify(
      {
        updatedAt: plan.fetchedAt,
        mode: plan.mode,
        folder: plan.folder,
        coachingApplicationFolderId: plan.coachingApplicationFolderId,
        fields: plan.mappingPreview,
        segmentationNotes: plan.segmentationNotes,
      },
      null,
      2,
    )}\n`,
    'utf8',
  );

  console.log(`Plan written to ${path.relative(rootDir, planPath)}`);
  console.log(`Mapping preview written to ${path.relative(rootDir, mappingPath)}`);
}

async function main(): Promise<void> {
  const { apply } = parseArgs(process.argv.slice(2));
  const env = loadGhlEnv();

  console.log('Environment check (secrets redacted):');
  console.log(JSON.stringify(describeGhlEnv(env), null, 2));
  console.log('');

  let plan = await buildMarketingConsentFieldSetupPlan(env);

  if (!apply) {
    printPlan(plan);
    await writeOutputs(plan);
    console.log('');
    console.log('Dry-run only. No HighLevel folders or fields were created, updated, or deleted.');
    console.log('To apply after you approve this dry-run:');
    console.log('  GHL_ALLOW_WRITES=YES npm run ghl:setup-marketing-consent-fields -- --apply');
    return;
  }

  if (process.env.GHL_ALLOW_WRITES !== 'YES') {
    throw new Error(
      'Refusing to write: set GHL_ALLOW_WRITES=YES and pass --apply after reviewing the dry-run.',
    );
  }

  if (plan.summary.conflicts > 0 || plan.folder.action === 'conflict') {
    printPlan(plan);
    await writeOutputs(plan);
    throw new Error('Dry-run reported conflicts. Resolve them before applying.');
  }

  console.log(
    `Applying folderCreate=${plan.summary.folderCreate} fieldCreate=${plan.summary.toCreate}...`,
  );
  plan = await applyMarketingConsentFieldSetupPlan(env, plan);
  printPlan(plan);
  await writeOutputs(plan);
  console.log('');
  console.log(
    'Apply finished. Review marketing-consent-field-mapping.json, then set GHL_CUSTOM_FIELD_FOLDER_MARKETING_CONSENT_ID and MARKETING_CONSENT_FIELD_IDS.',
  );
}

main().catch((error: unknown) => {
  if (error instanceof GhlApiError) {
    console.error(`Setup failed: HTTP ${error.status} on ${error.path}`);
  } else if (error instanceof Error) {
    console.error(`Setup failed: ${error.message}`);
  } else {
    console.error('Setup failed with an unknown error.');
  }
  process.exitCode = 1;
});
