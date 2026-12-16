import { Injectable } from '@nestjs/common';
import { type OpportunityType, Prisma } from '@prisma/client';
import { ApiException } from '../common/api.exception';
import { pageMeta, toSkipTake } from '../common/pagination';
import { AppConfigService } from '../config/app-config.service';
import { CvService } from '../cv/cv.service';
import { MediaService } from '../media/media.service';
import { type OpportunityCardDto } from '../opportunities/opportunities.dto';
import {
  CARD_INCLUDE,
  openWhere,
  OpportunityViewsService,
} from '../opportunities/opportunity-views.service';
import { PlatformSettingsService } from '../feature-flags/platform-settings.service';
import { CURRENCY_KEY, DEFAULT_PRICE_MINOR, PRICE_KEY } from '../membership/membership.service';
import { priceLabel } from '../membership/membership.rules';
import { PrismaService } from '../prisma/prisma.service';

/** No tracking row ever exists for this id, so `cards()` returns signed-out cards. */
const ANONYMOUS_VIEWER = '00000000-0000-0000-0000-000000000000';
/** A profile is listed publicly (landing, sitemap) only when it is complete enough and its bio is public. */
const MIN_LISTED_COMPLETION = 60;

const strings = (v: Prisma.JsonValue): string[] =>
  Array.isArray(v) ? v.filter((s): s is string => typeof s === 'string') : [];

/** Signed-out cards carry no member state. */
function strip(card: OpportunityCardDto) {
  const { saved, tracking, ...rest } = card;
  void saved;
  void tracking;
  return rest;
}

/** Read-only, PUBLIC-only data for the public web (P3-M4). Nothing here reads a member's non-public data. */
@Injectable()
export class PublicWebService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly views: OpportunityViewsService,
    private readonly media: MediaService,
    private readonly config: AppConfigService,
    private readonly cv: CvService,
    private readonly settings: PlatformSettingsService,
  ) {}

  private listedProfiles(): Prisma.CreativeProfileWhereInput {
    return {
      handle: { not: null },
      onboardingCompletedAt: { not: null },
      completionPercent: { gte: MIN_LISTED_COMPLETION },
      user: { status: 'ACTIVE', deletedAt: null },
      // The BIO section defaults to PUBLIC; it is listed unless the member made it non-public.
      profileSectionVisibilities: { none: { section: 'BIO', visibility: { not: 'PUBLIC' } } },
    };
  }

  /** Discoverable creatives for the landing page (small limit) and the sitemap (up to 1000). */
  async creatives(limit: number) {
    const rows = await this.prisma.creativeProfile.findMany({
      where: this.listedProfiles(),
      include: { primaryDiscipline: { select: { name: true } } },
      orderBy: [{ completionPercent: 'desc' }, { id: 'asc' }],
      take: limit,
    });
    return Promise.all(
      rows.map(async (p) => ({
        handle: p.handle!,
        displayName: p.displayName,
        headline: p.headline,
        discipline: p.primaryDiscipline?.name ?? null,
        avatarUrl: await this.media.imageUrl(p.avatarMediaId, 600),
        updatedAt: p.updatedAt,
      })),
    );
  }

  private publicOpen(now: Date): Prisma.OpportunityWhereInput {
    return { AND: [openWhere(now), { isPublic: true }] };
  }

  async opportunities(
    q: { page: number; limit: number; type?: OpportunityType },
    now = new Date(),
  ) {
    const where: Prisma.OpportunityWhereInput = {
      AND: [this.publicOpen(now), ...(q.type ? [{ type: q.type }] : [])],
    };
    const [total, rows] = await Promise.all([
      this.prisma.opportunity.count({ where }),
      this.prisma.opportunity.findMany({
        where,
        include: CARD_INCLUDE,
        orderBy: [{ deadlineAt: { sort: 'asc', nulls: 'last' } }, { id: 'asc' }],
        ...toSkipTake(q),
      }),
    ]);
    const cards = await this.views.cards(rows, ANONYMOUS_VIEWER, now);
    return { items: cards.map(strip), meta: pageMeta(q, total) };
  }

  /** By slug. A public listing that has closed still answers (as closed) so shared links keep working. */
  async opportunity(slug: string, now = new Date()) {
    const row = await this.prisma.opportunity.findFirst({
      where: {
        slug: slug.toLowerCase(),
        isPublic: true,
        status: { in: ['PUBLISHED', 'CLOSED', 'EXPIRED'] },
      },
      include: CARD_INCLUDE,
    });
    if (!row) throw ApiException.notFound('That opportunity is not available.');
    const [card] = await this.views.cards([row], ANONYMOUS_VIEWER, now);
    const closed = row.status !== 'PUBLISHED' || (!!row.deadlineAt && row.deadlineAt <= now);
    return {
      ...strip(card!),
      closed,
      about: row.about,
      requirements: strings(row.requirements),
      benefits: strings(row.benefits),
      applicationMethod: row.applicationMethod,
      applicationUrl: row.applicationMethod === 'EXTERNAL_WEBSITE' ? row.applicationUrl : null,
      applicationDomain: row.applicationDomain,
      publishedAt: row.publishedAt,
      updatedAt: row.updatedAt,
      shareUrl: `${this.config.appLinkBaseUrl}/opportunities/${row.slug}`,
    };
  }

  async sitemap(now = new Date()) {
    const [creatives, opportunities, articles] = await Promise.all([
      this.creatives(1000),
      this.prisma.opportunity.findMany({
        where: this.publicOpen(now),
        select: { slug: true, updatedAt: true },
        orderBy: { id: 'asc' },
        take: 1000,
      }),
      this.prisma.article.findMany({
        where: { status: 'PUBLISHED', publishedAt: { lte: now } },
        select: { slug: true, updatedAt: true },
        orderBy: { id: 'asc' },
        take: 1000,
      }),
    ]);
    return {
      creatives: creatives.map((c) => ({ handle: c.handle, updatedAt: c.updatedAt })),
      opportunities,
      articles,
    };
  }

  /** Public article categories are the tags in use on live articles, with counts. */
  async articleCategories(now = new Date()) {
    const rows = await this.prisma.article.findMany({
      where: { status: 'PUBLISHED', publishedAt: { lte: now } },
      select: { tags: true },
      take: 1000,
    });
    const counts = new Map<string, number>();
    for (const r of rows) for (const t of r.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
    return [...counts.entries()]
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
  }

  /** The Pro price as the owner set it (never hard-coded in the web). */
  async pro() {
    const [minor, currency] = await Promise.all([
      this.settings.get<number>(PRICE_KEY, DEFAULT_PRICE_MINOR),
      this.settings.get<string>(CURRENCY_KEY, 'KES'),
    ]);
    return { priceLabel: priceLabel(minor, currency), priceMinor: minor, currency };
  }

  /** The shared CV / EPK behind a link, or 404 (the same answer for every refusal). */
  async sharedCv(handle: string, token: string) {
    const doc = await this.cv.publicDocument(handle.slice(0, 64), token.slice(0, 128));
    if (!doc) throw ApiException.notFound('This link is not available.');
    return doc;
  }
}
