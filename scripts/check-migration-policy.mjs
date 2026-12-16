#!/usr/bin/env node
// Expand/contract migration policy (P3-M8, DEC-275).
//
// A release may be rolled back to the previous application version while the NEW schema stays in place, so every normal
// migration must be an EXPAND step: it may add tables, columns (nullable or with a default), indexes and constraints that
// the old code tolerates. Anything that breaks the previous version is a CONTRACT step and must ship in its own migration
// directory whose name contains "_contract" (for example 20270101000000_contract_drop_legacy_x), one full release after
// the code stopped using the old shape.
//
//   node scripts/check-migration-policy.mjs               check every migration (informational baseline)
//   node scripts/check-migration-policy.mjs --base <ref>  check only migrations added or changed since <ref> (CI)
//
// Exit 1 when a non-contract migration holds a breaking statement. An individual statement can be accepted with a
// comment `-- policy-ok: <reason>` on the line before it (the reason is reviewed in the pull request).
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = 'apps/backend/prisma/migrations';
const BREAKING = [
  [/\bDROP\s+TABLE\b/i, 'DROP TABLE'],
  [/\bDROP\s+COLUMN\b/i, 'DROP COLUMN'],
  [/\bDROP\s+TYPE\b/i, 'DROP TYPE'],
  [/\bRENAME\s+(TO|COLUMN)\b/i, 'RENAME'],
  [/\bALTER\s+COLUMN\s+\S+\s+(SET\s+DATA\s+)?TYPE\b/i, 'ALTER COLUMN TYPE'],
  [/\bALTER\s+COLUMN\s+\S+\s+SET\s+NOT\s+NULL\b/i, 'SET NOT NULL on an existing column'],
  [/\bDROP\s+VALUE\b/i, 'DROP enum VALUE'],
  [/^\s*TRUNCATE\b/i, 'TRUNCATE'],
  [/\bDELETE\s+FROM\b/i, 'DELETE FROM (data change; confirm it is safe for the old code)'],
];

function findBreaking(sql) {
  const lines = sql.split(/\r?\n/);
  const hits = [];
  lines.forEach((line, i) => {
    if (line.trim().startsWith('--')) return;
    if (i > 0 && /--\s*policy-ok:/i.test(lines[i - 1])) return;
    for (const [re, label] of BREAKING)
      if (re.test(line)) hits.push({ line: i + 1, label, text: line.trim() });
  });
  return hits;
}

function main() {
  const baseIdx = process.argv.indexOf('--base');
  let dirs = readdirSync(root, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);
  if (baseIdx > -1) {
    const base = process.argv[baseIdx + 1];
    const changed = execFileSync(
      'git',
      ['diff', '--name-only', '--diff-filter=AM', `${base}...HEAD`, '--', root],
      { encoding: 'utf8' },
    )
      .split('\n')
      .filter(Boolean)
      .map((f) => f.split('/')[4]);
    dirs = dirs.filter((d) => changed.includes(d));
    console.log(`Checking ${dirs.length} migration(s) added or changed since ${base}.`);
  }
  let failed = 0;
  let contract = 0;
  for (const d of dirs) {
    const file = join(root, d, 'migration.sql');
    if (!existsSync(file)) continue;
    if (d.includes('_contract')) {
      contract++;
      continue;
    }
    const hits = findBreaking(readFileSync(file, 'utf8'));
    if (hits.length) {
      failed++;
      console.error(`NOT an expand-only migration: ${d}`);
      for (const h of hits) console.error(`  line ${h.line}: ${h.label}: ${h.text.slice(0, 100)}`);
    }
  }
  console.log(
    `${dirs.length} migration(s) checked, ${contract} contract step(s) skipped, ${failed} with breaking statements.`,
  );
  if (failed) {
    console.error(
      'Move breaking changes to a separate "_contract" migration in a later release, or justify a statement with "-- policy-ok: <reason>".',
    );
    process.exit(1);
  }
}

main();
