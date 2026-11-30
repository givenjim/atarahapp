import { Injectable, Logger } from '@nestjs/common';
import { type BookingStatus, type MentorshipBooking, type NoShowParty } from '@prisma/client';
import { AnalyticsService } from '../analytics/analytics.service';
import { AuditService } from '../audit/audit.service';
import { ApiException } from '../common/api.exception';
import { type DomainEvent } from '../community-core/domain-events';
import { PlatformSettingsService } from '../feature-flags/platform-settings.service';
import { NotificationsService } from '../notifications/notifications.service';
import { formatMoney } from '../payments/payment-money';
import { PaymentsService } from '../payments/payments.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  COMPLETE_AFTER_END_MINUTES,
  DEFAULT_RULES,
  dueReminders,
  fullRefund,
  menteeCancellationRefund,
  type MentorshipRules,
  type Refund,
} from './booking-rules';

export const BOOKING_REFERENCE_TYPE = 'mentorship_booking';
/** Active bookings hold the slot (database exclusion constraints). */
export const ACTIVE_STATUSES: BookingStatus[] = ['PENDING_PAYMENT', 'CONFIRMED'];

export type Who = 'MENTEE' | 'MENTOR' | 'STAFF';
export interface BookingActor {
  userId: string;
  ip?: string;
  requestId?: string;
}

/** Which exclusion constraint a database error came from, or null when it is something else. */
export function exclusionViolation(e: unknown): 'mentor' | 'mentee' | null {
  const text = `${(e as { message?: string })?.message ?? ''} ${JSON.stringify(
    (e as { meta?: unknown })?.meta ?? {},
  )}`;
  if (text.includes('mentorship_bookings_mentee_no_overlap')) return 'mentee';
  if (text.includes('mentorship_bookings_mentor_no_overlap') || text.includes('23P01'))
    return 'mentor';
  return null;
}

