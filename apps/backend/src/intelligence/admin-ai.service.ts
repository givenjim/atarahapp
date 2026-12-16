import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ApiException } from '../common/api.exception';
import { AppConfigService } from '../config/app-config.service';
import { FeatureFlagService } from '../feature-flags/feature-flag.service';
import { PlatformSettingsService } from '../feature-flags/platform-settings.service';
import { PrismaService } from '../prisma/prisma.service';
import { AI_FLAG_KEYS, CAPABILITIES, CAPABILITY_IDS } from './capabilities';
import {
  type AiCapabilityUsageDto,
  type AiSettingsDto,
  type AiUsageDto,
  type SetAiLimitsDto,
} from './intelligence.dto';
import { SETTING_KEYS, UsageLimitsService } from './usage-limits.service';

const DAY_MS = 86_400_000;
const MAX_RANGE_DAYS = 366;

type Actor = { id: string; ip?: string; requestId?: string };

/**
 * Admin side of AI: switches, limits and usage. Everything returned about usage is an aggregate; there is no query that
 * returns a member's prompt or output, and (outside the dev-only debug window) none is stored.
 */
@Injectable()
export class AdminAiService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly flags: FeatureFlagService,
    private readonly settings: PlatformSettingsService,
    private readonly limits: UsageLimitsService,
    private readonly config: AppConfigService,
  ) {}

  async getSettings(
    activeProvider: { name: string; model: string; isFake: boolean } | null,
  ): Promise<AiSettingsDto> {
    const [all, limits, reference, debug] = await Promise.all([
      this.flags.list(),
      this.limits.limits(),
      this.settings.get<string>(SETTING_KEYS.providerReference, 'anthropic'),
      this.settings.get<boolean>(SETTING_KEYS.debugRetention, false),
    ]);
    const byKey = new Map(all.map((f) => [f.key, f]));
    const flags = AI_FLAG_KEYS.filter((k) => byKey.has(k)).map((k) => ({
      key: k,
      description: byKey.get(k)!.description,
      enabled: byKey.get(k)!.enabled,
      capabilities: CAPABILITY_IDS.filter((c) => CAPABILITIES[c].flag === k),
    }));
    return {
      provider: {
        active: activeProvider?.name ?? 'none',
        model: activeProvider?.model ?? this.config.ai.model,
        keyConfigured: this.config.ai.apiKey.length > 0,
        reference,
        testMode: activeProvider?.isFake ?? false,
      },
      flags,
      limits: {
        ...limits,
        debugRetention: debug === true,
        debugRetentionEffective: debug === true && this.config.environment === 'dev',
      },
    };
  }

  async setFlag(key: string, enabled: boolean, actor: Actor) {
    if (!AI_FLAG_KEYS.includes(key)) throw ApiException.notFound('That is not an AI switch.');
    return this.flags.set(key, enabled, actor);
  }

  async setLimits(dto: SetAiLimitsDto, actor: Actor): Promise<void> {
    const entries: Array<[string, number | boolean | undefined]> = [
      [SETTING_KEYS.userPerMinute, dto.userPerMinute],
      [SETTING_KEYS.globalPerMinute, dto.globalPerMinute],
      [SETTING_KEYS.capFree, dto.monthlyCapFree],
      [SETTING_KEYS.capPro, dto.monthlyCapPro],
      [SETTING_KEYS.debugRetention, dto.debugRetention],
    ];
    for (const [key, value] of entries) {
      if (value !== undefined) await this.settings.set(key, value, actor);
    }
  }

  /** Aggregates only. */
  async usage(q: { from?: string; to?: string }): Promise<AiUsageDto> {
    const to = q.to ? new Date(q.to) : new Date();
    const from = q.from ? new Date(q.from) : new Date(to.getTime() - 30 * DAY_MS);
    if (!(from < to)) throw ApiException.validation('The start must be before the end.');
    if (to.getTime() - from.getTime() > MAX_RANGE_DAYS * DAY_MS) {
      throw ApiException.validation(`Choose a range of at most ${MAX_RANGE_DAYS} days.`);
    }
    const where = { createdAt: { gte: from, lt: to } };
    const [groups, testMode, members, days] = await Promise.all([
      this.prisma.aiInteraction.groupBy({
        by: ['capability', 'outcome'],
        where,
        _count: { _all: true },
        _sum: { inputTokens: true, outputTokens: true },
        _avg: { latencyMs: true },
      }),
      this.prisma.aiInteraction.count({ where: { ...where, testMode: true } }),
      this.prisma.$queryRaw<Array<{ n: bigint }>>(Prisma.sql`
        SELECT COUNT(DISTINCT "userId") AS n FROM "ai_interactions"
        WHERE "createdAt" >= ${from} AND "createdAt" < ${to} AND "userId" IS NOT NULL`),
      this.prisma.$queryRaw<Array<{ d: string; n: bigint }>>(Prisma.sql`
        SELECT to_char(("createdAt" AT TIME ZONE 'Africa/Nairobi')::date, 'YYYY-MM-DD') AS d, COUNT(*) AS n
        FROM "ai_interactions" WHERE "createdAt" >= ${from} AND "createdAt" < ${to}
        GROUP BY 1 ORDER BY 1`),
    ]);

    const byOutcome: Record<string, number> = {};
    const caps = new Map<string, AiCapabilityUsageDto>();
    for (const g of groups) {
      const n = g._count._all;
      byOutcome[g.outcome] = (byOutcome[g.outcome] ?? 0) + n;
      const row =
        caps.get(g.capability) ??
        ({
          capability: g.capability,
          total: 0,
          ok: 0,
          blocked: 0,
          failed: 0,
          limited: 0,
          inputTokens: 0,
          outputTokens: 0,
          avgLatencyMs: 0,
        } satisfies AiCapabilityUsageDto);
      row.total += n;
      row.inputTokens += g._sum.inputTokens ?? 0;
      row.outputTokens += g._sum.outputTokens ?? 0;
      switch (g.outcome) {
        case 'OK':
          row.ok += n;
          row.avgLatencyMs = Math.round(g._avg.latencyMs ?? 0);
          break;
        case 'MODERATED_INPUT':
        case 'MODERATED_OUTPUT':
        case 'REFUSED':
          row.blocked += n;
          break;
        case 'INVALID_OUTPUT':
        case 'PROVIDER_ERROR':
          row.failed += n;
          break;
        default:
          row.limited += n;
      }
      caps.set(g.capability, row);
    }
    return {
      from: from.toISOString(),
      to: to.toISOString(),
      total: Object.values(byOutcome).reduce((a, b) => a + b, 0),
      uniqueMembers: Number(members[0]?.n ?? 0),
      testModeCalls: testMode,
      byCapability: [...caps.values()].sort((a, b) => a.capability.localeCompare(b.capability)),
      byOutcome,
      byDay: days.map((d) => ({ date: d.d, count: Number(d.n) })),
    };
  }
}
