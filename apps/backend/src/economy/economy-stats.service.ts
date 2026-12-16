import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { type StoredDiscipline } from './economy.rules';

export const ECONOMY_REFRESH_JOB = 'economy-refresh-stats';

/**
 * Rebuilds `county_ecosystem_stats` (P3-M3). Raw counts are stored; the "Fewer than 5" rule is applied when they are read.
 *
 * Who is counted: members who finished onboarding, have a handle, an ACTIVE account and a county, and whose location
 * visibility is not PRIVATE. Members who hide their county are never counted anywhere (Master Prompt P3-M3, 6.2).
 * Staff and signed-in members are the only readers, so PUBLIC and MEMBERS both count.
 */
@Injectable()
export class EconomyStatsService {
  private readonly log = new Logger(EconomyStatsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async refresh(
    now = new Date(),
  ): Promise<{ counties: number; creatives: number; computedAt: Date }> {
    const [counties, creatives, disciplines, orgs, opps] = await Promise.all([
      this.prisma.county.findMany({ where: { isActive: true }, select: { id: true } }),
      this.prisma.$queryRaw<Array<{ id: string; n: number }>>(Prisma.sql`
        SELECT p."countyId" AS id, count(*)::int AS n
        FROM creative_profiles p JOIN users u ON u.id = p."userId"
        WHERE p."countyId" IS NOT NULL AND p."locationVisibility"::text <> 'PRIVATE'
          AND p."onboardingCompletedAt" IS NOT NULL AND p.handle IS NOT NULL
          AND u.status::text = 'ACTIVE' AND u."deletedAt" IS NULL
        GROUP BY p."countyId"`),
      this.prisma.$queryRaw<
        Array<{ countyId: string; disciplineId: string; name: string; slug: string; n: number }>
      >(Prisma.sql`
        SELECT p."countyId", d.id AS "disciplineId", d.name, d.slug, count(DISTINCT p.id)::int AS n
        FROM creative_profiles p
        JOIN users u ON u.id = p."userId"
        JOIN creative_disciplines cd ON cd."profileId" = p.id
        JOIN disciplines d ON d.id = cd."disciplineId"
        WHERE p."countyId" IS NOT NULL AND p."locationVisibility"::text <> 'PRIVATE'
          AND p."onboardingCompletedAt" IS NOT NULL AND p.handle IS NOT NULL
          AND u.status::text = 'ACTIVE' AND u."deletedAt" IS NULL
        GROUP BY p."countyId", d.id, d.name, d.slug`),
      this.prisma.creativeOrganisation.groupBy({
        by: ['countyId'],
        where: { status: 'PUBLISHED', countyId: { not: null } },
        _count: { _all: true },
      }),
      this.prisma.opportunity.groupBy({
        by: ['countyId'],
        where: {
          status: 'PUBLISHED',
          countyId: { not: null },
          OR: [{ deadlineAt: null }, { deadlineAt: { gt: now } }],
        },
        _count: { _all: true },
      }),
    ]);

    const creativesBy = new Map(creatives.map((r) => [r.id, r.n]));
    const orgsBy = new Map(orgs.map((r) => [r.countyId!, r._count._all]));
    const oppsBy = new Map(opps.map((r) => [r.countyId!, r._count._all]));
    const discBy = new Map<string, StoredDiscipline[]>();
    for (const r of disciplines) {
      const list = discBy.get(r.countyId) ?? [];
      list.push({ disciplineId: r.disciplineId, name: r.name, slug: r.slug, count: r.n });
      discBy.set(r.countyId, list);
    }

    let total = 0;
    await this.prisma.$transaction(async (tx) => {
      for (const c of counties) {
        const n = creativesBy.get(c.id) ?? 0;
        total += n;
        const data = {
          creativesCount: n,
          organisationsCount: orgsBy.get(c.id) ?? 0,
          openOpportunitiesCount: oppsBy.get(c.id) ?? 0,
          disciplines: (discBy.get(c.id) ?? []).sort(
            (a, b) => b.count - a.count || a.name.localeCompare(b.name),
          ) as unknown as Prisma.InputJsonValue,
          computedAt: now,
        };
        await tx.countyEcosystemStat.upsert({
          where: { countyId: c.id },
          create: { countyId: c.id, ...data },
          update: data,
        });
      }
    });
    this.log.log(`County ecosystem stats refreshed for ${counties.length} counties`);
    return { counties: counties.length, creatives: total, computedAt: now };
  }
}
