import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Prisma, type CreativeOrganisation, type OrganisationStatus } from '@prisma/client';
import { type Queue } from 'bullmq';
import { randomBytes } from 'node:crypto';
import { AuditService } from '../audit/audit.service';
import { ApiException } from '../common/api.exception';
import { PrismaService } from '../prisma/prisma.service';
import {
  type AdminOrganisationDto,
  type AdminOrganisationsQueryDto,
  type AdminRisingTalentDto,
  type AdminRisingTalentQueryDto,
  type CreateRisingTalentDto,
  type DataQualityReportDto,
  type EndRisingTalentDto,
  type OrganisationFieldsDto,
  type OrgImportReportDto,
  type OrgImportResultDto,
  type RefreshQueuedDto,
  type StatsStatusDto,
  type UpdateOrganisationDto,
} from './economy.dto';
import { normaliseWebsite, orgSlug, TYPE_LABELS, validateOrgImport } from './economy.rules';
import { ECONOMY_REFRESH_JOB } from './economy-stats.service';

export interface AdminActor {
  userId: string;
  ip?: string | undefined;
  requestId?: string | undefined;
}

const isUnique = (e: unknown) =>
  e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002';

const STALE_STATS_HOURS = 48;
const SAMPLE = 25;

/** Staff operations for the creative economy layer (P3-M3). Every write is audited. */
@Injectable()
export class AdminEconomyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    @InjectQueue('economy') private readonly queue: Queue,
  ) {}

  private log(
    actor: AdminActor,
    action: string,
    entityType: string,
    entityId: string,
    before: unknown,
    after: unknown,
  ) {
    return this.audit.record({
      actorType: 'ADMIN',
      actorId: actor.userId,
      action,
      entityType,
      entityId,
      before,
      after,
      ip: actor.ip ?? null,
      requestId: actor.requestId ?? null,
    });
  }

  // ---- organisations ------------------------------------------------------------------------------------------

  private async toDto(o: CreativeOrganisation): Promise<AdminOrganisationDto> {
    const county = o.countyId
      ? await this.prisma.county.findUnique({ where: { id: o.countyId } })
      : null;
    return {
      id: o.id,
      name: o.name,
      type: o.type,
      typeLabel: TYPE_LABELS[o.type],
      town: o.town,
      verified: o.verified,
      county: county
        ? { id: county.id, code: county.code, name: county.name, number: county.sortOrder }
        : null,
      description: o.description,
      website: o.website,
      websiteDomain: o.websiteDomain,
      status: o.status,
      slug: o.slug,
      publishedAt: o.publishedAt?.toISOString() ?? null,
      importedAt: o.importedAt?.toISOString() ?? null,
      updatedAt: o.updatedAt.toISOString(),
    };
  }

  async listOrganisations(q: AdminOrganisationsQueryDto) {
    const where: Prisma.CreativeOrganisationWhereInput = {
      ...(q.status ? { status: q.status } : {}),
      ...(q.type ? { type: q.type } : {}),
      ...(q.countyId ? { countyId: q.countyId } : {}),
      ...(q.q ? { name: { contains: q.q, mode: 'insensitive' } } : {}),
    };
    const [rows, total] = await Promise.all([
      this.prisma.creativeOrganisation.findMany({
        where,
        orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      }),
      this.prisma.creativeOrganisation.count({ where }),
    ]);
    const counties = new Map(
      (
        await this.prisma.county.findMany({
          select: { id: true, code: true, name: true, sortOrder: true },
        })
      ).map((c) => [c.id, c]),
    );
    const items = rows.map((o) => {
      const c = o.countyId ? counties.get(o.countyId) : undefined;
      return {
        id: o.id,
        name: o.name,
        type: o.type,
        typeLabel: TYPE_LABELS[o.type],
        town: o.town,
        verified: o.verified,
        county: c ? { id: c.id, code: c.code, name: c.name, number: c.sortOrder } : null,
        description: o.description,
        website: o.website,
        websiteDomain: o.websiteDomain,
        status: o.status,
        slug: o.slug,
        publishedAt: o.publishedAt?.toISOString() ?? null,
        importedAt: o.importedAt?.toISOString() ?? null,
        updatedAt: o.updatedAt.toISOString(),
      } satisfies AdminOrganisationDto;
    });
    return { items, meta: { page: q.page, limit: q.limit, total } };
  }

  private async load(id: string): Promise<CreativeOrganisation> {
    const o = await this.prisma.creativeOrganisation.findUnique({ where: { id } });
    if (!o) throw ApiException.notFound('We could not find that organisation.');
    return o;
  }

  async getOrganisation(id: string): Promise<AdminOrganisationDto> {
    return this.toDto(await this.load(id));
  }

  private async assertCounty(countyId: string | null | undefined): Promise<void> {
    if (!countyId) return;
    if (!(await this.prisma.county.findUnique({ where: { id: countyId } }))) {
      throw ApiException.validation('That county does not exist.', { field: 'countyId' });
    }
  }

  private website(raw: string | null | undefined) {
    try {
      return normaliseWebsite(raw);
    } catch {
      throw ApiException.validation('Website must be a valid https:// address.', {
        field: 'website',
      });
    }
  }

  private async withUniqueSlug<T>(name: string, attempt: (slug: string) => Promise<T>): Promise<T> {
    for (let i = 0; i < 5; i += 1) {
      try {
        return await attempt(`${orgSlug(name)}-${randomBytes(3).toString('hex')}`);
      } catch (e) {
        if (!isUnique(e)) throw e;
      }
    }
    throw ApiException.conflict(
      'Could not create a unique address for that organisation. Try again.',
    );
  }

  /** New organisations are always DRAFT; publishing is a separate, audited step. */
  async createOrganisation(
    actor: AdminActor,
    dto: OrganisationFieldsDto,
  ): Promise<AdminOrganisationDto> {
    await this.assertCounty(dto.countyId);
    const site = this.website(dto.website);
    const created = await this.withUniqueSlug(dto.name, (slug) =>
      this.prisma.creativeOrganisation.create({
        data: {
          slug,
          name: dto.name,
          type: dto.type,
          countyId: dto.countyId ?? null,
          town: dto.town || null,
          description: dto.description || null,
          website: site?.url ?? null,
          websiteDomain: site?.domain ?? null,
          verified: dto.verified ?? false,
          createdById: actor.userId,
        },
      }),
    );
    await this.log(
      actor,
      'economy.organisation.create',
      'creative_organisation',
      created.id,
      null,
      {
        name: created.name,
        type: created.type,
        status: created.status,
      },
    );
    return this.toDto(created);
  }

  async updateOrganisation(
    actor: AdminActor,
    id: string,
    dto: UpdateOrganisationDto,
  ): Promise<AdminOrganisationDto> {
    const before = await this.load(id);
    if (dto.countyId !== undefined) await this.assertCounty(dto.countyId);
    const site = dto.website !== undefined ? this.website(dto.website) : undefined;
    const data: Prisma.CreativeOrganisationUpdateInput = {
      ...(dto.name !== undefined ? { name: dto.name } : {}),
      ...(dto.type !== undefined ? { type: dto.type } : {}),
      ...(dto.town !== undefined ? { town: dto.town || null } : {}),
      ...(dto.description !== undefined ? { description: dto.description || null } : {}),
      ...(dto.verified !== undefined ? { verified: dto.verified } : {}),
      ...(site !== undefined
        ? { website: site?.url ?? null, websiteDomain: site?.domain ?? null }
        : {}),
    };
    if (dto.countyId !== undefined) {
      if (!dto.countyId && before.status === 'PUBLISHED') {
        throw ApiException.invalidState(
          'A published organisation needs a county. Archive it first.',
        );
      }
      data.countyId = dto.countyId ?? null;
    }
    const after = await this.prisma.creativeOrganisation.update({ where: { id }, data });
    await this.log(
      actor,
      'economy.organisation.update',
      'creative_organisation',
      id,
      {
        name: before.name,
        type: before.type,
        countyId: before.countyId,
        website: before.website,
        verified: before.verified,
      },
      {
        name: after.name,
        type: after.type,
        countyId: after.countyId,
        website: after.website,
        verified: after.verified,
      },
    );
    return this.toDto(after);
  }

  private async transition(
    actor: AdminActor,
    id: string,
    to: OrganisationStatus,
    allowedFrom: OrganisationStatus[],
    action: string,
  ): Promise<AdminOrganisationDto> {
    const before = await this.load(id);
    if (!allowedFrom.includes(before.status)) {
      throw ApiException.invalidState(
        `An organisation that is ${before.status.toLowerCase()} cannot do that.`,
      );
    }
    if (to === 'PUBLISHED' && !before.countyId) {
      throw ApiException.invalidState(
        'Set a county before publishing: organisations are shown by county.',
      );
    }
    const won = await this.prisma.creativeOrganisation.updateMany({
      where: { id, status: before.status },
      data: { status: to, ...(to === 'PUBLISHED' ? { publishedAt: new Date() } : {}) },
    });
    if (won.count !== 1)
      throw ApiException.conflict('That organisation changed. Reload and try again.');
    await this.log(
      actor,
      action,
      'creative_organisation',
      id,
      { status: before.status },
      { status: to },
    );
    return this.toDto(await this.load(id));
  }

  publish(actor: AdminActor, id: string) {
    return this.transition(
      actor,
      id,
      'PUBLISHED',
      ['DRAFT', 'ARCHIVED'],
      'economy.organisation.publish',
    );
  }

  archive(actor: AdminActor, id: string) {
    return this.transition(
      actor,
      id,
      'ARCHIVED',
      ['DRAFT', 'PUBLISHED'],
      'economy.organisation.archive',
    );
  }

  // ---- CSV import ---------------------------------------------------------------------------------------------

  private async resolveImport(csv: string) {
    const report = validateOrgImport(csv);
    const counties = new Map(
      (await this.prisma.county.findMany({ select: { id: true, name: true } })).map((c) => [
        c.name.toLowerCase().replace(/[^a-z]/g, ''),
        c.id,
      ]),
    );
    const issues = [...report.issues];
    const resolved: Array<{
      row: (typeof report.rows)[number];
      countyId: string | null;
      exists: boolean;
    }> = [];
    for (const row of report.rows) {
      let countyId: string | null = null;
      if (row.county) {
        countyId = counties.get(row.county.toLowerCase().replace(/[^a-z]/g, '')) ?? null;
        if (!countyId) {
          issues.push({
            line: row.line,
            column: 'county',
            message: `"${row.county}" is not a county Atarah knows.`,
          });
          continue;
        }
      }
      const exists =
        (await this.prisma.creativeOrganisation.count({
          where: { name: { equals: row.name, mode: 'insensitive' }, countyId },
        })) > 0;
      resolved.push({ row, countyId, exists });
    }
    return { report, issues, resolved };
  }

  async previewImport(csv: string): Promise<OrgImportReportDto> {
    const { report, issues, resolved } = await this.resolveImport(csv);
    return {
      totalCount: report.totalCount,
      validCount: resolved.length,
      issues,
      preview: resolved.slice(0, 100).map((r) => ({
        line: r.row.line,
        name: r.row.name,
        type: r.row.type,
        county: r.row.county,
        alreadyExists: r.exists,
      })),
    };
  }

  /** Creates the valid rows as DRAFT. An import never publishes; rows that already exist are skipped. */
  async commitImport(actor: AdminActor, csv: string): Promise<OrgImportResultDto> {
    const { issues, resolved } = await this.resolveImport(csv);
    let created = 0;
    let skipped = 0;
    const now = new Date();
    for (const r of resolved) {
      if (r.exists) {
        skipped += 1;
        issues.push({ line: r.row.line, column: 'name', message: 'Already exists. Skipped.' });
        continue;
      }
      await this.withUniqueSlug(r.row.name, (slug) =>
        this.prisma.creativeOrganisation.create({
          data: {
            slug,
            name: r.row.name,
            type: r.row.type,
            countyId: r.countyId,
            town: r.row.town,
            description: r.row.description,
            website: r.row.website,
            websiteDomain: r.row.websiteDomain,
            status: 'DRAFT',
            importedAt: now,
            createdById: actor.userId,
          },
        }),
      );
      created += 1;
    }
    await this.log(actor, 'economy.organisation.import', 'creative_organisation', 'import', null, {
      created,
      skipped,
      invalid: issues.length,
    });
    return { created, skipped, issues };
  }

  // ---- rising talent ------------------------------------------------------------------------------------------

  async listRisingTalent(q: AdminRisingTalentQueryDto) {
    const active = q.active !== false;
    const where = { active };
    const [rows, total] = await Promise.all([
      this.prisma.risingTalentPick.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      }),
      this.prisma.risingTalentPick.count({ where }),
    ]);
    const profiles = await this.prisma.creativeProfile.findMany({
      where: { id: { in: rows.map((r) => r.profileId) } },
      select: {
        id: true,
        handle: true,
        displayName: true,
        locationVisibility: true,
        onboardingCompletedAt: true,
        county: { select: { name: true } },
        user: { select: { status: true, deletedAt: true } },
      },
    });
    const byId = new Map(profiles.map((p) => [p.id, p]));
    const items: AdminRisingTalentDto[] = rows.map((r) => {
      const p = byId.get(r.profileId);
      return {
        id: r.id,
        handle: p?.handle ?? '',
        displayName: p?.displayName ?? '(deleted member)',
        county: p?.county?.name ?? null,
        locationHidden: p?.locationVisibility === 'PRIVATE',
        reason: r.reason,
        active: r.active,
        eligible:
          !!p?.handle &&
          !!p.onboardingCompletedAt &&
          p.user.status === 'ACTIVE' &&
          !p.user.deletedAt,
        createdAt: r.createdAt.toISOString(),
        endedAt: r.endedAt?.toISOString() ?? null,
        endedReason: r.endedReason,
      };
    });
    return { items, meta: { page: q.page, limit: q.limit, total } };
  }

  async addRisingTalent(
    actor: AdminActor,
    dto: CreateRisingTalentDto,
  ): Promise<AdminRisingTalentDto> {
    const profile = await this.prisma.creativeProfile.findUnique({
      where: { handle: dto.handle },
      select: {
        id: true,
        userId: true,
        handle: true,
        onboardingCompletedAt: true,
        user: { select: { status: true, deletedAt: true } },
      },
    });
    if (
      !profile ||
      !profile.onboardingCompletedAt ||
      profile.user.status !== 'ACTIVE' ||
      profile.user.deletedAt
    ) {
      throw ApiException.notFound('We could not find an active member with that handle.');
    }
    if (profile.userId === actor.userId) {
      throw ApiException.forbidden('You cannot feature yourself.', { reason: 'SELF_ACTION' });
    }
    let pick;
    try {
      pick = await this.prisma.risingTalentPick.create({
        data: { profileId: profile.id, reason: dto.reason, pickedById: actor.userId },
      });
    } catch (e) {
      if (isUnique(e)) throw ApiException.conflict('That member is already featured.');
      throw e;
    }
    await this.log(actor, 'economy.rising_talent.add', 'rising_talent_pick', pick.id, null, {
      profileId: profile.id,
      reason: dto.reason,
    });
    return (await this.listRisingTalent({ page: 1, limit: 100, active: true })).items.find(
      (i) => i.id === pick.id,
    )!;
  }

  async endRisingTalent(
    actor: AdminActor,
    id: string,
    dto: EndRisingTalentDto,
  ): Promise<{ ended: true }> {
    const pick = await this.prisma.risingTalentPick.findUnique({ where: { id } });
    if (!pick) throw ApiException.notFound('We could not find that pick.');
    if (!pick.active) throw ApiException.invalidState('That pick has already ended.');
    const won = await this.prisma.risingTalentPick.updateMany({
      where: { id, active: true },
      data: {
        active: false,
        endedAt: new Date(),
        endedReason: dto.reason,
        endedById: actor.userId,
      },
    });
    if (won.count !== 1) throw ApiException.conflict('That pick changed. Reload and try again.');
    await this.log(
      actor,
      'economy.rising_talent.end',
      'rising_talent_pick',
      id,
      { active: true },
      { active: false, reason: dto.reason },
    );
    return { ended: true };
  }

  // ---- stats --------------------------------------------------------------------------------------------------

  async statsStatus(): Promise<StatsStatusDto> {
    const [agg, total] = await Promise.all([
      this.prisma.countyEcosystemStat.aggregate({
        _min: { computedAt: true },
        _sum: { creativesCount: true },
        _count: { _all: true },
      }),
      this.prisma.county.count({ where: { isActive: true } }),
    ]);
    return {
      lastComputedAt: agg._min.computedAt?.toISOString() ?? null,
      countiesWithStats: agg._count._all,
      countiesTotal: total,
      creatives: agg._sum.creativesCount ?? 0,
    };
  }

  /** Queues a rebuild on the worker (one at a time: the job id is fixed, so a second click while one waits is a no-op). */
  async triggerRefresh(actor: AdminActor): Promise<RefreshQueuedDto> {
    await this.queue.add(
      ECONOMY_REFRESH_JOB,
      {},
      { jobId: `${ECONOMY_REFRESH_JOB}-manual-${Math.floor(Date.now() / 60_000)}` },
    );
    await this.log(actor, 'economy.stats.refresh', 'county_ecosystem_stat', 'all', null, {
      queued: true,
    });
    return { queued: true };
  }

  // ---- data quality -------------------------------------------------------------------------------------------

  async dataQuality(now = new Date()): Promise<DataQualityReportDto> {
    const orgs = await this.prisma.creativeOrganisation.findMany({
      where: { status: { not: 'ARCHIVED' } },
      select: {
        id: true,
        name: true,
        status: true,
        countyId: true,
        website: true,
        verified: true,
        type: true,
      },
    });
    const sample = (rows: typeof orgs, detail?: (o: (typeof orgs)[number]) => string) =>
      rows
        .slice(0, SAMPLE)
        .map((o) => ({ id: o.id, label: o.name, detail: detail ? detail(o) : o.status }));
    const dupes = new Map<string, typeof orgs>();
    for (const o of orgs) {
      const key = `${o.name.toLowerCase().replace(/[^a-z0-9]/g, '')}|${o.countyId ?? ''}`;
      dupes.set(key, [...(dupes.get(key) ?? []), o]);
    }
    const duplicates = [...dupes.values()].filter((g) => g.length > 1).flat();

    const [counties, stats, picks] = await Promise.all([
      this.prisma.county.findMany({
        where: { isActive: true },
        select: { id: true, name: true },
        orderBy: { sortOrder: 'asc' },
      }),
      this.prisma.countyEcosystemStat.findMany({ select: { countyId: true, computedAt: true } }),
      this.listRisingTalent({ page: 1, limit: 100, active: true }),
    ]);
    const withPublished = new Set(
      orgs.filter((o) => o.status === 'PUBLISHED' && o.countyId).map((o) => o.countyId),
    );
    const statBy = new Map(stats.map((s) => [s.countyId, s.computedAt]));
    const cutoff = now.getTime() - STALE_STATS_HOURS * 3_600_000;
    const staleCounties = counties.filter((c) => {
      const at = statBy.get(c.id);
      return !at || at.getTime() < cutoff;
    });
    const noOrgCounties = counties.filter((c) => !withPublished.has(c.id));
    const ineligible = picks.items.filter((p) => !p.eligible);

    const check = (
      key: string,
      title: string,
      items: Array<{ id: string; label: string; detail: string | null }>,
      count = items.length,
    ) => ({
      key,
      title,
      count,
      items: items.slice(0, SAMPLE),
    });
    return {
      generatedAt: now.toISOString(),
      checks: [
        check('no_county', 'Organisations with no county', sample(orgs.filter((o) => !o.countyId))),
        check(
          'no_website',
          'Organisations with no website',
          sample(orgs.filter((o) => !o.website)),
        ),
        check(
          'unverified_published',
          'Published but not verified',
          sample(orgs.filter((o) => o.status === 'PUBLISHED' && !o.verified)),
        ),
        check(
          'drafts',
          'Drafts waiting for review',
          sample(orgs.filter((o) => o.status === 'DRAFT')),
        ),
        check(
          'duplicates',
          'Possible duplicates (same name and county)',
          sample(duplicates, (o) => `${o.status}`),
        ),
        check(
          'counties_no_orgs',
          'Counties with no published organisation',
          noOrgCounties.map((c) => ({ id: c.id, label: c.name, detail: null })),
        ),
        check(
          'stale_stats',
          `Counties whose figures are older than ${STALE_STATS_HOURS} hours`,
          staleCounties.map((c) => ({
            id: c.id,
            label: c.name,
            detail: statBy.get(c.id)?.toISOString() ?? 'never computed',
          })),
        ),
        check(
          'ineligible_picks',
          'Rising talent picks that can no longer be shown',
          ineligible.map((p) => ({ id: p.id, label: p.displayName, detail: p.handle })),
        ),
      ],
    };
  }
}
