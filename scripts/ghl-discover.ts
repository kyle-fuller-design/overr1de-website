/**
 * Read-only HighLevel discovery CLI.
 *
 * Usage (from repo root, after filling .env):
 *   npm run ghl:discover
 *
 * Writes a sanitized JSON report to .ghl-discovery/latest.json (gitignored).
 * Never prints GHL_API_TOKEN.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describeGhlEnv, loadGhlEnv } from '../server/ghl/env.ts';
import { GhlApiError } from '../server/ghl/client.ts';
import { discoverGhlSetup } from '../server/ghl/discover.ts';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(rootDir, '.ghl-discovery');
const outFile = path.join(outDir, 'latest.json');

function printSummary(report: Awaited<ReturnType<typeof discoverGhlSetup>>): void {
  console.log('GoHighLevel discovery (read-only)');
  console.log(`Fetched at: ${report.fetchedAt}`);
  console.log('');

  console.log('Pipelines');
  if (!report.pipelines.length) {
    console.log('  (none returned)');
  }
  for (const pipeline of report.pipelines) {
    const mark = pipeline.matchExpected ? ' ★ expected' : '';
    console.log(`  - ${pipeline.name}  id=${pipeline.id}${mark}`);
    for (const stage of pipeline.stages) {
      const stageMark = stage.matchExpected ? ' ★ expected' : '';
      console.log(`      · ${stage.name}  id=${stage.id}${stageMark}`);
    }
  }

  console.log('');
  console.log(`Contact custom fields (${report.contactCustomFields.length})`);
  for (const field of report.contactCustomFields) {
    const folder = field.likelyFolder ? ' [folder?]' : '';
    const options =
      field.picklistOptions.length > 0
        ? ` options=${field.picklistOptions.length}`
        : '';
    console.log(
      `  - ${field.name}  type=${field.dataType}  key=${field.fieldKey || '—'}  id=${field.id}${folder}${options}`,
    );
  }

  console.log('');
  console.log(`Opportunity custom fields (${report.opportunityCustomFields.length})`);
  for (const field of report.opportunityCustomFields) {
    console.log(
      `  - ${field.name}  type=${field.dataType}  key=${field.fieldKey || '—'}  id=${field.id}`,
    );
  }

  console.log('');
  console.log(`Folder candidates (${report.folderCandidates.length})`);
  if (!report.folderCandidates.length) {
    console.log('  (none detected — see notes)');
  }
  for (const folder of report.folderCandidates) {
    const mark = folder.matchExpected ? ' ★ expected' : '';
    console.log(`  - ${folder.name}  id=${folder.id}  source=${folder.source}${mark}`);
  }

  console.log('');
  console.log('Notes');
  for (const note of report.notes) {
    console.log(`  • ${note}`);
  }
}

async function main(): Promise<void> {
  const env = loadGhlEnv();
  console.log('Environment check (secrets redacted):');
  console.log(JSON.stringify(describeGhlEnv(env), null, 2));
  console.log('');

  const report = await discoverGhlSetup(env);

  await mkdir(outDir, { recursive: true });
  await writeFile(outFile, `${JSON.stringify(report, null, 2)}\n`, 'utf8');

  printSummary(report);
  console.log('');
  console.log(`Full sanitized report written to ${path.relative(rootDir, outFile)}`);
  console.log('No HighLevel records were modified.');
}

main().catch((error: unknown) => {
  if (error instanceof GhlApiError) {
    console.error(`Discovery failed: HTTP ${error.status} on ${error.path}`);
  } else if (error instanceof Error) {
    console.error(`Discovery failed: ${error.message}`);
  } else {
    console.error('Discovery failed with an unknown error.');
  }
  process.exitCode = 1;
});
