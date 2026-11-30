import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import {
  type Membership,
  type MembershipEventType,
  type MembershipSource,
  type MembershipStatus,
  Prisma,
} from '@prisma/client';
import { type PlanRowDto } from '../account/account.dto';
import { AnalyticsService } from '../analytics/analytics.service';
import { AuditService } from '../audit/audit.service';
import { ApiException } from '../common/api.exception';
import { DomainEventBus } from '../community-core/domain-events';
import { PlatformSettingsService } from '../feature-flags/platform-settings.service';
import { NotificationsService } from '../notifications/notifications.service';
import { formatMoney } from '../payments/payment-money';
import {
  type PaymentPurposeHandler,
  PaymentPurposeRegistry,
  type PaymentQuote,
  type QuoteContext,
} from '../payments/payment-purposes';
import { PrismaService, type TxClient } from '../prisma/prisma.service';
import { MembershipClock } from './membership.clock';
import { type MembershipViewDto } from './membership.dto';
import {
  addDays,
  addMonths,
  DAY_MS,
  isEntitled,
  lifecycleStep,
  priceLabel,
} from './membership.rules';

export const PRICE_KEY = 'membership.pro.price_minor';
export const CURRENCY_KEY = 'membership.pro.currency';
export const GRACE_KEY = 'membership.grace_period_days';
export const REMINDER_KEY = 'membership.renewal_reminder_days';
export const SCHOLARSHIP_MONTHS_KEY = 'scholarship.default_grant_months';

export const DEFAULT_PRICE_MINOR = 120_000;
export const MEMBERSHIP_REFERENCE_TYPE = 'membership';
const MEMBERSHIP_LINK = '/settings/membership';

/** The six rows of the Free versus Pro table (prototype). */
export const COMPARISON: PlanRowDto[] = [
  { label: 'Creative Passport & portfolio', free: true, pro: true },
  { label: 'Opportunities & Skill Labs', free: true, pro: true },
  { label: 'Community & groups', free: true, pro: true },
  { label: 'Mentorship booking', free: false, pro: true },
  { label: 'Verified Creative', free: false, pro: true },
  { label: 'Reduced marketplace fees', free: false, pro: true },
];

export const SCHOLARSHIP_NOTE =
  'Students and programme participants may qualify for free Pro access. Each application is reviewed individually.';
export const SCHOLARSHIP_CRITERIA =
  'Free Pro access for a limited period may be offered to students and people on a creative programme. Tell us where you study or which programme you are on and why Pro would help. A reviewer decides each application on its own.';

export interface Actor {
  userId: string;
  ip?: string | undefined;
  requestId?: string | undefined;
}

const LIVE: MembershipStatus[] = ['ACTIVE', 'PAST_DUE', 'CANCELLED'];

const shortDate = (d: Date): string =>
  d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Africa/Nairobi',
  });

const isUnique = (e: unknown): boolean =>
  e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002';

/**
 * Atarah Pro (P2-M2). A member's entitlements are derived from their live membership (AccessService), so this service
 * only moves the membership through its lifecycle: pay (P2-M1 payment events), renew, grace, expire, cancel, resume and
 * the staff actions. Every change writes a MembershipEvent; payment events are idempotent on the payment id.
 */
@Injectable()
export class MembershipService implements PaymentPurposeHandler, OnModuleInit {
  readonly purpose = 'MEMBERSHIP' as const;
  private readonly log = new Logger(MembershipService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: PlatformSettingsService,
    private readonly registry: PaymentPurposeRegistry,
    private readonly bus: DomainEventBus,
    private readonly notifications: NotificationsService,
    private readonly audit: AuditService,
    readonly clock: MembershipClock,
    private readonly analytics: AnalyticsService,
  ) {}

  onModuleInit(): void {
    this.registry.register(this);
    this.bus.on('PaymentSucceeded', async (e) => {
      if (e.purpose === 'MEMBERSHIP') await this.onPaymentSucceeded(e);
    });
    this.bus.on('PaymentRefunded', async (e) => {
      if (e.purpose === 'MEMBERSHIP') await this.onPaymentRefunded(e);
    });
  }

  // ---- settings ----

