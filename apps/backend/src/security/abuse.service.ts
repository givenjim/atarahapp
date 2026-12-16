import { Injectable, Logger } from '@nestjs/common';
import { AuditService } from '../audit/audit.service';
import { ApiException } from '../common/api.exception';
import { ErrorCode } from '../common/error-codes';
import { PlatformSettingsService } from '../feature-flags/platform-settings.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  assessContent,
  DEFAULT_DISPOSABLE_DOMAINS,
  DEFAULT_SPAM_LIMITS,
  findSignupClusters,
  normaliseForDuplicate,
  type SpamLimits,
  type SpamVerdict,
} from './spam.policy';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export const ABUSE_ACTIONS = {
  contentFlagged: 'abuse.content_flagged',
  contentBlocked: 'abuse.content_blocked',
  reportTargetVolume: 'abuse.report_target_volume',
  reporterVolume: 'abuse.reporter_volume',
  reportPlatformSpike: 'abuse.report_platform_spike',
  signupCluster: 'abuse.signup_cluster',
} as const;

export interface AbuseAlertView {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  detail: unknown;
  createdAt: Date;
}

/**
 * Abuse controls beyond the rate limits (P3-M6): spam heuristics for posts and comments, report-volume alerts and
 * sign-up cluster detection. Everything staff should look at lands in the append-only audit log (`abuse.*`) and as one
 * critical notification to staff who can resolve reports, at most once a day per subject.
 */
