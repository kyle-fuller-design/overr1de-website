/**
 * Idempotent Coaching Application custom-field setup.
 *
 * Default (safe):
 *   npm run ghl:setup-fields
 *   npm run ghl:setup-fields -- --dry-run
 *
 * Apply (requires explicit approval):
 *   GHL_ALLOW_WRITES=YES npm run ghl:setup-fields -- --apply
 *
 * Never prints GHL_API_TOKEN.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describeGhlEnv, loadGhlEnv } from '../server/ghl/env.ts';
import { GhlApiError } from '../server/ghl/client.ts';
import {
  applyCustomFieldSetupPlan,
  buildCustomFieldSetupPlan,
  type FieldSetupPlan,
} from '../server/ghl/setupCustomFields.ts';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(rootDir, '.ghl-discovery');

function parseArgs(argv: string[]) {
  const apply = argv.includes('--apply');
  const dryRun = argv.includes('--dry-run') || !apply;
  return { apply, dryRun: apply ? false : dryRun };
}

function printPlan(plan: FieldSetupPlan): void {
  console.log(`Mode: ${plan.mode}`);
  console.log(`Folder: ${plan.folder.name} (${plan.folder.id})`);
  console.log('');
  console.log('Submitted At / DATE_TIME');
  console.log(`  Labs-only per docs: ${plan.dateTimeSupport.labsOnlyPerDocs}`);
  console.log(`  Existing DATE_TIME fields: ${plan.dateTimeSupport.existingDateTimeFields}`);
  console.log(`  Existing DATE fields: ${plan.dateTimeSupport.existingDateFields}`);
  console.log(`  Strategy: ${plan.dateTimeSupport.submittedAtStrategy}`);
  console.log(`  ${plan.dateTimeSupport.recommendation}`);
  console.log('');
  console.log(
    `Summary: create=${plan.summary.toCreate} skip=${plan.summary.toSkip} conflicts=${plan.summary.conflicts}`,
  );
  console.log('');

  for (const item of plan.items) {
    const options =
      item.field.options?.length != null
        ? ` | options=${item.field.options.length}`
        : '';
    console.log(
      `[${item.action.toUpperCase()}] ${item.field.name} (${item.field.dataType}) key=${item.fullFieldKey}${options}`,
    );
    console.log(`  payload: ${item.field.payloadPath}`);
    console.log(`  folder: ${item.folderName}`);
    if (item.field.options?.length) {
      console.log(`  options: ${item.field.options.map((o) => JSON.stringify(o)).join(' · ')}`);
    }
    if (item.existing) {
      console.log(
        `  existing: id=${item.existing.id} key=${item.existing.fieldKey} type=${item.existing.dataType}`,
      );
    }
    console.log(`  reason: ${item.reason}`);
    if (item.field.notes?.length) {
      for (const note of item.field.notes) console.log(`  note: ${note}`);
    }
    console.log('');
  }

  console.log('Notes');
  for (const note of plan.notes) console.log(`  • ${note}`);
}

async function writeOutputs(plan: FieldSetupPlan): Promise<void> {
  await mkdir(outDir, { recursive: true });
  const planPath = path.join(outDir, 'setup-fields-plan.json');
  const mappingPath = path.join(outDir, 'field-mapping.json');

  await writeFile(planPath, `${JSON.stringify(plan, null, 2)}\n`, 'utf8');
  await writeFile(
    mappingPath,
    `${JSON.stringify(
      {
        updatedAt: plan.fetchedAt,
        mode: plan.mode,
        folder: plan.folder,
        fields: plan.mappingPreview,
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

  let plan = await buildCustomFieldSetupPlan(env);

  if (!apply) {
    printPlan(plan);
    await writeOutputs(plan);
    console.log('');
    console.log('Dry-run only. No HighLevel records were created, updated, or deleted.');
    console.log('To apply after review:');
    console.log('  GHL_ALLOW_WRITES=YES npm run ghl:setup-fields -- --apply');
    return;
  }

  if (process.env.GHL_ALLOW_WRITES !== 'YES') {
    throw new Error(
      'Refusing to write: set GHL_ALLOW_WRITES=YES and pass --apply after reviewing the dry-run.',
    );
  }

  if (plan.summary.conflicts > 0) {
    printPlan(plan);
    await writeOutputs(plan);
    throw new Error('Dry-run reported conflicts. Resolve them before applying.');
  }

  console.log(
    `Applying ${plan.summary.toCreate} create(s); skipping ${plan.summary.toSkip} existing field(s)...`,
  );
  plan = await applyCustomFieldSetupPlan(env, plan);
  printPlan(plan);
  await writeOutputs(plan);
  console.log('');
  console.log('Apply finished. Review field-mapping.json for payload → field ID mapping.');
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