  async price(): Promise<{ minor: number; currency: string }> {
    const [minor, currency] = await Promise.all([
      this.settings.get<number>(PRICE_KEY, DEFAULT_PRICE_MINOR),
      this.settings.get<string>(CURRENCY_KEY, 'KES'),
    ]);
    return { minor, currency };
  }

  private async windows(): Promise<{ graceDays: number; reminderDays: number }> {
    const [graceDays, reminderDays] = await Promise.all([
      this.settings.get<number>(GRACE_KEY, 3),
      this.settings.get<number>(REMINDER_KEY, 3),
    ]);
    return { graceDays, reminderDays };
  }

  // ---- reading ----

  /** The member's newest membership that could still grant Pro (ACTIVE, PAST_DUE or CANCELLED), and whether it does now. */
  async current(
    userId: string,
    db: TxClient | PrismaService = this.prisma,
    now = this.clock.now(),
  ): Promise<{ membership: Membership | null; entitled: boolean }> {
    const membership = await db.membership.findFirst({
      where: { userId, status: { in: LIVE } },
      orderBy: { startsAt: 'desc' },
    });
    if (!membership) return { membership: null, entitled: false };
    const { graceDays } = await this.windows();
    return { membership, entitled: isEntitled(membership, now, graceDays) };
  }

  async view(userId: string): Promise<MembershipViewDto> {
    const now = this.clock.now();
    const [{ membership: live, entitled }, price, win, latest, lastPay, scholarship] =
      await Promise.all([
        this.current(userId, this.prisma, now),
        this.price(),
        this.windows(),
        this.prisma.membership.findFirst({ where: { userId }, orderBy: { startsAt: 'desc' } }),
        this.prisma.payment.findFirst({
          where: {
            payerId: userId,
            purpose: 'MEMBERSHIP',
            status: { in: ['SUCCEEDED', 'PARTIALLY_REFUNDED'] },
          },
          orderBy: { createdAt: 'desc' },
          select: { amountMinor: true, currency: true, updatedAt: true },
        }),
        this.prisma.scholarshipApplication.findFirst({
          where: { applicantId: userId },
          orderBy: { createdAt: 'desc' },
        }),
      ]);
    const m = entitled ? live : null;
    const end = m?.currentPeriodEnd ?? null;
    const paid = m?.source === 'PAID';
    const inWindow = !!end && end.getTime() - now.getTime() <= win.reminderDays * DAY_MS;
    const canRenew =
      !!m && paid && (m.status === 'PAST_DUE' || (m.status === 'ACTIVE' && inWindow));
    const willRenew = !!m && paid && m.status === 'ACTIVE';
    const shown = m ?? latest;
    const open = scholarship?.status === 'SUBMITTED';
    return {
      plan: m ? 'PRO' : 'FREE',
      status: shown?.status ?? null,
      source: shown?.source ?? null,
      currentPeriodEnd: shown?.currentPeriodEnd ?? null,
      proPriceLabel: priceLabel(price.minor, price.currency),
      priceMinor: price.minor,
      currency: price.currency,
      comparison: COMPARISON,
      scholarshipNote: SCHOLARSHIP_NOTE,
      canUpgrade: !m,
      canRenew,
      canCancel: !!m && paid && (m.status === 'ACTIVE' || m.status === 'PAST_DUE'),
      canResume: !!m && m.status === 'CANCELLED',
      willRenew,
      inGrace: !!m && m.status === 'PAST_DUE',
      graceEndsAt: m && m.status === 'PAST_DUE' && end ? addDays(end, win.graceDays) : null,
      nextPayment:
        willRenew || (!!m && paid && m.status === 'PAST_DUE')
          ? { amountLabel: formatMoney(price.minor, price.currency), dueAt: end! }
          : null,
      lastPayment: lastPay
        ? {
            amountLabel: formatMoney(Number(lastPay.amountMinor), lastPay.currency),
            paidAt: lastPay.updatedAt,
          }
        : null,
      scholarship: {
        status: scholarship?.status ?? 'NONE',
        canApply: !m && !open,
        applicationId: scholarship?.id ?? null,
        decisionNote: scholarship?.decisionNote ?? null,
        criteria: SCHOLARSHIP_CRITERIA,
      },
    };
  }

