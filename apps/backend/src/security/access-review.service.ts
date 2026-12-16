import { Injectable } from '@nestjs/common';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';

const DAY = 86_400_000;
export const DORMANT_DAYS = 90;
export const REVIEW_INTERVAL_DAYS = 90;
export const ACCESS_REVIEW_COMPLETED = 'access_review.completed';

export type AccessReviewFlag = 'NO_VERIFIED_TOTP' | 'DORMANT' | 'ACCOUNT_NOT_ACTIVE' | 'NEVER_ACTIVE';

export interface AccessReviewRow {
  userId: string;
  fullName: string;
  email: string | null;
  status: string;
  roles: Array<{ key: string; grantedAt: Date; grantedBy: string | null }>;
  hasVerifiedTotp: boolean;
  lastAdminActivityAt: Date | null;
  lastLoginAt: Date | null;
  flags: AccessReviewFlag[];
}

export interface AccessReviewReport {
  generatedAt: Date;
  /** `2026-Q4` style label for the quarter being reviewed. */
  period: string;
  lastCompletedAt: Date | null;
  due: boolean;
  staff: AccessReviewRow[];
  summary: { staff: number; flagged: number; superAdmins: number };
}

export const quarterLabel = (d: Date): string =>
  `${d.getUTCFullYear()}-Q${Math.floor(d.getUTCMonth() / 3) + 1}`;

/**
 * The quarterly access review (P3-M6, Master Prompt §7.4): every holder of a staff role with the evidence a reviewer
 * needs to keep or revoke it. Producing the report changes nothing; completing it writes an audit entry, which is also
 * what resets the "due" flag.
 */
@Injectable()
export class AccessReviewService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async report(now = new Date()): Promise<AccessReviewReport> {
    const holders = await this.prisma.user.findMany({
      where: {
        deletedAt: null,
        roles: { some: { revokedAt: null, role: { isStaff: true } } },
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        status: true,
        lastLoginAt: true,
        roles: {
          where: { revokedAt: null, role: { isStaff: true } },
          select: {
            grantedAt: true,
            role: { select: { key: true } },
            grantedBy: { select: { fullName: true } },
          },
        },
      },
      orderBy: { fullName: 'asc' },
    });

    const ids = holders.map((h) => h.id);
    const activity = ids.length
      ? await this.prisma.auditLog.groupBy({
          by: ['actorId'],
          where: { actorId: { in: ids }, actorType: 'ADMIN' },
          _max: { createdAt: true },
        })
      : [];
    const lastActivity = new Map(activity.map((a) => [a.actorId, a._max.createdAt]));

    const staff: AccessReviewRow[] = [];
    for (const h of holders) {
      const factors = await this.prisma.$queryRaw<Array<{ status: string; factor_type: string }>>`
        SELECT status, factor_type FROM public.atarah_auth_list_mfa_factors(${h.id}::uuid)`;
      const hasVerifiedTotp = factors.some(
        (f) => f.factor_type === 'totp' && f.status === 'verified',
      );
      const lastAdminActivityAt = lastActivity.get(h.id) ?? null;
      const reference = lastAdminActivityAt ?? h.lastLoginAt;
      const flags: AccessReviewFlag[] = [];
      if (!hasVerifiedTotp) flags.push('NO_VERIFIED_TOTP');
      if (h.status !== 'ACTIVE') flags.push('ACCOUNT_NOT_ACTIVE');
      if (!reference) flags.push('NEVER_ACTIVE');
      else if (now.getTime() - reference.getTime() > DORMANT_DAYS * DAY) flags.push('DORMANT');
      staff.push({
        userId: h.id,
        fullName: h.fullName,
        email: h.email,
        status: h.status,
        roles: h.roles.map((r) => ({
          key: r.role.key,
          grantedAt: r.grantedAt,
          grantedBy: r.grantedBy?.fullName ?? null,
        })),
        hasVerifiedTotp,
        lastAdminActivityAt,
        lastLoginAt: h.lastLoginAt,
        flags,
      });
    }

    const last = await this.prisma.auditLog.findFirst({
      where: { action: ACCESS_REVIEW_COMPLETED },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true },
    });
    const lastCompletedAt = last?.createdAt ?? null;
    return {
      generatedAt: now,
      period: quarterLabel(now),
      lastCompletedAt,
      due:
        !lastCompletedAt || now.getTime() - lastCompletedAt.getTime() > REVIEW_INTERVAL_DAYS * DAY,
      staff,
      summary: {
        staff: staff.length,
        flagged: staff.filter((s) => s.flags.length > 0).length,
        superAdmins: staff.filter((s) => s.roles.some((r) => r.key === 'SUPER_ADMIN')).length,
      },
    };
  }

  /** The reviewer signs the review off. Recorded in the append-only audit log with the counts and any note. */
  async complete(
    reviewerId: string,
    note: string | undefined,
    ctx: { ip?: string; requestId?: string },
    now = new Date(),
  ): Promise<AccessReviewReport> {
    const report = await this.report(now);
    await this.audit.record({
      actorType: 'ADMIN',
      actorId: reviewerId,
      action: ACCESS_REVIEW_COMPLETED,
      entityType: 'access_review',
      entityId: report.period,
      after: {
        ...report.summary,
        note: note ?? null,
        flaggedUserIds: report.staff.filter((s) => s.flags.length > 0).map((s) => s.userId),
      },
      ip: ctx.ip ?? null,
      requestId: ctx.requestId ?? null,
    });
    return this.report(now);
  }
}
