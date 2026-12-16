import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { decideLaunchFlags } from '../../src/feature-flags/launch-flags';
import { FLAG_REGISTRY } from '../../src/feature-flags/flags.registry';

/**
 * `pnpm db:seed:launch-flags` (P3-M8). Applies the launch flag set to the database in ATARAH_DATABASE_URL.
 * Dry run unless `--apply` is passed. Refuses to run outside staging/production unless `--force`.
 * Credential gates read the process environment (see src/feature-flags/launch-flags.ts); the values themselves are
 * never printed or stored.
 */
async function main(): Promise<void> {
  const apply = process.argv.includes('--apply');
  const env = process.env.ATARAH_ENV ?? 'dev';
  if (!['staging', 'production'].includes(env) && !process.argv.includes('--force')) {
    throw new Error(
      `ATARAH_ENV=${env}: launch flags are for staging/production (use --force to override)`,
    );
  }
  const decisions = decideLaunchFlags(process.env);
  for (const d of decisions)
    console.log(`${d.enabled ? 'ON ' : 'OFF'} ${d.key.padEnd(30)} ${d.reason}`);
  if (!apply) {
    console.log('Dry run. Re-run with --apply to write.');
    return;
  }
  const prisma = new PrismaClient({ datasourceUrl: process.env.ATARAH_DATABASE_URL });
  try {
    for (const d of decisions) {
      const def = FLAG_REGISTRY.find((f) => f.key === d.key)!;
      await prisma.featureFlag.upsert({
        where: { key: d.key },
        update: { enabled: d.enabled },
        create: { key: d.key, description: def.description, phase: def.phase, enabled: d.enabled },
      });
    }
    console.log(`Applied ${decisions.length} flags.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});