  // ---- paying (P2-M1 purpose handler) ----

  /**
   * One purchase reference per member (`membership` / the member's id) so a second prompt on top of an open one is
   * refused by the payments module. A member who already holds Pro cannot pay again until renewal is due.
   */
  async quote(ctx: QuoteContext): Promise<PaymentQuote> {
    const now = this.clock.now();
    const { membership, entitled } = await this.current(ctx.userId, this.prisma, now);
    if (membership && entitled) {
      const end = membership.currentPeriodEnd;
      const { reminderDays } = await this.windows();
      if (membership.source !== 'PAID') {
        throw ApiException.invalidState(
          `You already have Pro${end ? ` until ${shortDate(end)}` : ''}. You can subscribe when it ends.`,
          { reason: 'ALREADY_PRO' },
        );
      }
      if (membership.status === 'CANCELLED') {
        throw ApiException.invalidState(
          `Your Pro is cancelled but active until ${end ? shortDate(end) : 'the end of the period'}. Resume it instead of paying again.`,
          { reason: 'RESUME_INSTEAD' },
        );
      }
      if (
        membership.status === 'ACTIVE' &&
        end &&
        end.getTime() - now.getTime() > reminderDays * DAY_MS
      ) {
        throw ApiException.invalidState(
          `You already have Pro until ${shortDate(end)}. You can renew from ${shortDate(addDays(end, -reminderDays))}.`,
          { reason: 'ALREADY_PRO' },
        );
      }
    }
    const { minor, currency } = await this.price();
    return {
      amountMinor: minor,
      currency,
      description: 'Atarah Pro, one month',
      referenceType: MEMBERSHIP_REFERENCE_TYPE,
      referenceId: ctx.userId,
      accountReference: 'AtarahPro',
    };
  }

  private async proPlanId(db: TxClient | PrismaService): Promise<string> {
    const plan = await db.membershipPlan.findUnique({
      where: { key: 'PRO' },
      select: { id: true },
    });
    if (!plan) throw ApiException.invalidState('Pro is not set up yet.');
    return plan.id;
  }

  private event(
    tx: TxClient,
    m: { id: string; userId: string },
    type: MembershipEventType,
    data: {
      from?: MembershipStatus | null;
      to?: MembershipStatus | null;
      periodEnd?: Date | null;
      actorId?: string | null;
      paymentId?: string | null;
      reason?: string | null;
      at?: Date;
    },
  ) {
    return tx.membershipEvent.create({
      data: {
        membershipId: m.id,
        userId: m.userId,
        type,
        fromStatus: data.from ?? null,
        toStatus: data.to ?? null,
        periodEnd: data.periodEnd ?? null,
        actorId: data.actorId ?? null,
        paymentId: data.paymentId ?? null,
        reason: data.reason ?? null,
        ...(data.at ? { createdAt: data.at } : {}),
      },
    });
  }

  /** Settle rows that say live but are not entitled any more, so a new membership can start (one live row per member). */
  private async expireStale(tx: TxClient, userId: string, now: Date): Promise<void> {
    const rows = await tx.membership.findMany({
      where: { userId, status: { in: ['ACTIVE', 'PAST_DUE'] } },
    });
    const { graceDays } = await this.windows();
    for (const r of rows) {
      if (isEntitled(r, now, graceDays)) continue;
      await tx.membership.update({
        where: { id: r.id },
        data: { status: 'EXPIRED', version: { increment: 1 } },
      });
      await this.event(tx, r, 'EXPIRED', {
        from: r.status,
        to: 'EXPIRED',
        periodEnd: r.currentPeriodEnd,
        at: now,
      });
    }
  }

