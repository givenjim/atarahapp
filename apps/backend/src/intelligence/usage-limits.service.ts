import { Inject, Injectable } from '@nestjs/common';
import { Redis } from 'ioredis';
import { PlatformSettingsService } from '../feature-flags/platform-settings.service';
import { PrismaService } from '../prisma/prisma.service';
import { REDIS } from '../redis/redis.module';

export const SETTING_KEYS = {
  userPerMinute: 'ai.rate_limit.user_per_minute',
  globalPerMinute: 'ai.rate_limit.global_per_minute',
  capFree: 'ai.monthly_cap.free',
  capPro: 'ai.monthly_cap.pro',
  providerReference: 'ai.provider.reference',
  debugRetention: 'ai.debug_retention',
} as const;

/** Fallbacks used only when a setting row is missing. The real values live in `platform_settings`. */
export const LIMIT_FALLBACKS = {
  userPerMinute: 5,
  globalPerMinute: 120,
  capFree: 20,
  capPro: 200,
} as const;

export type AiPlan = 'FREE' | 'PRO';
export type LimitReason = 'USER_RATE' | 'GLOBAL_RATE' | 'MONTHLY_CAP';

export class AiLimitError extends Error {
  constructor(
    readonly reason: LimitReason,
    readonly retryAfterSeconds?: number,
  ) {
    super(`AI limit reached: ${reason}`);
    this.name = 'AiLimitError';
  }
}

export interface AiLimits {
  userPerMinute: number;
  globalPerMinute: number;
  monthlyCapFree: number;
  monthlyCapPro: number;
}

/** Outcomes that used a model call and therefore count against the monthly cap. */
export const CAP_COUNTED_OUTCOMES = [
  'OK',
  'REFUSED',
  'MODERATED_OUTPUT',
  'INVALID_OUTPUT',
] as const;

export const monthStartUtc = (now = new Date()): Date =>
  new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));

/**
 * Per-user and global per-minute limits (Redis counters, with an in-process fallback if Redis is down) and the monthly
 * cap per plan (counted from the usage log). All numbers come from `PlatformSetting`.
 */
@Injectable()
export class UsageLimitsService {
  private readonly local = new Map<string, { count: number; expires: number }>();

  constructor(
    private readonly settings: PlatformSettingsService,
    private readonly prisma: PrismaService,
    @Inject(REDIS) private readonly redis: Redis,
  ) {}

  async limits(): Promise<AiLimits> {
    const [userPerMinute, globalPerMinute, monthlyCapFree, monthlyCapPro] = await Promise.all([
      this.settings.get<number>(SETTING_KEYS.userPerMinute, LIMIT_FALLBACKS.userPerMinute),
      this.settings.get<number>(SETTING_KEYS.globalPerMinute, LIMIT_FALLBACKS.globalPerMinute),
      this.settings.get<number>(SETTING_KEYS.capFree, LIMIT_FALLBACKS.capFree),
      this.settings.get<number>(SETTING_KEYS.capPro, LIMIT_FALLBACKS.capPro),
    ]);
    return { userPerMinute, globalPerMinute, monthlyCapFree, monthlyCapPro };
  }

  capFor(limits: AiLimits, plan: AiPlan): number {
    return plan === 'PRO' ? limits.monthlyCapPro : limits.monthlyCapFree;
  }

  async usedThisMonth(userId: string, now = new Date()): Promise<number> {
    return this.prisma.aiInteraction.count({
      where: {
        userId,
        createdAt: { gte: monthStartUtc(now) },
        outcome: { in: [...CAP_COUNTED_OUTCOMES] },
      },
    });
  }

  /** Counts this attempt and throws `AiLimitError` when any limit is exceeded. Call before any model work. */
  async consume(userId: string, plan: AiPlan, now = new Date()): Promise<void> {
    const limits = await this.limits();
    const bucket = Math.floor(now.getTime() / 60_000);
    const [userCount, globalCount] = await Promise.all([
      this.bump(`ai:rl:u:${userId}:${bucket}`),
      this.bump(`ai:rl:g:${bucket}`),
    ]);
    const retry = 60 - Math.floor((now.getTime() / 1000) % 60);
    if (userCount > limits.userPerMinute) throw new AiLimitError('USER_RATE', retry);
    if (globalCount > limits.globalPerMinute) throw new AiLimitError('GLOBAL_RATE', retry);
    if ((await this.usedThisMonth(userId, now)) >= this.capFor(limits, plan)) {
      throw new AiLimitError('MONTHLY_CAP');
    }
  }

  private async bump(key: string): Promise<number> {
    try {
      const n = await this.redis.incr(key);
      if (n === 1) await this.redis.expire(key, 90);
      return n;
    } catch {
      const now = Date.now();
      const cur = this.local.get(key);
      if (!cur || cur.expires < now) {
        for (const [k, v] of this.local) if (v.expires < now) this.local.delete(k);
        this.local.set(key, { count: 1, expires: now + 90_000 });
        return 1;
      }
      cur.count += 1;
      return cur.count;
    }
  }
}
