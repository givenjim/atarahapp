import { Injectable } from '@nestjs/common';
import { Prisma, type MentorshipBooking } from '@prisma/client';
import { ApiException } from '../common/api.exception';
import { pageMeta } from '../common/pagination';
import { formatMoney } from '../payments/payment-money';
import { PrismaService } from '../prisma/prisma.service';
import { isValidTimeZone } from './availability';
import { AvailabilityService } from './availability.service';
import { BookingCoreService, exclusionViolation, formatWhen } from './booking-core.service';
import { buildIcs, canJoin, canReschedule, MAX_ACTIVE_HOLDS_PER_MEMBER } from './booking-rules';
import {
  type BookingDto,
  type BookingFeedbackDto,
  type BookingPaymentDto,
  type BookingsQueryDto,
  type CreateBookingDto,
  type MentorBookingDto,
  type YourMentorDto,
} from './booking.dto';
import { isBookable, MentorViewsService } from './mentor-views.service';

const DEFAULT_ZONE = 'Africa/Nairobi';
const MINUTE = 60_000;

/** Member and mentor facing booking operations (P2-M5). State changes themselves live in `BookingCoreService`. */
@Injectable()
export class BookingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly core: BookingCoreService,
    private readonly availability: AvailabilityService,
    private readonly views: MentorViewsService,
  ) {}

  // ---- creating a booking ------------------------------------------------------------------------

  /** "Review booking": checks the slot, holds it for the hold time and returns the order summary. */
  async create(userId: string, key: string, dto: CreateBookingDto): Promise<BookingDto> {
    const replay = await this.prisma.mentorshipBooking.findUnique({
      where: { menteeId_idempotencyKey: { menteeId: userId, idempotencyKey: key } },
    });
    if (replay) {
      if (
        replay.mentorId !== dto.mentorId ||
        replay.startsAt.getTime() !== Date.parse(dto.startsAt)
      )
        throw ApiException.conflict('That Idempotency-Key was already used for another booking.');
      return this.one(replay, userId);
    }
    const tz = dto.timeZone ?? DEFAULT_ZONE;
    if (!isValidTimeZone(tz))
      throw ApiException.validation('That time zone is not valid.', { field: 'timeZone' });
    const startsAt = new Date(dto.startsAt);
    const now = new Date();

    const mentor = await this.prisma.mentorProfile.findFirst({
      where: { id: dto.mentorId, status: 'APPROVED' },
      include: { sessionTypes: true },
    });
    const people = mentor ? await this.views.people([mentor.userId]) : null;
    if (!mentor || !people?.get(mentor.userId)?.active)
      throw ApiException.notFound('That mentor is not available.');
    if (mentor.userId === userId)
      throw ApiException.forbidden('You cannot book your own sessions.');
    const type = mentor.sessionTypes.find((t) => t.id === dto.sessionTypeId && isBookable(t));
    if (!type) throw ApiException.notFound('That session is not available.');

    // Let go of holds that ran out, so their slots count as free below.
    await this.core.releaseExpiredHolds(now, mentor.id);
    const holds = await this.prisma.mentorshipBooking.count({
      where: { menteeId: userId, status: 'PENDING_PAYMENT', holdExpiresAt: { gt: now } },
    });
    if (holds >= MAX_ACTIVE_HOLDS_PER_MEMBER)
      throw ApiException.conflict(
        'Finish or cancel your pending bookings before starting another.',
      );

    const schedule = await this.availability.scheduleFor(mentor.id, mentor.timeZone, now);
    const free = await this.availability.slots(
      mentor.id,
      schedule,
      type.durationMinutes,
      startsAt,
      new Date(startsAt.getTime() + 1_000),
      now,
    );
    if (free.length !== 1 || free[0]!.getTime() !== startsAt.getTime())
      throw ApiException.conflict('That time is no longer available. Pick another slot.', {
        code: 'SLOT_UNAVAILABLE',
      });

    const rules = await this.core.rules();
    const feeMinor = type.priceMinor > 0 ? rules.serviceFeeMinor : 0;
    const totalMinor = type.priceMinor + feeMinor;
    const endsAt = new Date(startsAt.getTime() + type.durationMinutes * MINUTE);
    let row: MentorshipBooking;
    try {
      row = await this.prisma.mentorshipBooking.create({
        data: {
          menteeId: userId,
          mentorId: mentor.id,
          mentorUserId: mentor.userId,
          sessionTypeId: type.id,
          sessionName: type.name,
          durationMinutes: type.durationMinutes,
          startsAt,
          endsAt,
          objective: dto.objective?.trim() || null,
          status: 'PENDING_PAYMENT',
          holdExpiresAt: new Date(now.getTime() + rules.holdMinutes * MINUTE),
          priceMinor: type.priceMinor,
          feeMinor,
          totalMinor,
          currency: type.currency,
          menteeTimeZone: tz,
          idempotencyKey: key,
          meetingLink: mentor.videoCallLink,
        },
      });
    } catch (e) {
      const which = exclusionViolation(e);
      if (which === 'mentee')
        throw ApiException.conflict('You already have a session at that time.', {
          code: 'MENTEE_BUSY',
        });
      if (which)
        throw ApiException.conflict('That time was just taken. Pick another slot.', {
          code: 'SLOT_UNAVAILABLE',
        });
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        const again = await this.prisma.mentorshipBooking.findUnique({
          where: { menteeId_idempotencyKey: { menteeId: userId, idempotencyKey: key } },
        });
        if (again) return this.one(again, userId);
      }
      throw e;
    }
    if (totalMinor === 0) {
      await this.core.confirmFree(row.id);
      row = await this.prisma.mentorshipBooking.findUniqueOrThrow({ where: { id: row.id } });
    }
    return this.one(row, userId);
  }

  // ---- reading -----------------------------------------------------------------------------------

  async list(userId: string, q: BookingsQueryDto) {
    const now = new Date();
    const tab = q.tab ?? 'upcoming';
    const where: Prisma.MentorshipBookingWhereInput =
      tab === 'upcoming'
        ? {
            menteeId: userId,
            OR: [
              { status: 'CONFIRMED', endsAt: { gt: now } },
              { status: 'PENDING_PAYMENT', holdExpiresAt: { gt: now } },
            ],
          }
        : {
            menteeId: userId,
            NOT: {
              OR: [
                { status: 'CONFIRMED', endsAt: { gt: now } },
                { status: 'PENDING_PAYMENT' },
                { status: 'PAYMENT_FAILED' },
              ],
            },
          };
    const [rows, total] = await Promise.all([
      this.prisma.mentorshipBooking.findMany({
        where,
        orderBy: tab === 'upcoming' ? { startsAt: 'asc' } : { startsAt: 'desc' },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      }),
      this.prisma.mentorshipBooking.count({ where }),
    ]);
    return { items: await this.many(rows, now), meta: pageMeta(q, total) };
  }

  private async mine(userId: string, id: string): Promise<MentorshipBooking> {
    const row = await this.prisma.mentorshipBooking.findUnique({ where: { id } });
    if (!row || row.menteeId !== userId)
      throw ApiException.notFound('We could not find that booking.');
    return row;
  }

  async get(userId: string, id: string): Promise<BookingDto> {
    return this.one(await this.mine(userId, id), userId);
  }

  private async one(row: MentorshipBooking, _userId: string): Promise<BookingDto> {
    return (await this.many([row], new Date()))[0]!;
  }

  /** Builds booking views for a page of bookings with one query per related table. */
  async many(rows: MentorshipBooking[], now = new Date()): Promise<BookingDto[]> {
    if (rows.length === 0) return [];
    const rules = await this.core.rules();
    const mentorIds = [...new Set(rows.map((r) => r.mentorId))];
    const [mentors, feedback, payments] = await Promise.all([
      this.prisma.mentorProfile.findMany({
        where: { id: { in: mentorIds } },
        select: { id: true, userId: true, headline: true },
      }),
      this.prisma.mentorshipFeedback.findMany({
        where: { bookingId: { in: rows.map((r) => r.id) } },
        select: { bookingId: true, rating: true, comment: true },
      }),
      this.prisma.payment.findMany({
        where: { id: { in: rows.flatMap((r) => (r.paymentId ? [r.paymentId] : [])) } },
        select: { id: true, receiptNumber: true },
      }),
    ]);
    const people = await this.views.people(mentors.map((m) => m.userId));
    const mentorById = new Map(mentors.map((m) => [m.id, m]));
    const fb = new Map(feedback.map((f) => [f.bookingId, f]));
    const receipt = new Map(payments.map((p) => [p.id, p.receiptNumber]));
    const out: BookingDto[] = [];
    for (const r of rows) {
      const m = mentorById.get(r.mentorId);
      const person = m ? people.get(m.userId) : undefined;
      const joinable = r.status === 'CONFIRMED' && canJoin(r.startsAt, r.endsAt, now, rules);
      const confirmedFuture = r.status === 'CONFIRMED' && r.startsAt > now;
      const preview = confirmedFuture ? await this.core.refundFor(r, 'MENTEE', now) : null;
      const f = fb.get(r.id);
      out.push({
        id: r.id,
        status: r.status,
        mentor: {
          id: r.mentorId,
          userId: r.mentorUserId,
          name: person?.displayName ?? 'Mentor',
          avatarUrl: person?.avatarUrl ?? null,
          headline: m?.headline ?? '',
        },
        sessionTypeId: r.sessionTypeId,
        sessionName: r.sessionName,
        durationMinutes: r.durationMinutes,
        format: 'VIDEO_CALL',
        startsAt: r.startsAt.toISOString(),
        endsAt: r.endsAt.toISOString(),
        objective: r.objective,
        holdExpiresAt:
          r.status === 'PENDING_PAYMENT' && r.holdExpiresAt ? r.holdExpiresAt.toISOString() : null,
        priceMinor: r.priceMinor,
        feeMinor: r.feeMinor,
        feeLabel: r.feeMinor === 0 ? 'KES 0 · Pro member' : formatMoney(r.feeMinor, r.currency),
        totalMinor: r.totalMinor,
        currency: r.currency,
        policy: {
          freeHours: rules.freeCancellationHours,
          lateRefundPercent: rules.lateRefundPercent,
        },
        menteeTimeZone: r.menteeTimeZone,
        meetingLink: joinable ? r.meetingLink : null,
        hasMeetingLink: !!r.meetingLink,
        canJoin: joinable,
        canReschedule: confirmedFuture && canReschedule(r.startsAt, now),
        canCancel: confirmedFuture || (r.status === 'PENDING_PAYMENT' && !!r.holdExpiresAt),
        cancelPreview: preview ?? { percent: 0, amountMinor: 0 },
        accepted: !!r.acceptedAt,
        paymentId: r.paymentId,
        receiptNumber: r.paymentId ? (receipt.get(r.paymentId) ?? null) : null,
        refundPercent: r.refundPercent,
        refundMinor: r.refundMinor,
        cancelReason: r.cancelReason,
        feedback: f ? { rating: f.rating, comment: f.comment } : null,
        canRate: r.status === 'COMPLETED' && !f,
        rescheduleCount: r.rescheduleCount,
        createdAt: r.createdAt.toISOString(),
      });
    }
    return out;
  }

  // ---- mentee actions ----------------------------------------------------------------------------

  async cancel(userId: string, id: string, reason?: string): Promise<BookingDto> {
    await this.mine(userId, id);
    const { booking } = await this.core.close(id, 'MENTEE_CANCEL', { userId }, reason ?? null);
    return this.one(booking, userId);
  }

  async reschedule(userId: string, id: string, startsAtIso: string): Promise<BookingDto> {
    const b = await this.mine(userId, id);
    const now = new Date();
    if (b.status !== 'CONFIRMED')
      throw ApiException.invalidState('Only a confirmed session can be rescheduled.', {
        status: b.status,
      });
    if (!canReschedule(b.startsAt, now))
      throw ApiException.invalidState(
        'Sessions can be rescheduled up to 24 hours before they start.',
      );
    const startsAt = new Date(startsAtIso);
    if (startsAt.getTime() === b.startsAt.getTime())
      throw ApiException.validation('Pick a different time.', { field: 'startsAt' });
    const mentor = await this.prisma.mentorProfile.findFirst({
      where: { id: b.mentorId, status: 'APPROVED' },
    });
    if (!mentor) throw ApiException.invalidState('This mentor is not taking bookings right now.');
    const schedule = await this.availability.scheduleFor(mentor.id, mentor.timeZone, now);
    const free = await this.availability.slots(
      mentor.id,
      schedule,
      b.durationMinutes,
      startsAt,
      new Date(startsAt.getTime() + 1_000),
      now,
    );
    if (free.length !== 1 || free[0]!.getTime() !== startsAt.getTime())
      throw ApiException.conflict('That time is not available. Pick another slot.', {
        code: 'SLOT_UNAVAILABLE',
      });
    const endsAt = new Date(startsAt.getTime() + b.durationMinutes * MINUTE);
    try {
      const r = await this.prisma.mentorshipBooking.updateMany({
        where: { id: b.id, status: 'CONFIRMED', version: b.version },
        data: {
          startsAt,
          endsAt,
          scheduledAt: now,
          acceptedAt: null,
          reminder24SentAt: null,
          reminder1SentAt: null,
          rescheduleCount: { increment: 1 },
          version: { increment: 1 },
        },
      });
      if (r.count !== 1)
        throw ApiException.conflict('This booking just changed. Refresh and try again.');
    } catch (e) {
      const which = exclusionViolation(e);
      if (which === 'mentee')
        throw ApiException.conflict('You already have a session at that time.', {
          code: 'MENTEE_BUSY',
        });
      if (which)
        throw ApiException.conflict('That time was just taken. Pick another slot.', {
          code: 'SLOT_UNAVAILABLE',
        });
      throw e;
    }
    const updated = await this.prisma.mentorshipBooking.findUniqueOrThrow({ where: { id } });
    await this.core.notifyRescheduled(updated, b.startsAt);
    return this.one(updated, userId);
  }

  async feedback(userId: string, id: string, dto: BookingFeedbackDto): Promise<BookingDto> {
    const b = await this.mine(userId, id);
    if (b.status !== 'COMPLETED')
      throw ApiException.invalidState('You can rate a session once it has finished.', {
        status: b.status,
      });
    try {
      await this.prisma.$transaction(async (tx) => {
        await tx.mentorshipFeedback.create({
          data: {
            bookingId: b.id,
            menteeId: userId,
            mentorId: b.mentorId,
            rating: dto.rating,
            comment: dto.comment?.trim() || null,
          },
        });
        await this.core.recomputeRating(b.mentorId, tx as never);
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002')
        throw ApiException.conflict('You have already rated this session.');
      throw e;
    }
    return this.one(b, userId);
  }

  async ics(userId: string, id: string): Promise<{ filename: string; content: string }> {
    const b = await this.mine(userId, id);
    if (b.status !== 'CONFIRMED' && b.status !== 'COMPLETED')
      throw ApiException.invalidState('Only a confirmed session can be added to a calendar.');
    const mentor = await this.prisma.mentorProfile.findUnique({
      where: { id: b.mentorId },
      select: { userId: true },
    });
    const people = mentor ? await this.views.people([mentor.userId]) : new Map();
    const name = people.get(mentor?.userId ?? '')?.displayName ?? 'your mentor';
    // The meeting link follows the same rule as the booking view: only inside the join window (P2-M8).
    const joinable =
      b.status === 'CONFIRMED' &&
      canJoin(b.startsAt, b.endsAt, new Date(), await this.core.rules());
    return {
      filename: `atarah-session-${b.id.slice(0, 8)}.ics`,
      content: buildIcs({
        uid: b.id,
        startsAt: b.startsAt,
        endsAt: b.endsAt,
        title: `${b.sessionName} with ${name}`,
        description: `Atarah mentorship session (${formatWhen(b.startsAt, b.menteeTimeZone)}). Join from the Atarah app, 15 minutes before it starts.`,
        location: joinable ? b.meetingLink : null,
      }),
    };
  }

  // ---- payments and "your mentors" -----------------------------------------------------------------

  async payments(userId: string, q: { page: number; limit: number }) {
    const where: Prisma.PaymentWhereInput = {
      payerId: userId,
      purpose: 'MENTORSHIP',
      status: { in: ['SUCCEEDED', 'PARTIALLY_REFUNDED', 'REFUNDED'] },
    };
    const [rows, total] = await Promise.all([
      this.prisma.payment.findMany({
        where,
        orderBy: { completedAt: 'desc' },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      }),
      this.prisma.payment.count({ where }),
    ]);
    const bookings = await this.prisma.mentorshipBooking.findMany({
      where: { id: { in: rows.flatMap((r) => (r.referenceId ? [r.referenceId] : [])) } },
    });
    const byId = new Map(bookings.map((b) => [b.id, b]));
    const mentorIds = [...new Set(bookings.map((b) => b.mentorUserId))];
    const people = await this.views.people(mentorIds);
    const items: BookingPaymentDto[] = rows.map((p) => {
      const b = p.referenceId ? byId.get(p.referenceId) : undefined;
      return {
        paymentId: p.id,
        bookingId: b?.id ?? null,
        amountMinor: Number(p.amountMinor),
        refundedMinor: Number(p.refundedMinor),
        currency: p.currency,
        status: p.status,
        receiptNumber: p.receiptNumber,
        paidAt: (p.completedAt ?? p.createdAt).toISOString(),
        sessionName: b?.sessionName ?? null,
        mentorName: b ? (people.get(b.mentorUserId)?.displayName ?? null) : null,
      };
    });
    return { items, meta: pageMeta(q, total) };
  }

  async yourMentors(userId: string): Promise<YourMentorDto[]> {
    const rows = await this.prisma.mentorshipBooking.groupBy({
      by: ['mentorId'],
      where: { menteeId: userId, status: { in: ['CONFIRMED', 'COMPLETED'] } },
      _count: { _all: true },
      _max: { startsAt: true },
      orderBy: { _max: { startsAt: 'desc' } },
      take: 50,
    });
    if (rows.length === 0) return [];
    const mentors = await this.prisma.mentorProfile.findMany({
      where: { id: { in: rows.map((r) => r.mentorId) } },
      select: { id: true, userId: true, headline: true },
    });
    const people = await this.views.people(mentors.map((m) => m.userId));
    const by = new Map(mentors.map((m) => [m.id, m]));
    return rows.flatMap((r) => {
      const m = by.get(r.mentorId);
      if (!m) return [];
      const p = people.get(m.userId);
      return [
        {
          mentor: {
            id: m.id,
            userId: m.userId,
            name: p?.displayName ?? 'Mentor',
            avatarUrl: p?.avatarUrl ?? null,
            headline: m.headline,
          },
          sessionsTogether: r._count._all,
          lastSessionAt: (r._max.startsAt ?? new Date()).toISOString(),
        },
      ];
    });
  }

  // ---- mentor side -------------------------------------------------------------------------------

  private async mentorOwn(mentorUserId: string, id: string): Promise<MentorshipBooking> {
    const row = await this.prisma.mentorshipBooking.findUnique({ where: { id } });
    if (!row || row.mentorUserId !== mentorUserId)
      throw ApiException.notFound('We could not find that booking.');
    return row;
  }

  async mentorView(rows: MentorshipBooking[], now = new Date()): Promise<MentorBookingDto[]> {
    const people = await this.views.people([...new Set(rows.map((r) => r.menteeId))]);
    return rows.map((r) => {
      const p = people.get(r.menteeId);
      return {
        id: r.id,
        status: r.status,
        menteeName: p?.displayName ?? 'Member',
        menteeAvatarUrl: p?.avatarUrl ?? null,
        sessionName: r.sessionName,
        durationMinutes: r.durationMinutes,
        startsAt: r.startsAt.toISOString(),
        endsAt: r.endsAt.toISOString(),
        objective: r.objective,
        meetingLink: r.meetingLink,
        accepted: !!r.acceptedAt,
        priceMinor: r.priceMinor,
        currency: r.currency,
        canCancel: r.status === 'CONFIRMED' && r.startsAt > now,
      };
    });
  }

  async mentorGet(mentorUserId: string, id: string): Promise<MentorBookingDto> {
    return (await this.mentorView([await this.mentorOwn(mentorUserId, id)]))[0]!;
  }

  async mentorAccept(mentorUserId: string, id: string): Promise<MentorBookingDto> {
    const b = await this.core.accept(id, mentorUserId);
    return (await this.mentorView([b]))[0]!;
  }

  async mentorDecline(
    mentorUserId: string,
    id: string,
    reason?: string,
  ): Promise<MentorBookingDto> {
    await this.mentorOwn(mentorUserId, id);
    const { booking } = await this.core.close(
      id,
      'MENTOR_DECLINE',
      { userId: mentorUserId },
      reason ?? null,
    );
    return (await this.mentorView([booking]))[0]!;
  }

  async mentorCancel(mentorUserId: string, id: string, reason?: string): Promise<MentorBookingDto> {
    await this.mentorOwn(mentorUserId, id);
    const { booking } = await this.core.close(
      id,
      'MENTOR_CANCEL',
      { userId: mentorUserId },
      reason ?? null,
    );
    return (await this.mentorView([booking]))[0]!;
  }

  async setMeetingLink(
    mentorUserId: string,
    id: string,
    link: string | null | undefined,
  ): Promise<MentorBookingDto> {
    const b = await this.mentorOwn(mentorUserId, id);
    if (b.status !== 'CONFIRMED' && b.status !== 'PENDING_PAYMENT')
      throw ApiException.invalidState('This booking is closed.', { status: b.status });
    const updated = await this.prisma.mentorshipBooking.update({
      where: { id },
      data: { meetingLink: link ?? null, version: { increment: 1 } },
    });
    return (await this.mentorView([updated]))[0]!;
  }

  /** The mentor's "Booking requests": confirmed sessions still to come, un-acknowledged first. */
  async mentorRequests(mentorUserId: string, page: { page: number; limit: number }) {
    const now = new Date();
    const where: Prisma.MentorshipBookingWhereInput = {
      mentorUserId,
      status: 'CONFIRMED',
      endsAt: { gt: now },
    };
    const total = await this.prisma.mentorshipBooking.count({ where });
    const rows = await this.prisma.mentorshipBooking.findMany({
      where,
      orderBy: [{ acceptedAt: { sort: 'asc', nulls: 'first' } }, { startsAt: 'asc' }],
      skip: (page.page - 1) * page.limit,
      take: page.limit,
    });
    return { items: await this.mentorView(rows, now), total };
  }

  async nextSession(userId: string) {
    const now = new Date();
    const b = await this.prisma.mentorshipBooking.findFirst({
      where: { menteeId: userId, status: 'CONFIRMED', endsAt: { gt: now } },
      orderBy: { startsAt: 'asc' },
    });
    if (!b) return null;
    const mentor = await this.prisma.mentorProfile.findUnique({
      where: { id: b.mentorId },
      select: { userId: true },
    });
    const people = await this.views.people(mentor ? [mentor.userId] : []);
    return {
      bookingId: b.id,
      mentorName: people.get(mentor?.userId ?? '')?.displayName ?? 'Your mentor',
      sessionName: b.sessionName,
      startsAt: b.startsAt.toISOString(),
    };
  }

  async busySlots(mentorId: string, from: Date, to: Date) {
    const now = new Date();
    const rows = await this.prisma.mentorshipBooking.findMany({
      where: {
        mentorId,
        startsAt: { lt: to },
        endsAt: { gt: from },
        OR: [
          { status: 'CONFIRMED' },
          { status: 'PENDING_PAYMENT', holdExpiresAt: { gt: now } },
          { status: 'PENDING_PAYMENT', holdExpiresAt: null },
        ],
      },
      select: { startsAt: true, endsAt: true },
    });
    return rows.map((r) => ({ start: r.startsAt, end: r.endsAt }));
  }
}