  /**
   * A verified payment arrived. Idempotent: the event row is unique on the payment id, so a replayed domain event (or
   * the same payment settled by the callback and the fallback job) extends the period once.
   */
  async onPaymentSucceeded(e: { paymentId: string; payerId: string }): Promise<void> {
    const now = this.clock.now();
    let result: { type: 'STARTED' | 'RENEWED'; end: Date } | null = null;
    try {
      result = await this.prisma.transaction(async (tx) => {
        const seen = await tx.membershipEvent.findUnique({ where: { paymentId: e.paymentId } });
        if (seen) return null;
        await this.expireStale(tx, e.payerId, now);
        const { membership, entitled } = await this.current(e.payerId, tx, now);
        if (membership && entitled && membership.currentPeriodEnd) {
          // Renewal: the new month starts where the paid one ends, so renewing early loses nothing.
          const end = addMonths(membership.currentPeriodEnd, 1);
          await tx.membership.update({
            where: { id: membership.id },
            data: {
              status: 'ACTIVE',
              source: 'PAID',
              currentPeriodEnd: end,
              cancelledAt: null,
              renewalReminderSentAt: null,
              version: { increment: 1 },
            },
          });
          await this.event(tx, membership, 'RENEWED', {
            from: membership.status,
            to: 'ACTIVE',
            periodEnd: end,
            paymentId: e.paymentId,
            at: now,
          });
          return { type: 'RENEWED' as const, end };
        }
        const end = addMonths(now, 1);
        const created = await tx.membership.create({
          data: {
            userId: e.payerId,
            planId: await this.proPlanId(tx),
            source: 'PAID',
            status: 'ACTIVE',
            startsAt: now,
            currentPeriodEnd: end,
          },
        });
        await this.event(tx, created, 'STARTED', {
          to: 'ACTIVE',
          periodEnd: end,
          paymentId: e.paymentId,
          at: now,
        });
        return { type: 'STARTED' as const, end };
      });
    } catch (err) {
      if (isUnique(err)) return; // another worker applied this payment first
      throw err;
    }
    if (!result) return;
    if (result.type === 'STARTED')
      this.analytics.track('pro_started', { source: 'PAID' }, e.payerId);
    else this.analytics.track('pro_renewed', {}, e.payerId);
    await this.tell(
      e.payerId,
      result.type === 'STARTED' ? 'Welcome to Atarah Pro' : 'Atarah Pro renewed',
      result.type === 'STARTED'
        ? `Pro is on until ${shortDate(result.end)}. Mentorship, verification and premium Skill Labs are open.`
        : `Thank you. Pro now runs until ${shortDate(result.end)}.`,
      'membership.activated',
    );
  }

  /** A full refund of a membership payment ends the Pro period it bought. Idempotent per refund. */
  async onPaymentRefunded(e: {
    paymentId: string;
    refundId: string;
    payerId: string;
    fullyRefunded: boolean;
  }): Promise<void> {
    if (!e.fullyRefunded) return;
    const now = this.clock.now();
    const done = await this.prisma.transaction(async (tx) => {
      const marker = `refund:${e.refundId}`;
      const seen = await tx.membershipEvent.findFirst({
        where: { userId: e.payerId, reason: marker },
      });
      if (seen) return false;
      const { membership } = await this.current(e.payerId, tx, now);
      if (!membership || membership.source !== 'PAID') return false;
      await tx.membership.update({
        where: { id: membership.id },
        data: { status: 'EXPIRED', currentPeriodEnd: now, version: { increment: 1 } },
      });
      await this.event(tx, membership, 'REFUNDED', {
        from: membership.status,
        to: 'EXPIRED',
        periodEnd: now,
        reason: marker,
        at: now,
      });
      return true;
    });
    if (done) {
      this.analytics.track('pro_churned', { reason: 'refunded' }, e.payerId);
      await this.tell(
        e.payerId,
        'Atarah Pro ended',
        'Your payment was refunded, so Pro has ended.',
        'membership.expired',
      );
    }
  }

  // ---- member actions ----

