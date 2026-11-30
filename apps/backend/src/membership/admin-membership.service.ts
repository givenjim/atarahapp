import { Injectable } from '@nestjs/common';
import { type Membership, type Prisma } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { ApiException } from '../common/api.exception';
import { pageMeta, toSkipTake } from '../common/pagination';
import { PlatformSettingsService } from '../feature-flags/platform-settings.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  type AdminMembershipDetailDto,
  type AdminMembershipDto,
  type AdminMembershipsQueryDto,
  type MembershipPlanSettingDto,
  type MembershipReportDto,
} from './membership.dto';
import { addDays, isEntitled, priceLabel } from './membership.rules';
import {
  type Actor,
  DEFAULT_PRICE_MINOR,
  GRACE_KEY,
  MembershipService,
  PRICE_KEY,
  REMINDER_KEY,
  SCHOLARSHIP_MONTHS_KEY,
} from './membership.service';

type WithUser = Membership & { user: { fullName: string; email: string | null } };

/** Staff views of memberships: search, history, plan price and reports. Actions live in MembershipService. */
@Injectable()
export class AdminMembershipService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
    private readonly settings: PlatformSettingsService,
    private readonly audit: AuditService,
  ) {}

  private async toDto(m: WithUser, graceDays: number): Promise<AdminMembershipDto> {
    return {
      id: m.id,
      userId: m.userId,
      memberName: m.user.fullName,
      memberEmail: m.user.email,
      status: m.status,
      source: m.source,
      entitled: isEntitled(m, this.membership.clock.now(), graceDays),
      startsAt: m.startsAt,
      currentPeriodEnd: m.currentPeriodEnd,
      cancelledAt: m.cancelledAt,
    };
  }

  async list(q: AdminMembershipsQueryDto) {
    const where: Prisma.MembershipWhereInput = {
      ...(q.status ? { status: q.status } : {}),
      ...(q.source ? { source: q.source } : {}),
      ...(q.q
        ? {
            user: {
              OR: [
                { fullName: { contains: q.q, mode: 'insensitive' } },
                { email: { contains: q.q, mode: 'insensitive' } },
                { phone: { contains: q.q } },
              ],
            },
          }
        : {}),
    };
    const graceDays = await this.settings.get<number>(GRACE_KEY, 3);
    const [rows, total] = await Promise.all([
      this.prisma.membership.findMany({
        where,
        orderBy: { startsAt: 'desc' },
        include: { user: { select: { fullName: true, email: true } } },
        ...toSkipTake(q),
      }),
      this.prisma.membership.count({ where }),
    ]);
    return {
      items: await Promise.all(rows.map((r) => this.toDto(r, graceDays))),
      meta: pageMeta(q, total),
    };
  }

  async detail(id: string): Promise<AdminMembershipDetailDto> {
    const m = await this.prisma.membership.findUnique({
      where: { id },
      include: { user: { select: { fullName: true, email: true } } },
    });
    if (!m) throw ApiException.notFound('We could not find that membership.');
    const graceDays = await this.settings.get<number>(GRACE_KEY, 3);
    // The member's whole history, not just this row: a renewal after expiry is a new membership.
    const events = await this.prisma.membershipEvent.findMany({
      where: { userId: m.userId },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    return {
      ...(await this.toDto(m, graceDays)),
      history: events.map((e) => ({
        id: e.id,
        type: e.type,
        fromStatus: e.fromStatus,
        toStatus: e.toStatus,
        periodEnd: e.periodEnd,
        actorId: e.actorId,
        paymentId: e.paymentId,
        reason: e.reason,
        createdAt: e.createdAt,
      })),
    };
  }

  async summary(id: string): Promise<AdminMembershipDto> {
    const { history: _history, ...rest } = await this.detail(id);
    return rest;
  }

  // ---- plan price ----

  async plan(): Promise<MembershipPlanSettingDto> {
    const { minor, currency } = await this.membership.price();
    const [graceDays, reminderDays, scholarshipMonths] = await Promise.all([
      this.settings.get<number>(GRACE_KEY, 3),
      this.settings.get<number>(REMINDER_KEY, 3),
      this.settings.get<number>(SCHOLARSHIP_MONTHS_KEY, 6),
    ]);
    return {
      priceSettingKey: PRICE_KEY,
      priceMinor: minor,
      currency,
      priceLabel: priceLabel(minor, currency),
      graceDays,
      reminderDays,
      scholarshipMonths,
    };
  }

  /** Changes the price for new payments only; running subscriptions keep their paid period. Audited with a reason. */
  async setPrice(
    actor: Actor,
    priceMinor: number,
    reason: string,
  ): Promise<MembershipPlanSettingDto> {
    if (priceMinor % 100 !== 0) {
      throw ApiException.validation('M-Pesa takes whole shillings. Enter a price without cents.', {
        field: 'priceMinor',
      });
    }
    const before = await this.settings.get<number>(PRICE_KEY, DEFAULT_PRICE_MINOR);
    await this.settings.set(PRICE_KEY, priceMinor, {
      id: actor.userId,
      ip: actor.ip,
      requestId: actor.requestId,
    });
    await this.audit.record({
      actorType: 'ADMIN',
      actorId: actor.userId,
      action: 'membership.price.set',
      entityType: 'platform_setting',
      entityId: PRICE_KEY,
      before: { priceMinor: before },
      after: { priceMinor, reason },
      ip: actor.ip ?? null,
      requestId: actor.requestId ?? null,
    });
    return this.plan();
  }

  // ---- reports ----

  async report(): Promise<MembershipReportDto> {
    const now = this.membership.clock.now();
    const since = addDays(now, -30);
    const graceDays = await this.settings.get<number>(GRACE_KEY, 3);
    const { minor, currency } = await this.membership.price();
    const live = await this.prisma.membership.findMany({
      where: { status: { in: ['ACTIVE', 'PAST_DUE', 'CANCELLED'] } },
      select: { status: true, source: true, currentPeriodEnd: true },
    });
    const entitled = live.filter((m) => isEntitled(m, now, graceDays));
    const activeBySource: Record<string, number> = {};
    for (const m of entitled) activeBySource[m.source] = (activeBySource[m.source] ?? 0) + 1;
    const [started, renewed, churned, subs, appr, rej] = await Promise.all([
      this.prisma.membershipEvent.count({
        where: { type: { in: ['STARTED', 'GRANTED'] }, createdAt: { gte: since } },
      }),
      this.prisma.membershipEvent.count({ where: { type: 'RENEWED', createdAt: { gte: since } } }),
      this.prisma.membershipEvent.count({
        where: { type: { in: ['EXPIRED', 'REVOKED', 'REFUNDED'] }, createdAt: { gte: since } },
      }),
      this.prisma.scholarshipApplication.count({ where: { createdAt: { gte: since } } }),
      this.prisma.scholarshipApplication.count({ where: { status: 'APPROVED' } }),
      this.prisma.scholarshipApplication.count({ where: { status: 'REJECTED' } }),
    ]);
    const paidActive = entitled.filter(
      (m) => m.source === 'PAID' && m.status !== 'CANCELLED',
    ).length;
    const base = entitled.length + churned;
    return {
      activePro: entitled.length,
      pastDue: entitled.filter((m) => m.status === 'PAST_DUE').length,
      cancelledStillActive: entitled.filter((m) => m.status === 'CANCELLED').length,
      activeBySource,
      startedLast30Days: started,
      renewedLast30Days: renewed,
      churnedLast30Days: churned,
      churnRate: base === 0 ? 0 : Math.round((churned / base) * 1000) / 1000,
      monthlyRecurringMinor: paidActive * minor,
      currency,
      scholarshipsSubmitted: subs,
      scholarshipsApproved: appr,
      scholarshipsRejected: rej,
      scholarshipMembersActive: activeBySource['SCHOLARSHIP'] ?? 0,
    };
  }
}