/** "Tue 10 Dec, 13:00 EAT" for a member's zone. */
export function formatWhen(at: Date, timeZone: string): string {
  let zone = timeZone;
  try {
    new Intl.DateTimeFormat('en-GB', { timeZone: zone });
  } catch {
    zone = 'Africa/Nairobi';
  }
  const text = new Intl.DateTimeFormat('en-GB', {
    timeZone: zone,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(at);
  const label = zone === 'Africa/Nairobi' ? 'EAT' : zone;
  return `${text} ${label}`;
}

/**
 * The booking state machine and everything that reacts to it (P2-M5). It has no HTTP and no availability logic, so the
 * API module and the worker both use it: a payment settled by a callback in the API or by the fallback job in the worker
 * confirms the booking the same way. Every transition is a compare-and-set on the status.
 */
@Injectable()
export class BookingCoreService {
  private readonly log = new Logger(BookingCoreService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: PlatformSettingsService,
    private readonly payments: PaymentsService,
    private readonly notifications: NotificationsService,
    private readonly audit: AuditService,
    private readonly analytics: AnalyticsService,
  ) {}

  async rules(): Promise<MentorshipRules> {
    const [free, late, hold, fee, commission, join] = await Promise.all([
      this.settings.get('mentorship.free_cancellation_hours', DEFAULT_RULES.freeCancellationHours),
      this.settings.get(
        'mentorship.late_cancellation_refund_percent',
        DEFAULT_RULES.lateRefundPercent,
      ),
      this.settings.get('mentorship.slot_hold_minutes', DEFAULT_RULES.holdMinutes),
      this.settings.get('mentorship.service_fee_minor', DEFAULT_RULES.serviceFeeMinor),
      this.settings.get('mentorship.commission_percent', DEFAULT_RULES.commissionPercent),
      this.settings.get('mentorship.join_window_minutes', DEFAULT_RULES.joinWindowMinutes),
    ]);
    const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
    return {
      freeCancellationHours: num(free, DEFAULT_RULES.freeCancellationHours),
      lateRefundPercent: Math.min(100, Math.max(0, num(late, DEFAULT_RULES.lateRefundPercent))),
      holdMinutes: Math.max(1, num(hold, DEFAULT_RULES.holdMinutes)),
      serviceFeeMinor: Math.max(0, Math.trunc(num(fee, 0))),
      commissionPercent: Math.min(100, Math.max(0, num(commission, 0))),
      joinWindowMinutes: Math.max(0, num(join, DEFAULT_RULES.joinWindowMinutes)),
    };
  }

  // ---- notifications ---------------------------------------------------------------------------

  private async tell(
    userId: string,
    type: string,
    title: string,
    body: string,
    bookingId: string,
    mentorSide: boolean,
  ): Promise<void> {
    try {
      await this.notifications.notify({
        userId,
        category: 'MENTORSHIP',
        type,
        title,
        body,
        deepLink: mentorSide ? '/mentorship/tools/requests' : '/mentorship/sessions',
        data: { bookingId },
      });
    } catch (e) {
      this.log.warn(`Notification ${type} to ${userId} failed: ${String(e)}`);
    }
  }

  private async names(b: MentorshipBooking): Promise<{ mentee: string; mentor: string }> {
    const users = await this.prisma.user.findMany({
      where: { id: { in: [b.menteeId, b.mentorUserId] } },
      select: { id: true, fullName: true, creativeProfile: { select: { displayName: true } } },
    });
    const name = (id: string) => {
      const u = users.find((x) => x.id === id);
      return u?.creativeProfile?.displayName ?? u?.fullName ?? 'A member';
    };
    return { mentee: name(b.menteeId), mentor: name(b.mentorUserId) };
  }

  // ---- payment events ----------------------------------------------------------------------------

  async onPaymentSucceeded(e: Extract<DomainEvent, { type: 'PaymentSucceeded' }>): Promise<void> {
    if (e.purpose !== 'MENTORSHIP' || e.referenceType !== BOOKING_REFERENCE_TYPE || !e.referenceId)
      return;
    const now = new Date();
    const confirmed = await this.prisma.mentorshipBooking.updateMany({
      where: { id: e.referenceId, status: 'PENDING_PAYMENT' },
      data: {
        status: 'CONFIRMED',
        holdExpiresAt: null,
        paymentId: e.paymentId,
        confirmedAt: now,
        scheduledAt: now,
        version: { increment: 1 },
      },
    });
    if (confirmed.count === 1) {
      await this.afterConfirmed(e.referenceId);
      return;
    }
    const b = await this.prisma.mentorshipBooking.findUnique({ where: { id: e.referenceId } });
    if (!b || b.paymentId === e.paymentId) return; // unknown, or this payment was already applied
    // Late success: the hold was released (timeout) before the money arrived. Re-confirm if the slot is still free.
    if (b.status === 'PAYMENT_FAILED' && b.startsAt > now) {
      try {
        const r = await this.prisma.mentorshipBooking.updateMany({
          where: { id: b.id, status: 'PAYMENT_FAILED' },
          data: {
            status: 'CONFIRMED',
            holdExpiresAt: null,
            paymentId: e.paymentId,
            confirmedAt: now,
            scheduledAt: now,
            version: { increment: 1 },
          },
        });
        if (r.count === 1) {
          await this.afterConfirmed(b.id);
          return;
        }
      } catch (err) {
        if (!exclusionViolation(err)) throw err;
      }
    }
    // The session cannot go ahead (slot taken, cancelled or past): give the money back in full.
    await this.prisma.mentorshipBooking.updateMany({
      where: { id: b.id, paymentId: null },
      data: { paymentId: e.paymentId, refundPercent: 100, refundMinor: e.amountMinor },
    });
    await this.refundSafely(e.paymentId, e.amountMinor, `Booking ${b.id} could not be confirmed`, {
      key: `booking-${b.id}-late-${e.paymentId}`,
    });
    await this.tell(
      b.menteeId,
      'mentorship.booking_refunded',
      'Booking not confirmed',
      'Your payment arrived after the time slot was released, so it is being refunded in full. Please book again.',
      b.id,
      false,
    );
  }

  async onPaymentFailed(e: Extract<DomainEvent, { type: 'PaymentFailed' }>): Promise<void> {
    if (e.purpose !== 'MENTORSHIP' || e.referenceType !== BOOKING_REFERENCE_TYPE || !e.referenceId)
      return;
    // Releases the hold. A late success is still handled by onPaymentSucceeded.
    await this.prisma.mentorshipBooking.updateMany({
      where: { id: e.referenceId, status: 'PENDING_PAYMENT' },
      data: { status: 'PAYMENT_FAILED', holdExpiresAt: null, version: { increment: 1 } },
    });
  }

  async onPaymentRefunded(e: Extract<DomainEvent, { type: 'PaymentRefunded' }>): Promise<void> {
    if (e.purpose !== 'MENTORSHIP' || e.referenceType !== BOOKING_REFERENCE_TYPE || !e.referenceId)
      return;
    // The refund amount is recorded when the booking is closed; fill it only if a staff refund came first.
    await this.prisma.mentorshipBooking.updateMany({
      where: { id: e.referenceId, refundMinor: null, status: { notIn: ACTIVE_STATUSES } },
      data: { refundMinor: e.amountMinor },
    });
  }

  private async afterConfirmed(bookingId: string): Promise<void> {
    const b = await this.prisma.mentorshipBooking.findUniqueOrThrow({ where: { id: bookingId } });
    this.analytics.track('booking_created', {}, b.menteeId);
    const n = await this.names(b);
    await this.tell(
      b.menteeId,
      'mentorship.booking_confirmed',
      'Booking confirmed',
      `${b.sessionName} with ${n.mentor}, ${formatWhen(b.startsAt, b.menteeTimeZone)}.`,
      b.id,
      false,
    );
    await this.tell(
      b.mentorUserId,
      'mentorship.booking_request',
      'New booking',
      `${n.mentee} booked ${b.sessionName}, ${formatWhen(b.startsAt, b.menteeTimeZone)}. Accept or decline it.`,
      b.id,
      true,
    );
  }

  async notifyRescheduled(b: MentorshipBooking, was: Date): Promise<void> {
    const n = await this.names(b);
    await this.tell(
      b.mentorUserId,
      'mentorship.booking_rescheduled',
      'Session rescheduled',
      `${n.mentee} moved ${b.sessionName} from ${formatWhen(was, b.menteeTimeZone)} to ${formatWhen(b.startsAt, b.menteeTimeZone)}.`,
      b.id,
      true,
    );
  }

  /** Confirms a booking that costs nothing (a free session type): no payment is needed. */
  async confirmFree(bookingId: string): Promise<void> {
    const now = new Date();
    const r = await this.prisma.mentorshipBooking.updateMany({
      where: { id: bookingId, status: 'PENDING_PAYMENT', totalMinor: 0 },
      data: {
        status: 'CONFIRMED',
        holdExpiresAt: null,
        confirmedAt: now,
        scheduledAt: now,
        version: { increment: 1 },
      },
    });
    if (r.count === 1) await this.afterConfirmed(bookingId);
  }

  // ---- refunds -----------------------------------------------------------------------------------

  /** Asks payments to refund. A refund problem never undoes the cancellation; finance sees it in the console. */
  private async refundSafely(
    paymentId: string,
    amountMinor: number,
    reason: string,
    o: { key: string; actorId?: string },
  ): Promise<boolean> {
    if (amountMinor <= 0) return true;
    try {
      await this.payments.refund({
        paymentId,
        amountMinor,
        reason,
        actor: { userId: o.actorId ?? null },
        idempotencyKey: o.key,
      });
      return true;
    } catch (e) {
      this.log.error(`Refund of ${amountMinor} on payment ${paymentId} failed: ${String(e)}`);
      return false;
    }
  }

  // ---- closing a booking -------------------------------------------------------------------------

  /** What cancelling would refund right now (used for the cancel preview and by cancel itself). */
  async refundFor(b: MentorshipBooking, who: Who, now: Date): Promise<Refund> {
    const paid = b.paymentId ? b.totalMinor : 0;
    if (b.status !== 'CONFIRMED' || paid === 0) return { percent: 0, amountMinor: 0 };
    if (who === 'MENTEE')
      return menteeCancellationRefund(paid, b.startsAt, now, await this.rules());
    return fullRefund(paid);
  }

  /**
   * Cancels a CONFIRMED (or still unpaid) booking. Mentee: 24 hour rule; mentor, decline and staff: 100%.
   * Returns the updated booking and the refund that was requested.
   */
  async close(
    bookingId: string,
    kind: 'MENTEE_CANCEL' | 'MENTOR_CANCEL' | 'MENTOR_DECLINE' | 'STAFF_CANCEL',
    actor: BookingActor,
    reason: string | null,
    now = new Date(),
  ): Promise<{ booking: MentorshipBooking; refund: Refund }> {
    const b = await this.prisma.mentorshipBooking.findUnique({ where: { id: bookingId } });
    if (!b) throw ApiException.notFound('We could not find that booking.');
    if (b.status !== 'CONFIRMED' && b.status !== 'PENDING_PAYMENT') {
      throw ApiException.invalidState('This booking can no longer be cancelled.', {
        status: b.status,
      });
    }
    if (b.status === 'CONFIRMED' && b.startsAt <= now && kind !== 'STAFF_CANCEL') {
      throw ApiException.invalidState('This session has already started.');
    }
    if (kind === 'MENTOR_DECLINE' && b.status !== 'CONFIRMED') {
      throw ApiException.invalidState('Only a confirmed booking can be declined.');
    }
    const refund = await this.refundFor(b, kind === 'MENTEE_CANCEL' ? 'MENTEE' : 'MENTOR', now);
    const status: BookingStatus =
      kind === 'MENTEE_CANCEL'
        ? 'CANCELLED_BY_MENTEE'
        : kind === 'MENTOR_DECLINE'
          ? 'DECLINED_BY_MENTOR'
          : 'CANCELLED_BY_MENTOR';
    const claimed = await this.prisma.mentorshipBooking.updateMany({
      where: { id: b.id, status: b.status, version: b.version },
      data: {
        status,
        holdExpiresAt: null,
        cancelledAt: now,
        cancelledById: actor.userId,
        cancelReason: reason,
        refundPercent: b.status === 'CONFIRMED' && b.paymentId ? refund.percent : null,
        refundMinor: b.status === 'CONFIRMED' && b.paymentId ? refund.amountMinor : null,
        version: { increment: 1 },
      },
    });
    if (claimed.count !== 1) {
      throw ApiException.conflict('This booking just changed. Refresh and try again.');
    }
    if (b.paymentId && refund.amountMinor > 0) {
      await this.refundSafely(
        b.paymentId,
        refund.amountMinor,
        `Mentorship booking ${b.id}: ${status.toLowerCase().replace(/_/g, ' ')}`,
        {
          key: `booking-${b.id}-close`,
          actorId: kind === 'STAFF_CANCEL' ? actor.userId : undefined,
        },
      );
    }
    if (kind === 'STAFF_CANCEL') {
      await this.audit.record({
        actorType: 'ADMIN',
        actorId: actor.userId,
        action: 'mentorship.booking.cancel',
        entityType: 'MentorshipBooking',
        entityId: b.id,
        before: { status: b.status },
        after: { status, reason, refundMinor: refund.amountMinor },
        ip: actor.ip,
        requestId: actor.requestId,
      });
    }
    const updated = await this.prisma.mentorshipBooking.findUniqueOrThrow({ where: { id: b.id } });
    if (b.status === 'CONFIRMED') {
      this.analytics.track(
        'booking_cancelled',
        { by: kind === 'MENTEE_CANCEL' ? 'mentee' : kind === 'STAFF_CANCEL' ? 'staff' : 'mentor' },
        actor.userId,
      );
    }
    await this.afterClosed(updated, kind, refund);
    return { booking: updated, refund };
  }

  private async afterClosed(
    b: MentorshipBooking,
    kind: 'MENTEE_CANCEL' | 'MENTOR_CANCEL' | 'MENTOR_DECLINE' | 'STAFF_CANCEL',
    refund: Refund,
  ): Promise<void> {
    if (b.status === 'CANCELLED_BY_MENTEE' && !b.confirmedAt) return; // an unpaid hold, nobody to tell
    const n = await this.names(b);
    const when = formatWhen(b.startsAt, b.menteeTimeZone);
    const money = formatMoney(refund.amountMinor, b.currency);
    if (kind === 'MENTEE_CANCEL') {
      await this.tell(
        b.mentorUserId,
        'mentorship.booking_cancelled',
        'Session cancelled',
        `${n.mentee} cancelled ${b.sessionName} (${when}).`,
        b.id,
        true,
      );
      await this.tell(
        b.menteeId,
        'mentorship.booking_cancelled',
        'Session cancelled',
        refund.amountMinor > 0
          ? `${money} (${refund.percent}%) is being refunded to you.`
          : 'No refund applies to this cancellation.',
        b.id,
        false,
      );
      return;
    }
    const title = kind === 'MENTOR_DECLINE' ? 'Booking declined' : 'Session cancelled';
    const who = kind === 'STAFF_CANCEL' ? 'Atarah support' : n.mentor;
    const verb = kind === 'MENTOR_DECLINE' ? 'declined' : 'cancelled';
    await this.tell(
      b.menteeId,
      kind === 'MENTOR_DECLINE' ? 'mentorship.booking_declined' : 'mentorship.booking_cancelled',
      title,
      `${who} ${verb} ${b.sessionName} (${when}). ${money} is being refunded to you in full.`,
      b.id,
      false,
    );
    if (kind === 'STAFF_CANCEL') {
      await this.tell(
        b.mentorUserId,
        'mentorship.booking_cancelled',
        title,
        `${b.sessionName} (${when}) was cancelled by Atarah support.`,
        b.id,
        true,
      );
    }
  }

  /** Mentor acknowledges a confirmed booking. Idempotent. */
  async accept(bookingId: string, mentorUserId: string): Promise<MentorshipBooking> {
    const b = await this.prisma.mentorshipBooking.findUnique({ where: { id: bookingId } });
    if (!b || b.mentorUserId !== mentorUserId)
      throw ApiException.notFound('We could not find that booking.');
    if (b.status !== 'CONFIRMED')
      throw ApiException.invalidState('Only a confirmed booking can be accepted.', {
        status: b.status,
      });
    if (b.acceptedAt) return b;
    const r = await this.prisma.mentorshipBooking.updateMany({
      where: { id: b.id, status: 'CONFIRMED', acceptedAt: null },
      data: { acceptedAt: new Date(), version: { increment: 1 } },
    });
    const updated = await this.prisma.mentorshipBooking.findUniqueOrThrow({ where: { id: b.id } });
    if (r.count === 1) {
      const n = await this.names(updated);
      await this.tell(
        updated.menteeId,
        'mentorship.booking_accepted',
        'Booking accepted',
        `${n.mentor} accepted ${updated.sessionName} (${formatWhen(updated.startsAt, updated.menteeTimeZone)}).`,
        updated.id,
        false,
      );
    }
    return updated;
  }

  /** Staff resolve a no-show. A mentor no-show refunds in full; a mentee no-show pays the mentor and refunds nothing. */
  async resolveNoShow(
    bookingId: string,
    party: NoShowParty,
    actor: BookingActor,
    reason: string,
    now = new Date(),
  ): Promise<{ booking: MentorshipBooking; refund: Refund }> {
    const b = await this.prisma.mentorshipBooking.findUnique({ where: { id: bookingId } });
    if (!b) throw ApiException.notFound('We could not find that booking.');
    if ((b.status !== 'CONFIRMED' && b.status !== 'COMPLETED') || b.startsAt > now) {
      throw ApiException.invalidState(
        'A no-show can only be recorded for a session that has started.',
        {
          status: b.status,
        },
      );
    }
    const refund: Refund =
      party === 'MENTOR' && b.paymentId ? fullRefund(b.totalMinor) : { percent: 0, amountMinor: 0 };
    const r = await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.mentorshipBooking.updateMany({
        where: { id: b.id, status: b.status, version: b.version },
        data: {
          status: 'NO_SHOW',
          noShowParty: party,
          cancelReason: reason,
          refundPercent: refund.percent,
          refundMinor: refund.amountMinor,
          version: { increment: 1 },
        },
      });
      if (claimed.count !== 1) return false;
      if (b.status === 'COMPLETED') await this.recomputeSessions(b.mentorId, tx);
      return true;
    });
    if (!r) throw ApiException.conflict('This booking just changed. Refresh and try again.');
    if (refund.amountMinor > 0 && b.paymentId) {
      await this.refundSafely(
        b.paymentId,
        refund.amountMinor,
        `Mentor no-show on booking ${b.id}`,
        {
          key: `booking-${b.id}-no-show`,
          actorId: actor.userId,
        },
      );
    }
    await this.audit.record({
      actorType: 'ADMIN',
      actorId: actor.userId,
      action: 'mentorship.booking.no_show',
      entityType: 'MentorshipBooking',
      entityId: b.id,
      before: { status: b.status },
      after: { status: 'NO_SHOW', party, reason, refundMinor: refund.amountMinor },
      ip: actor.ip,
      requestId: actor.requestId,
    });
    const updated = await this.prisma.mentorshipBooking.findUniqueOrThrow({ where: { id: b.id } });
    const text =
      party === 'MENTOR'
        ? `${updated.sessionName} was recorded as a mentor no-show. You are being refunded in full.`
        : `${updated.sessionName} was recorded as a no-show. No refund applies.`;
    await this.tell(
      updated.menteeId,
      'mentorship.no_show',
      'Session no-show recorded',
      text,
      b.id,
      false,
    );
    await this.tell(
      updated.mentorUserId,
      'mentorship.no_show',
      'Session no-show recorded',
      `${updated.sessionName} was recorded as a ${party === 'MENTOR' ? 'mentor' : 'mentee'} no-show.`,
      b.id,
      true,
    );
    return { booking: updated, refund };
  }

  // ---- stats -------------------------------------------------------------------------------------

  /** Sessions count from completed bookings. Recomputed, so a no-show correction cannot drift it. */
  async recomputeSessions(
    mentorId: string,
    db: Pick<PrismaService, 'mentorshipBooking' | 'mentorProfile'> = this.prisma,
  ): Promise<void> {
    const count = await db.mentorshipBooking.count({ where: { mentorId, status: 'COMPLETED' } });
    await db.mentorProfile.update({ where: { id: mentorId }, data: { sessionsCount: count } });
  }

  /** Rating average and count from visible feedback. */
  async recomputeRating(
    mentorId: string,
    db: Pick<PrismaService, 'mentorshipFeedback' | 'mentorProfile'> = this.prisma,
  ): Promise<void> {
    const agg = await db.mentorshipFeedback.aggregate({
      where: { mentorId, visibility: 'VISIBLE' },
      _avg: { rating: true },
      _count: { _all: true },
    });
    await db.mentorProfile.update({
      where: { id: mentorId },
      data: {
        ratingAverage: Math.round((agg._avg.rating ?? 0) * 10) / 10,
        ratingCount: agg._count._all,
      },
    });
  }

  // ---- jobs --------------------------------------------------------------------------------------

  /**
   * Releases holds whose time is up (the slot becomes bookable again). A hold with a payment still in flight is kept
   * until that payment settles; the payment's own timeout then releases it.
   */
  async releaseExpiredHolds(now = new Date(), mentorId?: string): Promise<number> {
    const expired = await this.prisma.mentorshipBooking.findMany({
      where: {
        status: 'PENDING_PAYMENT',
        holdExpiresAt: { lt: now },
        ...(mentorId ? { mentorId } : {}),
      },
      select: { id: true },
      take: 500,
    });
    if (expired.length === 0) return 0;
    const inFlight = await this.prisma.payment.findMany({
      where: {
        referenceType: BOOKING_REFERENCE_TYPE,
        referenceId: { in: expired.map((x) => x.id) },
        status: { in: ['INITIATED', 'PENDING'] },
      },
      select: { referenceId: true },
    });
    const busy = new Set(inFlight.map((p) => p.referenceId));
    const ids = expired.map((x) => x.id).filter((id) => !busy.has(id));
    if (ids.length === 0) return 0;
    const r = await this.prisma.mentorshipBooking.updateMany({
      where: { id: { in: ids }, status: 'PENDING_PAYMENT', holdExpiresAt: { lt: now } },
      data: { status: 'PAYMENT_FAILED', holdExpiresAt: null, version: { increment: 1 } },
    });
    return r.count;
  }

  /** Marks finished sessions COMPLETED and refreshes the mentors' session counts. */
  async completeFinished(now = new Date()): Promise<number> {
    const cutoff = new Date(now.getTime() - COMPLETE_AFTER_END_MINUTES * 60_000);
    const due = await this.prisma.mentorshipBooking.findMany({
      where: { status: 'CONFIRMED', endsAt: { lte: cutoff } },
      select: { id: true, mentorId: true },
      take: 500,
    });
    if (due.length === 0) return 0;
    const r = await this.prisma.mentorshipBooking.updateMany({
      where: { id: { in: due.map((d) => d.id) }, status: 'CONFIRMED' },
      data: { status: 'COMPLETED', completedAt: now, version: { increment: 1 } },
    });
    for (const mentorId of new Set(due.map((d) => d.mentorId))) {
      await this.recomputeSessions(mentorId);
    }
    for (let i = 0; i < r.count; i += 1) this.analytics.track('booking_completed', {});
    return r.count;
  }

  /** Sends the 24 hour and 1 hour reminders that are due. Each is claimed first, so a second worker cannot repeat it. */
  async sendReminders(now = new Date()): Promise<{ sent: number }> {
    const rows = await this.prisma.mentorshipBooking.findMany({
      where: {
        status: 'CONFIRMED',
        startsAt: { gt: now, lte: new Date(now.getTime() + 25 * 3_600_000) },
        OR: [{ reminder24SentAt: null }, { reminder1SentAt: null }],
      },
      take: 500,
    });
    let sent = 0;
    for (const b of rows) {
      for (const kind of dueReminders(b, now)) {
        const claim = await this.prisma.mentorshipBooking.updateMany({
          where: {
            id: b.id,
            status: 'CONFIRMED',
            startsAt: b.startsAt,
            ...(kind === '24h' ? { reminder24SentAt: null } : { reminder1SentAt: null }),
          },
          data: kind === '24h' ? { reminder24SentAt: now } : { reminder1SentAt: now },
        });
        if (claim.count !== 1) continue;
        const n = await this.names(b);
        const lead = kind === '24h' ? 'tomorrow' : 'in one hour';
        const type = kind === '24h' ? 'mentorship.reminder_24h' : 'mentorship.reminder_1h';
        await this.tell(
          b.menteeId,
          type,
          'Session reminder',
          `${b.sessionName} with ${n.mentor} is ${lead} (${formatWhen(b.startsAt, b.menteeTimeZone)}).`,
          b.id,
          false,
        );
        await this.tell(
          b.mentorUserId,
          type,
          'Session reminder',
          `${b.sessionName} with ${n.mentee} is ${lead} (${formatWhen(b.startsAt, b.menteeTimeZone)}).`,
          b.id,
          true,
        );
        sent += 1;
      }
    }
    return { sent };
  }
}