  async cancel(userId: string): Promise<MembershipViewDto> {
    const now = this.clock.now();
    const { membership, entitled } = await this.current(userId, this.prisma, now);
    if (!membership || !entitled)
      throw ApiException.invalidState('You do not have a Pro subscription to cancel.');
    if (membership.status === 'CANCELLED') return this.view(userId);
    if (membership.source !== 'PAID') {
      throw ApiException.invalidState(
        'Your Pro does not renew, so there is nothing to cancel. It ends on its end date.',
      );
    }
    await this.prisma.transaction(async (tx) => {
      const n = await tx.membership.updateMany({
        where: { id: membership.id, version: membership.version },
        data: { status: 'CANCELLED', cancelledAt: now, version: { increment: 1 } },
      });
      if (n.count === 0)
        throw ApiException.conflict('Your membership just changed. Please try again.');
      await this.event(tx, membership, 'CANCELLED', {
        from: membership.status,
        to: 'CANCELLED',
        periodEnd: membership.currentPeriodEnd,
        actorId: userId,
        at: now,
      });
    });
    const end = membership.currentPeriodEnd;
    await this.tell(
      userId,
      'Pro cancelled',
      end && end > now
        ? `Pro stays on until ${shortDate(end)}. It will not renew.`
        : 'Your Pro subscription is cancelled.',
      'membership.cancelled',
    );
    return this.view(userId);
  }

  async resume(userId: string): Promise<MembershipViewDto> {
    const now = this.clock.now();
    const { membership, entitled } = await this.current(userId, this.prisma, now);
    if (!membership || !entitled || membership.status !== 'CANCELLED') {
      throw ApiException.invalidState('There is no cancelled Pro period to resume.');
    }
    await this.prisma.transaction(async (tx) => {
      const n = await tx.membership.updateMany({
        where: { id: membership.id, version: membership.version },
        data: { status: 'ACTIVE', cancelledAt: null, version: { increment: 1 } },
      });
      if (n.count === 0)
        throw ApiException.conflict('Your membership just changed. Please try again.');
      await this.event(tx, membership, 'RESUMED', {
        from: 'CANCELLED',
        to: 'ACTIVE',
        periodEnd: membership.currentPeriodEnd,
        actorId: userId,
        at: now,
      });
    });
    return this.view(userId);
  }

  // ---- staff and scholarship grants ----

  /**
   * Starts a non-paid membership (admin grant, partner or scholarship). Refuses when the member already holds live Pro:
   * staff extend that membership instead. Runs in the caller's transaction so a scholarship approval is atomic.
   */
  async grantWithin(
    tx: TxClient,
    input: {
      userId: string;
      months: number;
      source: Exclude<MembershipSource, 'PAID'>;
      actorId: string;
      reason: string;
    },
  ): Promise<Membership> {
    const now = this.clock.now();
    await this.expireStale(tx, input.userId, now);
    const { membership, entitled } = await this.current(input.userId, tx, now);
    if (membership && entitled) {
      throw ApiException.conflict('This member already has Pro. Extend their membership instead.', {
        membershipId: membership.id,
      });
    }
    const end = addMonths(now, input.months);
    const created = await tx.membership.create({
      data: {
        userId: input.userId,
        planId: await this.proPlanId(tx),
        source: input.source,
        status: 'ACTIVE',
        startsAt: now,
        currentPeriodEnd: end,
        grantedById: input.actorId,
        note: input.reason,
      },
    });
    await this.event(tx, created, 'GRANTED', {
      to: 'ACTIVE',
      periodEnd: end,
      actorId: input.actorId,
      reason: input.reason,
      at: now,
    });
    return created;
  }

  async grant(
    actor: Actor,
    dto: { userId: string; months: number; source?: 'ADMIN_GRANT' | 'PARTNER'; reason: string },
  ): Promise<Membership> {
    const user = await this.prisma.user.findUnique({
      where: { id: dto.userId },
      select: { id: true, status: true },
    });
    if (!user) throw ApiException.notFound('That member does not exist.');
    // Separation of duties (P2-M8): staff cannot grant themselves Pro.
    if (dto.userId === actor.userId)
      throw ApiException.forbidden('You cannot grant a membership to yourself.');
    const m = await this.prisma.transaction(async (tx) => {
      const created = await this.grantWithin(tx, {
        userId: dto.userId,
        months: dto.months,
        source: dto.source ?? 'ADMIN_GRANT',
        actorId: actor.userId,
        reason: dto.reason,
      });
      await this.audit.record(
        {
          actorType: 'ADMIN',
          actorId: actor.userId,
          action: 'membership.grant',
          entityType: 'membership',
          entityId: created.id,
          after: {
            userId: dto.userId,
            months: dto.months,
            source: created.source,
            reason: dto.reason,
          },
          ip: actor.ip ?? null,
          requestId: actor.requestId ?? null,
        },
        tx,
      );
      return created;
    });
    this.analytics.track('pro_started', { source: m.source as 'ADMIN_GRANT' }, dto.userId);
    await this.tell(
      dto.userId,
      'You have Atarah Pro',
      `Pro is on until ${shortDate(m.currentPeriodEnd!)}.`,
      'membership.activated',
    );
    return m;
  }

