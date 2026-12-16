import { Injectable } from '@nestjs/common';
import { type OrganisationType, type Prisma } from '@prisma/client';
import { AnalyticsService } from '../analytics/analytics.service';
import { ApiException } from '../common/api.exception';
import { CreativesDiscoveryService } from '../discover/creatives-discovery.service';
import { type CreativeCardDto } from '../discover/discover.dto';
import { PrismaService } from '../prisma/prisma.service';
import {
  type CountyEcosystemDto,
  type CountyRefDto,
  type EconomyOverviewDto,
  type OrganisationCardDto,
  type OrganisationDetailDto,
} from './economy.dto';
import { disciplineBars, type StoredDiscipline, suppress, TYPE_LABELS } from './economy.rules';
import { EconomyStatsService } from './economy-stats.service';

export const COUNTRY_ISO = 'KE';

export const ORG_CARD_SELECT = {
  id: true,
  name: true,
  type: true,
  town: true,
  verified: true,
} satisfies Prisma.CreativeOrganisationSelect;

export const orgCard = (o: {
  id: string;
  name: string;
  type: OrganisationType;
  town: string | null;
  verified: boolean;
}): OrganisationCardDto => ({
  id: o.id,
  name: o.name,
  type: o.type,
  typeLabel: TYPE_LABELS[o.type],
  town: o.town,
  verified: o.verified,
});

/**
 * Member-facing reads of the creative economy layer (P3-M3). Everything here is built from the materialised
 * `county_ecosystem_stats` (counts of members already restricted by location visibility) with the small-count rule
 * applied on the way out, from published organisations only, and from curated picks whose county is shown.
 */
@Injectable()
export class EconomyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stats: EconomyStatsService,
    private readonly creatives: CreativesDiscoveryService,
    private readonly analytics: AnalyticsService,
  ) {}

  /** The first request on a fresh database has nothing to show; build the aggregates once instead of showing zeros. */
  private async ensureStats(): Promise<void> {
    if ((await this.prisma.countyEcosystemStat.count()) === 0) await this.stats.refresh();
  }

  private async kenyaCounties() {
    return this.prisma.county.findMany({
      where: { isActive: true, country: { isoCode: COUNTRY_ISO } },
      orderBy: { sortOrder: 'asc' },
      select: { id: true, code: true, name: true, sortOrder: true },
    });
  }

  async overview(): Promise<EconomyOverviewDto> {
    await this.ensureStats();
    const [counties, stats, country] = await Promise.all([
      this.kenyaCounties(),
      this.prisma.countyEcosystemStat.findMany(),
      this.prisma.country.findUnique({ where: { isoCode: COUNTRY_ISO } }),
    ]);
    const byCounty = new Map(stats.map((s) => [s.countyId, s]));
    let creatives = 0;
    let opps = 0;
    let orgs = 0;
    let computedAt: Date | null = null;
    const items = counties.map((c) => {
      const s = byCounty.get(c.id);
      creatives += s?.creativesCount ?? 0;
      opps += s?.openOpportunitiesCount ?? 0;
      orgs += s?.organisationsCount ?? 0;
      if (s && (computedAt === null || s.computedAt < computedAt)) computedAt = s.computedAt;
      return {
        id: c.id,
        code: c.code,
        name: c.name,
        number: c.sortOrder,
        creatives: suppress(s?.creativesCount ?? 0),
        organisations: s?.organisationsCount ?? 0,
        openOpportunities: s?.openOpportunitiesCount ?? 0,
      };
    });
    const at = computedAt as Date | null;
    return {
      country: { code: COUNTRY_ISO, name: country?.name ?? 'Kenya' },
      countiesCount: counties.length,
      creatives: suppress(creatives),
      openOpportunities: opps,
      organisations: orgs,
      computedAt: at ? at.toISOString() : null,
      counties: items,
    };
  }

  private async countyByCode(code: string): Promise<CountyRefDto> {
    const c = (await this.kenyaCounties()).find((x) => x.code === code.toUpperCase());
    if (!c) throw ApiException.notFound('We could not find that county.');
    return { id: c.id, code: c.code, name: c.name, number: c.sortOrder };
  }

  async countyRef(countyId: string): Promise<CountyRefDto | null> {
    const c = (await this.kenyaCounties()).find((x) => x.id === countyId);
    return c ? { id: c.id, code: c.code, name: c.name, number: c.sortOrder } : null;
  }

  async county(viewerId: string, code: string): Promise<CountyEcosystemDto> {
    await this.ensureStats();
    const c = await this.countyByCode(code);
    const [stat, orgs, risingTalent] = await Promise.all([
      this.prisma.countyEcosystemStat.findUnique({ where: { countyId: c.id } }),
      this.prisma.creativeOrganisation.findMany({
        where: { countyId: c.id, status: 'PUBLISHED' },
        orderBy: [{ verified: 'desc' }, { name: 'asc' }],
        take: 50,
        select: ORG_CARD_SELECT,
      }),
      this.risingTalent(c.code),
    ]);
    this.analytics.track('county_viewed', { countyId: c.id }, viewerId);
    return {
      county: c,
      creatives: suppress(stat?.creativesCount ?? 0),
      organisationsCount: stat?.organisationsCount ?? orgs.length,
      openOpportunities: stat?.openOpportunitiesCount ?? 0,
      computedAt: stat ? stat.computedAt.toISOString() : null,
      disciplines: disciplineBars((stat?.disciplines as unknown as StoredDiscipline[]) ?? []),
      organisations: orgs.map(orgCard),
      risingTalent,
    };
  }

  async organisation(viewerId: string, id: string): Promise<OrganisationDetailDto> {
    const o = await this.prisma.creativeOrganisation.findFirst({
      where: { id, status: 'PUBLISHED' },
    });
    if (!o) throw ApiException.notFound('We could not find that organisation.');
    const county = o.countyId ? await this.countyRef(o.countyId) : null;
    this.analytics.track('organisation_viewed', { organisationId: o.id }, viewerId);
    return {
      ...orgCard(o),
      county,
      description: o.description,
      website: o.website,
      websiteDomain: o.websiteDomain,
    };
  }

  /**
   * Curated picks, newest first. A pick is shown only while the member can be found (finished onboarding, handle, active
   * account). Scoped to a county, the member must also show their county: a pick of someone who hides it never appears
   * on a county page, because that would reveal where they live.
   */
  async risingTalent(countyCode?: string): Promise<CreativeCardDto[]> {
    const county = countyCode ? await this.countyByCode(countyCode) : undefined;
    const picks = await this.prisma.risingTalentPick.findMany({
      where: { active: true },
      orderBy: { createdAt: 'desc' },
      take: 200,
      select: { profileId: true, reason: true },
    });
    if (picks.length === 0) return [];
    const eligible = await this.prisma.creativeProfile.findMany({
      where: {
        id: { in: picks.map((p) => p.profileId) },
        onboardingCompletedAt: { not: null },
        handle: { not: null },
        user: { status: 'ACTIVE', deletedAt: null },
        ...(county ? { countyId: county.id, locationVisibility: { not: 'PRIVATE' as const } } : {}),
      },
      select: { id: true },
    });
    const ok = new Set(eligible.map((e) => e.id));
    const chosen = picks.filter((p) => ok.has(p.profileId)).slice(0, 24);
    return this.creatives.cardsFor(
      chosen.map((p) => p.profileId),
      new Map(chosen.map((p) => [p.profileId, p.reason])),
    );
  }
}