@Injectable()
export class AbuseService {
  private readonly logger = new Logger(AbuseService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: PlatformSettingsService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  private async limits(): Promise<SpamLimits> {
    const d = DEFAULT_SPAM_LIMITS;
    const [burst10Min, burstHour, duplicates, newAccountLinks, newAccountHours] = await Promise.all([
      this.settings.get<number>('abuse.post_burst_10min', d.burst10Min),
      this.settings.get<number>('abuse.post_burst_hour', d.burstHour),
      this.settings.get<number>('abuse.duplicate_posts_per_day', d.duplicates),
      this.settings.get<number>('abuse.new_account_links', d.newAccountLinks),
      this.settings.get<number>('abuse.new_account_hours', d.newAccountHours),
    ]);
    return { burst10Min, burstHour, duplicates, newAccountLinks, newAccountHours };
  }

  /** Gathers the signals for one new post or comment and returns the verdict without acting on it. */
  async assessNewContent(
    userId: string,
    body: string,
    kind: 'post' | 'comment',
    now = new Date(),
  ): Promise<SpamVerdict> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { createdAt: true },
    });
    if (!user) return { action: 'ALLOW', reasons: [] };
    const since = (ms: number) => new Date(now.getTime() - ms);
    const normalised = normaliseForDuplicate(body);
    const count = (from: Date) =>
      kind === 'post'
        ? this.prisma.post.count({ where: { authorId: userId, createdAt: { gte: from } } })
        : this.prisma.comment.count({ where: { authorId: userId, createdAt: { gte: from } } });
    const [recent10Min, recentHour, sameDay] = await Promise.all([
      count(since(10 * 60_000)),
      count(since(HOUR)),
      kind === 'post'
        ? this.prisma.post.findMany({
            where: { authorId: userId, createdAt: { gte: since(DAY) } },
            select: { body: true },
            take: 200,
          })
        : this.prisma.comment.findMany({
            where: { authorId: userId, createdAt: { gte: since(DAY) } },
            select: { body: true },
            take: 200,
          }),
    ]);
    const duplicatesDay = normalised
      ? sameDay.filter((r) => normaliseForDuplicate(r.body) === normalised).length
      : 0;
    return assessContent(
      {
        body,
        accountAgeHours: (now.getTime() - user.createdAt.getTime()) / HOUR,
        recent10Min,
        recentHour,
        duplicatesDay,
      },
      await this.limits(),
    );
  }

  /**
   * Call before saving a post or comment. BLOCK throws a RATE_LIMITED error (429) with a plain message; FLAG records an
   * audit entry for staff and lets the content through. Failures of the heuristics themselves never stop a member.
   */
  async assertContentAllowed(
    userId: string,
    body: string,
    kind: 'post' | 'comment',
  ): Promise<void> {
    let verdict: SpamVerdict;
    try {
      verdict = await this.assessNewContent(userId, body, kind);
    } catch (e) {
      this.logger.warn(`Spam check failed: ${e instanceof Error ? e.message : String(e)}`);
      return;
    }
    if (verdict.action === 'ALLOW') return;
    await this.audit.record({
      actorType: 'SYSTEM',
      actorId: null,
      action:
        verdict.action === 'BLOCK' ? ABUSE_ACTIONS.contentBlocked : ABUSE_ACTIONS.contentFlagged,
      entityType: 'user',
      entityId: userId,
      after: { kind, reasons: verdict.reasons },
    });
    if (verdict.action === 'BLOCK') {
      throw new ApiException(
        ErrorCode.RATE_LIMITED,
        kind === 'post'
          ? 'You are posting very quickly or repeating yourself. Please wait a little before posting again.'
          : 'You are commenting very quickly or repeating yourself. Please wait a little before commenting again.',
        429,
        { reason: 'SPAM_SUSPECTED' },
      );
    }
  }

  private async staffToAlert(): Promise<string[]> {
    const staff = await this.prisma.user.findMany({
      where: {
        status: 'ACTIVE',
        deletedAt: null,
        roles: {
          some: {
            revokedAt: null,
            role: { permissions: { some: { permission: { key: 'report.resolve' } } } },
          },
        },
      },
      select: { id: true },
    });
    return staff.map((s) => s.id);
  }

  /** Writes one alert per subject per day and tells staff. Returns false when it was already raised today. */
  private async raise(
    action: string,
    entityType: string,
    entityId: string,
    detail: Record<string, unknown>,
    title: string,
    body: string,
    now: Date,
  ): Promise<boolean> {
    const already = await this.prisma.auditLog.findFirst({
      where: { action, entityId, createdAt: { gte: new Date(now.getTime() - DAY) } },
      select: { id: true },
    });
    if (already) return false;
    await this.audit.record({
      actorType: 'SYSTEM',
      actorId: null,
      action,
      entityType,
      entityId,
      after: detail,
    });
    for (const userId of await this.staffToAlert()) {
      try {
        await this.notifications.notify({
          userId,
          category: 'SYSTEM',
          title,
          body,
          critical: true,
        });
      } catch (e) {
        this.logger.warn(
          `Abuse alert to ${userId} failed: ${e instanceof Error ? e.message : String(e)}`,
        );
      }
    }
    return true;
  }

  /**
   * Report-volume alerts over the last 24 hours: many reports on one target (a pile-on or a real problem), one member
   * filing many reports (brigading or abuse of the tool), and a platform-wide spike.
   */
  async reportVolumeAlerts(
    now = new Date(),
  ): Promise<{ targets: number; reporters: number; spike: boolean }> {
    const [perTarget, perReporter, perDay] = await Promise.all([
      this.settings.get<number>('abuse.report_target_threshold', 5),
      this.settings.get<number>('abuse.reporter_threshold', 10),
      this.settings.get<number>('abuse.report_spike_threshold', 100),
    ]);
    const where = { createdAt: { gte: new Date(now.getTime() - DAY) } };
    const [targets, reporters, total] = await Promise.all([
      this.prisma.report.groupBy({
        by: ['targetType', 'targetId'],
        where,
        _count: { _all: true },
        having: { targetId: { _count: { gte: perTarget } } },
      }),
      this.prisma.report.groupBy({
        by: ['reporterId'],
        where,
        _count: { _all: true },
        having: { reporterId: { _count: { gte: perReporter } } },
      }),
      this.prisma.report.count({ where }),
    ]);
    let t = 0;
    let r = 0;
    for (const x of targets) {
      const raised = await this.raise(
        ABUSE_ACTIONS.reportTargetVolume,
        x.targetType,
        x.targetId,
        { reports24h: x._count._all },
        'Many reports on one item',
        `${x._count._all} reports on one ${x.targetType.toLowerCase()} in 24 hours.`,
        now,
      );
      if (raised) t += 1;
    }
    for (const x of reporters) {
      const raised = await this.raise(
        ABUSE_ACTIONS.reporterVolume,
        'user',
        x.reporterId,
        { reports24h: x._count._all },
        'A member is filing many reports',
        `One member filed ${x._count._all} reports in 24 hours.`,
        now,
      );
      if (raised) r += 1;
    }
    let spike = false;
    if (total >= perDay) {
      spike = await this.raise(
        ABUSE_ACTIONS.reportPlatformSpike,
        'platform',
        'reports',
        { reports24h: total },
        'Report volume is unusually high',
        `${total} reports in the last 24 hours.`,
        now,
      );
    }
    return { targets: t, reporters: r, spike };
  }

  /** Sign-ups in the last 24 hours grouped by e-mail domain: disposable domains and bursts from one small domain. */
  async signupClusterAlerts(now = new Date()): Promise<{ clusters: number }> {
    const [burst, extra] = await Promise.all([
      this.settings.get<number>('abuse.signup_domain_burst', 10),
      this.settings.get<string>('abuse.disposable_email_domains', ''),
    ]);
    const users = await this.prisma.user.findMany({
      where: { createdAt: { gte: new Date(now.getTime() - DAY) }, deletedAt: null },
      select: { email: true },
      take: 5000,
    });
    const clusters = findSignupClusters(
      users.map((u) => u.email),
      {
        burstThreshold: burst,
        disposable: [...DEFAULT_DISPOSABLE_DOMAINS, ...extra.split(/[\s,;]+/).filter(Boolean)],
      },
    );
    let raised = 0;
    for (const c of clusters) {
      const ok = await this.raise(
        ABUSE_ACTIONS.signupCluster,
        'signup_domain',
        c.domain,
        { count: c.count, reason: c.reason },
        'Suspicious sign-ups',
        `${c.count} sign-ups from ${c.domain} in 24 hours (${c.reason.replace('_', ' ')}).`,
        now,
      );
      if (ok) raised += 1;
    }
    return { clusters: raised };
  }

  /** Newest abuse alerts for the console. */
  async listAlerts(limit = 50): Promise<AbuseAlertView[]> {
    const rows = await this.prisma.auditLog.findMany({
      where: { action: { startsWith: 'abuse.' } },
      orderBy: { createdAt: 'desc' },
      take: Math.min(Math.max(limit, 1), 200),
    });
    return rows.map((r) => ({
      id: r.id,
      action: r.action,
      entityType: r.entityType,
      entityId: r.entityId,
      detail: r.after,
      createdAt: r.createdAt,
    }));
  }
}