  async revoke(actor: Actor, membershipId: string, reason: string): Promise<Membership> {
    const now = this.clock.now();
    const m = await this.prisma.transaction(async (tx) => {
      const row = await tx.membership.findUnique({ where: { id: membershipId } });
      if (!row) throw ApiException.notFound('We could not find that membership.');
      if (!LIVE.includes(row.status))
        throw ApiException.invalidState('That membership has already ended.');
      const updated = await tx.membership.update({
        where: { id: row.id },
        data: {
          status: 'EXPIRED',
          currentPeriodEnd:
            row.currentPeriodEnd && row.currentPeriodEnd < now ? row.currentPeriodEnd : now,
          version: { increment: 1 },
        },
      });
      await this.event(tx, row, 'REVOKED', {
        from: row.status,
        to: 'EXPIRED',
        periodEnd: updated.currentPeriodEnd,
        actorId: actor.userId,
        reason,
        at: now,
      });
      await this.audit.record(
        {
          actorType: 'ADMIN',
          actorId: actor.userId,
          action: 'membership.revoke',
          entityType: 'membership',
          entityId: row.id,
          before: {
            status: row.status,
            currentPeriodEnd: row.currentPeriodEnd,
            source: row.source,
          },
          after: { status: 'EXPIRED', reason },
          ip: actor.ip ?? null,
          requestId: actor.requestId ?? null,
        },
        tx,
      );
      return updated;
    });
    this.analytics.track('pro_churned', { reason: 'revoked' }, m.userId);
    await this.tell(
      m.userId,
      'Atarah Pro ended',
      'Your Pro access was ended by the Atarah team. If you think this is a mistake, contact support.',
      'membership.expired',
    );
    return m;
  }

  async extend(
    actor: Actor,
    membershipId: string,
    days: number,
    reason: string,
  ): Promise<Membership> {
    const now = this.clock.now();
    const m = await this.prisma.transaction(async (tx) => {
      const row = await tx.membership.findUnique({ where: { id: membershipId } });
      if (!row) throw ApiException.notFound('We could not find that membership.');
      const { graceDays } = await this.windows();
      if (!LIVE.includes(row.status) || !isEntitled(row, now, graceDays)) {
        throw ApiException.invalidState('That membership has ended. Grant a new one instead.');
      }
      const base = row.currentPeriodEnd && row.currentPeriodEnd > now ? row.currentPeriodEnd : now;
      const end = addDays(base, days);
      const updated = await tx.membership.update({
        where: { id: row.id },
        data: {
          status: row.status === 'PAST_DUE' ? 'ACTIVE' : row.status,
          currentPeriodEnd: end,
          renewalReminderSentAt: null,
          version: { increment: 1 },
        },
      });
      await this.event(tx, row, 'EXTENDED', {
        from: row.status,
        to: updated.status,
        periodEnd: end,
        actorId: actor.userId,
        reason,
        at: now,
      });
      await this.audit.record(
        {
          actorType: 'ADMIN',
          actorId: actor.userId,
          action: 'membership.extend',
          entityType: 'membership',
          entityId: row.id,
          before: { currentPeriodEnd: row.currentPeriodEnd, status: row.status },
          after: { currentPeriodEnd: end, days, reason },
          ip: actor.ip ?? null,
          requestId: actor.requestId ?? null,
        },
        tx,
      );
      return updated;
    });
    await this.tell(
      m.userId,
      'Atarah Pro extended',
      `Your Pro now runs until ${shortDate(m.currentPeriodEnd!)}.`,
      'membership.activated',
    );
    return m;
  }

  // ---- lifecycle job ----

