import { Injectable } from '@nestjs/common';
import { type MentorshipBooking, Prisma } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { ApiException } from '../common/api.exception';
import { pageMeta } from '../common/pagination';
import { PaymentsService } from '../payments/payments.service';
import { PrismaService } from '../prisma/prisma.service';
import { BookingCoreService, type BookingActor } from './booking-core.service';
import {
  type AdminBookingDetailDto,
  type AdminBookingDto,
  type AdminBookingRefundRequestDto,
  type AdminBookingsQueryDto,
  type AdminFeedbackDto,
  type AdminFeedbackQueryDto,
  type PayoutReportDto,
  type PayoutRowDto,
} from './booking.dto';
import { MentorViewsService } from './mentor-views.service';

const CANCELLATION_STATUSES = [
  'CANCELLED_BY_MENTEE',
  'CANCELLED_BY_MENTOR',
  'DECLINED_BY_MENTOR',
  'NO_SHOW',
] as const;
const DAY_MS = 86_400_000;

const csvCell = (v: string | number): string => {
  let s = String(v);
  // Stop spreadsheet formula injection from names a member chose.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Staff operations on bookings, cancellations, refunds, no-shows, payouts and feedback (P2-M5). */
@Injectable()
export class AdminBookingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly core: BookingCoreService,
    private readonly payments: PaymentsService,
    private readonly views: MentorViewsService,
    private readonly audit: AuditService,
  ) {}

  private async dtos(rows: MentorshipBooking[]): Promise<AdminBookingDto[]> {
    const people = await this.views.people([
      ...new Set(rows.flatMap((r) => [r.menteeId, r.mentorUserId])),
    ]);
    const ref = (id: string) => {
      const p = people.get(id);
      return { userId: id, name: p?.displayName ?? 'Unknown', email: p?.email ?? null };
    };
    return rows.map((r) => ({
      id: r.id,
      status: r.status,
      mentee: ref(r.menteeId),
      mentor: ref(r.mentorUserId),
      sessionName: r.sessionName,
      startsAt: r.startsAt.toISOString(),
      endsAt: r.endsAt.toISOString(),
      totalMinor: r.totalMinor,
      currency: r.currency,
      refundMinor: r.refundMinor,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  async list(q: AdminBookingsQueryDto) {
    const where: Prisma.MentorshipBookingWhereInput = {
      ...(q.status ? { status: q.status } : {}),
      ...(q.cancellations && !q.status ? { status: { in: [...CANCELLATION_STATUSES] } } : {}),
      ...(q.mentorId ? { mentorId: q.mentorId } : {}),
      ...(q.menteeId ? { menteeId: q.menteeId } : {}),
      ...(q.from || q.to
        ? {
            startsAt: {
              ...(q.from ? { gte: new Date(q.from) } : {}),
              ...(q.to ? { lt: new Date(q.to) } : {}),
            },
          }
        : {}),
    };
    const [rows, total] = await Promise.all([
      this.prisma.mentorshipBooking.findMany({
        where,
        orderBy: { startsAt: 'desc' },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      }),
      this.prisma.mentorshipBooking.count({ where }),
    ]);
    return { items: await this.dtos(rows), meta: pageMeta(q, total) };
  }

  private async load(id: string): Promise<MentorshipBooking> {
    const b = await this.prisma.mentorshipBooking.findUnique({ where: { id } });
    if (!b) throw ApiException.notFound('We could not find that booking.');
    return b;
  }

  async detail(id: string): Promise<AdminBookingDetailDto> {
    const b = await this.load(id);
    const [base] = await this.dtos([b]);
    const [payment, refunds, ledger, feedback] = await Promise.all([
      b.paymentId ? this.prisma.payment.findUnique({ where: { id: b.paymentId } }) : null,
      b.paymentId
        ? this.prisma.refund.findMany({
            where: { paymentId: b.paymentId },
            orderBy: { createdAt: 'asc' },
          })
        : [],
      b.paymentId
        ? this.prisma.ledgerTransaction.findMany({
            where: { paymentId: b.paymentId },
            orderBy: { createdAt: 'asc' },
          })
        : [],
      this.prisma.mentorshipFeedback.findUnique({ where: { bookingId: b.id } }),
    ]);
    return {
      ...base!,
      objective: b.objective,
      meetingLink: b.meetingLink,
      cancelReason: b.cancelReason,
      noShowParty: b.noShowParty,
      accepted: !!b.acceptedAt,
      rescheduleCount: b.rescheduleCount,
      payment: payment
        ? {
            id: payment.id,
            status: payment.status,
            amountMinor: Number(payment.amountMinor),
            refundedMinor: Number(payment.refundedMinor),
            platformFeeMinor: Number(payment.platformFeeMinor),
            receiptNumber: payment.receiptNumber,
          }
        : null,
      refunds: refunds.map((r) => ({
        id: r.id,
        amountMinor: Number(r.amountMinor),
        status: r.status,
        reason: r.reason,
        createdAt: r.createdAt.toISOString(),
      })),
      ledger: ledger.map((l) => ({
        id: l.id,
        type: l.type,
        grossMinor: Number(l.grossMinor),
        platformFeeMinor: Number(l.platformFeeMinor),
        netMinor: Number(l.netMinor),
        createdAt: l.createdAt.toISOString(),
      })),
      feedback: feedback ? (await this.feedbackDtos([feedback]))[0]! : null,
    };
  }

  async cancel(actor: BookingActor, id: string, reason: string) {
    await this.load(id);
    await this.core.close(id, 'STAFF_CANCEL', actor, reason);
    return this.detail(id);
  }

  async noShow(actor: BookingActor, id: string, party: 'MENTEE' | 'MENTOR', reason: string) {
    await this.core.resolveNoShow(id, party, actor, reason);
    return this.detail(id);
  }

  /** An extra refund by finance (a goodwill or partial refund). The payment module enforces the refundable amount. */
  async refund(actor: BookingActor, id: string, dto: AdminBookingRefundRequestDto) {
    const b = await this.load(id);
    if (!b.paymentId) throw ApiException.invalidState('This booking has no payment to refund.');
    await this.payments.refund({
      paymentId: b.paymentId,
      amountMinor: dto.amountMinor,
      reason: dto.reason,
      actor: { userId: actor.userId, ip: actor.ip, requestId: actor.requestId },
    });
    await this.audit.record({
      actorType: 'ADMIN',
      actorId: actor.userId,
      action: 'mentorship.booking.refund',
      entityType: 'MentorshipBooking',
      entityId: id,
      after: { amountMinor: dto.amountMinor ?? 'remaining', reason: dto.reason },
      ip: actor.ip,
      requestId: actor.requestId,
    });
    return this.detail(id);
  }

  // ---- payouts -----------------------------------------------------------------------------------

  /**
   * What each mentor is owed for the period, from the ledger: gross received (PAYMENT rows), refunded (REFUND rows),
   * platform fee kept and the net owed. Payouts are manual in Phase 2; finance pays this out and records it elsewhere.
   */
  async payoutReport(q: { from?: string; to?: string }): Promise<PayoutReportDto> {
    const to = q.to ? new Date(q.to) : new Date();
    const from = q.from ? new Date(q.from) : new Date(to.getTime() - 30 * DAY_MS);
    if (from >= to) throw ApiException.validation('"from" must be before "to".');
    const rows = await this.prisma.$queryRaw<
      Array<{
        payeeId: string;
        currency: string;
        sessions: bigint;
        gross: bigint;
        refunded: bigint;
        fee: bigint;
        net: bigint;
      }>
    >(Prisma.sql`
      SELECT t."payeeId", t."currency",
        COUNT(*) FILTER (WHERE t."type" = 'PAYMENT') AS sessions,
        COALESCE(SUM(t."grossMinor") FILTER (WHERE t."type" = 'PAYMENT'), 0) AS gross,
        COALESCE(-SUM(t."grossMinor") FILTER (WHERE t."type" = 'REFUND'), 0) AS refunded,
        COALESCE(SUM(t."platformFeeMinor"), 0) AS fee,
        COALESCE(SUM(t."netMinor"), 0) AS net
      FROM "transactions" t
      JOIN "payments" p ON p."id" = t."paymentId"
      WHERE t."payeeId" IS NOT NULL AND p."purpose" = 'MENTORSHIP'
        AND t."createdAt" >= ${from} AND t."createdAt" < ${to}
      GROUP BY t."payeeId", t."currency"
      ORDER BY SUM(t."netMinor") DESC`);
    // Refunds still waiting for finance to pay out are not in the ledger yet; hold them back so a mentor is not overpaid.
    const pending = await this.prisma.$queryRaw<
      Array<{ payeeId: string; amount: bigint }>
    >(Prisma.sql`
      SELECT p."payeeId", COALESCE(SUM(r."amountMinor"), 0) AS amount
      FROM "refunds" r JOIN "payments" p ON p."id" = r."paymentId"
      WHERE r."status" = 'PENDING' AND p."payeeId" IS NOT NULL AND p."purpose" = 'MENTORSHIP'
      GROUP BY p."payeeId"`);
    const hold = new Map(pending.map((x) => [x.payeeId, Number(x.amount)]));
    const people = await this.views.people(rows.map((r) => r.payeeId));
    const out: PayoutRowDto[] = rows.map((r) => ({
      mentorUserId: r.payeeId,
      mentorName: people.get(r.payeeId)?.displayName ?? 'Unknown',
      mentorEmail: people.get(r.payeeId)?.email ?? null,
      currency: r.currency.trim(),
      sessions: Number(r.sessions),
      grossMinor: Number(r.gross),
      refundedMinor: Number(r.refunded),
      platformFeeMinor: Number(r.fee),
      pendingRefundMinor: hold.get(r.payeeId) ?? 0,
      netMinor: Number(r.net) - (hold.get(r.payeeId) ?? 0),
    }));
    return { from: from.toISOString(), to: to.toISOString(), rows: out };
  }

  /** The CSV download route of this controller: the same file, with the export written to the audit log (P2-M8). */
  async payoutCsvAudited(actor: BookingActor, q: { from?: string; to?: string }): Promise<string> {
    const csv = await this.payoutCsv(q);
    await this.audit.record({
      actorType: 'ADMIN',
      actorId: actor.userId,
      action: 'finance.export',
      entityType: 'finance_export',
      after: { what: 'payouts', rows: csv.split('\r\n').length - 2 },
      ip: actor.ip ?? null,
      requestId: actor.requestId ?? null,
    });
    return csv;
  }

  async payoutCsv(q: { from?: string; to?: string }): Promise<string> {
    const report = await this.payoutReport(q);
    const money = (minor: number) => (minor / 100).toFixed(2);
    const head = [
      'mentor_user_id',
      'mentor_name',
      'mentor_email',
      'currency',
      'sessions',
      'gross',
      'refunded',
      'platform_fee',
      'pending_refunds',
      'net_owed',
    ];
    const lines = [head.join(',')];
    for (const r of report.rows) {
      lines.push(
        [
          r.mentorUserId,
          r.mentorName,
          r.mentorEmail ?? '',
          r.currency,
          r.sessions,
          money(r.grossMinor),
          money(r.refundedMinor),
          money(r.platformFeeMinor),
          money(r.pendingRefundMinor),
          money(r.netMinor),
        ]
          .map(csvCell)
          .join(','),
      );
    }
    return `${lines.join('\r\n')}\r\n`;
  }

  // ---- feedback moderation -----------------------------------------------------------------------

  private async feedbackDtos(
    rows: Array<{
      id: string;
      bookingId: string;
      menteeId: string;
      mentorId: string;
      rating: number;
      comment: string | null;
      visibility: 'VISIBLE' | 'HIDDEN';
      moderationNote: string | null;
      createdAt: Date;
    }>,
  ): Promise<AdminFeedbackDto[]> {
    const mentors = await this.prisma.mentorProfile.findMany({
      where: { id: { in: rows.map((r) => r.mentorId) } },
      select: { id: true, userId: true },
    });
    const people = await this.views.people([
      ...rows.map((r) => r.menteeId),
      ...mentors.map((m) => m.userId),
    ]);
    const mentorUser = new Map(mentors.map((m) => [m.id, m.userId]));
    return rows.map((r) => ({
      id: r.id,
      bookingId: r.bookingId,
      menteeName: people.get(r.menteeId)?.displayName ?? 'Unknown',
      mentorName: people.get(mentorUser.get(r.mentorId) ?? '')?.displayName ?? 'Unknown',
      rating: r.rating,
      comment: r.comment,
      visibility: r.visibility,
      moderationNote: r.moderationNote,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  async listFeedback(q: AdminFeedbackQueryDto) {
    const where: Prisma.MentorshipFeedbackWhereInput = q.visibility
      ? { visibility: q.visibility }
      : {};
    const [rows, total] = await Promise.all([
      this.prisma.mentorshipFeedback.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      }),
      this.prisma.mentorshipFeedback.count({ where }),
    ]);
    return { items: await this.feedbackDtos(rows), meta: pageMeta(q, total) };
  }

  /** Hides or restores a review; the mentor's rating is recomputed from visible reviews. Audited. */
  async moderateFeedback(
    actor: BookingActor,
    id: string,
    to: 'VISIBLE' | 'HIDDEN',
    reason: string,
  ): Promise<AdminFeedbackDto> {
    const f = await this.prisma.mentorshipFeedback.findUnique({ where: { id } });
    if (!f) throw ApiException.notFound('We could not find that review.');
    await this.prisma.$transaction(async (tx) => {
      await tx.mentorshipFeedback.update({
        where: { id },
        data: {
          visibility: to,
          moderatedById: actor.userId,
          moderatedAt: new Date(),
          moderationNote: reason,
        },
      });
      await this.core.recomputeRating(f.mentorId, tx as never);
      await this.audit.record(
        {
          actorType: 'ADMIN',
          actorId: actor.userId,
          action: to === 'HIDDEN' ? 'mentorship.feedback.hide' : 'mentorship.feedback.restore',
          entityType: 'MentorshipFeedback',
          entityId: id,
          before: { visibility: f.visibility },
          after: { visibility: to, reason },
          ip: actor.ip,
          requestId: actor.requestId,
        },
        tx,
      );
    });
    const updated = await this.prisma.mentorshipFeedback.findUniqueOrThrow({ where: { id } });
    return (await this.feedbackDtos([updated]))[0]!;
  }
}