  /**
   * One pass of the lifecycle: reminders three days before the end, PAST_DUE after the end of a paid period, EXPIRED
   * after the grace period (or straight away for non-paid Pro), and EXPIRED for cancelled memberships past their end.
   * Safe to run at any time and more than once: each change is a guarded update on the status it read.
   */
  async runLifecycle(
    at?: Date,
    only?: { userId: string },
  ): Promise<{ reminded: number; pastDue: number; expired: number }> {
    const now = at ?? this.clock.now();
    const win = await this.windows();
    const candidates = await this.prisma.membership.findMany({
      where: {
        ...(only ? { userId: only.userId } : {}),
        currentPeriodEnd: { not: null },
        OR: [
          { status: 'ACTIVE', currentPeriodEnd: { lte: addDays(now, win.reminderDays) } },
          { status: { in: ['PAST_DUE', 'CANCELLED'] } },
        ],
      },
    });
    const out = { reminded: 0, pastDue: 0, expired: 0 };
    for (const m of candidates) {
      const step = lifecycleStep(m, now, win);
      if (step === 'NONE') continue;
      const end = m.currentPeriodEnd!;
      if (step === 'REMIND') {
        const n = await this.prisma.membership.updateMany({
          where: { id: m.id, status: 'ACTIVE', renewalReminderSentAt: null },
          data: { renewalReminderSentAt: now },
        });
        if (n.count === 0) continue;
        await this.prisma.membershipEvent.create({
          data: {
            membershipId: m.id,
            userId: m.userId,
            type: 'REMINDER_SENT',
            periodEnd: end,
            createdAt: now,
          },
        });
        const price = await this.price();
        await this.tell(
          m.userId,
          m.source === 'PAID' ? 'Atarah Pro renews soon' : 'Your Pro access is ending soon',
          m.source === 'PAID'
            ? `Pro needs a renewal payment by ${shortDate(end)}. Open Membership and confirm ${formatMoney(price.minor, price.currency)} with M-Pesa. Nothing is charged automatically.`
            : `Your Pro access ends on ${shortDate(end)}.`,
          'membership.reminder',
        );
        out.reminded++;
      } else if (step === 'PAST_DUE') {
        const n = await this.prisma.membership.updateMany({
          where: { id: m.id, status: 'ACTIVE', version: m.version },
          data: { status: 'PAST_DUE', version: { increment: 1 } },
        });
        if (n.count === 0) continue;
        await this.prisma.membershipEvent.create({
          data: {
            membershipId: m.id,
            userId: m.userId,
            type: 'PAST_DUE',
            fromStatus: 'ACTIVE',
            toStatus: 'PAST_DUE',
            periodEnd: end,
            createdAt: now,
          },
        });
        await this.tell(
          m.userId,
          'Your Pro payment is due',
          `Renew within ${win.graceDays} days to keep Pro. Open Membership and pay with M-Pesa.`,
          'membership.past_due',
        );
        out.pastDue++;
      } else {
        const n = await this.prisma.membership.updateMany({
          where: { id: m.id, status: m.status, version: m.version },
          data: { status: 'EXPIRED', version: { increment: 1 } },
        });
        if (n.count === 0) continue;
        await this.prisma.membershipEvent.create({
          data: {
            membershipId: m.id,
            userId: m.userId,
            type: 'EXPIRED',
            fromStatus: m.status,
            toStatus: 'EXPIRED',
            periodEnd: end,
            createdAt: now,
          },
        });
        this.analytics.track('pro_churned', { reason: 'expired' }, m.userId);
        await this.tell(
          m.userId,
          'Atarah Pro has ended',
          'Premium features are closed again. You can upgrade any time from Membership.',
          'membership.expired',
        );
        out.expired++;
      }
    }
    return out;
  }

  private async tell(userId: string, title: string, body: string, type: string): Promise<void> {
    try {
      await this.notifications.notify({
        userId,
        category: 'SYSTEM',
        type,
        title,
        body,
        deepLink: MEMBERSHIP_LINK,
        critical: true,
      });
    } catch (e) {
      this.log.warn(
        `Notification to ${userId} failed: ${e instanceof Error ? e.message : String(e)}`,
      );
    }
  }
}
