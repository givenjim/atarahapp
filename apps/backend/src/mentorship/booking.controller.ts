import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Res,
  StreamableFile,
} from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiProduces, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { type Response } from 'express';
import { type AuthContext } from '../access/access.types';
import {
  ClientIp,
  CurrentAuth,
  RequestIdParam,
  RequiresEntitlement,
  RequiresPermission,
  RequiresRecentAuth,
} from '../access/decorators';
import { ApiEnvelope } from '../common/api-envelope';
import { ApiException } from '../common/api.exception';
import { PageQueryDto } from '../common/pagination';
import { Paged } from '../common/response-envelope.interceptor';
import { IdempotencyKeyHeader } from '../payments/idempotency-key';
import { AdminBookingsService } from './admin-bookings.service';
import { BookingService } from './booking.service';
import {
  AdminBookingDetailDto,
  AdminBookingDto,
  AdminBookingRefundRequestDto,
  AdminBookingsQueryDto,
  AdminCancelBookingDto,
  AdminFeedbackDto,
  AdminFeedbackQueryDto,
  AdminNoShowDto,
  BookingDto,
  BookingFeedbackDto,
  BookingPaymentDto,
  BookingsQueryDto,
  CancelBookingDto,
  CreateBookingDto,
  MentorBookingDto,
  ModerateFeedbackDto,
  PayoutReportDto,
  PayoutReportQueryDto,
  RescheduleBookingDto,
  SetMeetingLinkDto,
  YourMentorDto,
} from './booking.dto';

/**
 * Member side of mentorship bookings. Booking needs the MENTORSHIP_BOOKING entitlement (a Free member gets the
 * standard PREMIUM_REQUIRED 403); reading, cancelling, rescheduling and rating a session already paid for do not.
 */
@ApiTags('Mentorship bookings')
@ApiBearerAuth('access-token')
@RequiresPermission('mentor.browse')
@Controller('mentorship')
export class BookingsController {
  constructor(private readonly bookings: BookingService) {}

  /** Checks the slot, holds it for 10 minutes and returns the order summary. Pay with `POST /payments` (MENTORSHIP). */
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    description: 'A fresh UUID per booking attempt.',
  })
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @RequiresEntitlement('MENTORSHIP_BOOKING')
  @ApiEnvelope(BookingDto, { status: 201 })
  @Post('bookings')
  create(
    @CurrentAuth() auth: AuthContext,
    @Body() dto: CreateBookingDto,
    @IdempotencyKeyHeader() key?: string,
  ) {
    if (!key || key.length < 8 || key.length > 128) {
      throw ApiException.validation('Send an Idempotency-Key header (8 to 128 characters).', {
        header: 'Idempotency-Key',
      });
    }
    return this.bookings.create(auth.userId, key, dto);
  }

  @ApiEnvelope(BookingDto, { isArray: true })
  @Get('bookings')
  async list(@CurrentAuth() auth: AuthContext, @Query() q: BookingsQueryDto) {
    const { items, meta } = await this.bookings.list(auth.userId, q);
    return new Paged(items, meta);
  }

  @ApiEnvelope(BookingPaymentDto, { isArray: true })
  @Get('payments')
  async payments(@CurrentAuth() auth: AuthContext, @Query() q: PageQueryDto) {
    const { items, meta } = await this.bookings.payments(auth.userId, q);
    return new Paged(items, meta);
  }

  @ApiEnvelope(YourMentorDto, { isArray: true })
  @Get('my-mentors')
  yourMentors(@CurrentAuth() auth: AuthContext) {
    return this.bookings.yourMentors(auth.userId);
  }

  @ApiEnvelope(BookingDto)
  @Get('bookings/:id')
  get(@CurrentAuth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.bookings.get(auth.userId, id);
  }

  /** Cancels. Free up to 24 hours before the session, 50% refunded after that (values from platform settings). */
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @HttpCode(200)
  @ApiEnvelope(BookingDto)
  @Post('bookings/:id/cancel')
  cancel(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CancelBookingDto,
  ) {
    return this.bookings.cancel(auth.userId, id, dto.reason);
  }

  /** Moves a confirmed session to another free slot, up to 24 hours before it starts. */
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @HttpCode(200)
  @ApiEnvelope(BookingDto)
  @Post('bookings/:id/reschedule')
  reschedule(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RescheduleBookingDto,
  ) {
    return this.bookings.reschedule(auth.userId, id, dto.startsAt);
  }

  @ApiEnvelope(BookingDto, { status: 201 })
  @Post('bookings/:id/feedback')
  feedback(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: BookingFeedbackDto,
  ) {
    return this.bookings.feedback(auth.userId, id, dto);
  }

  /** The session as an `.ics` calendar file. */
  @ApiProduces('text/calendar')
  @ApiResponse({ status: 200, description: 'An iCalendar file.', schema: { type: 'string' } })
  @Get('bookings/:id/calendar')
  async calendar(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const { filename, content } = await this.bookings.ics(auth.userId, id);
    res.set({
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
    });
    return new StreamableFile(Buffer.from(content, 'utf8'));
  }
}

/** Mentor side: act on bookings of the caller's own profile. */
@ApiTags('Mentor tools')
@ApiBearerAuth('access-token')
@RequiresPermission('mentor.bookings.manage')
@Controller('me/mentor/bookings')
export class MentorBookingsController {
  constructor(private readonly bookings: BookingService) {}

  @ApiEnvelope(MentorBookingDto)
  @Get(':id')
  get(@CurrentAuth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.bookings.mentorGet(auth.userId, id);
  }

  /** Acknowledges a confirmed booking. */
  @HttpCode(200)
  @ApiEnvelope(MentorBookingDto)
  @Post(':id/accept')
  accept(@CurrentAuth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.bookings.mentorAccept(auth.userId, id);
  }

  /** Declines: cancels with a full automatic refund and tells the mentee. */
  @HttpCode(200)
  @ApiEnvelope(MentorBookingDto)
  @Post(':id/decline')
  decline(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CancelBookingDto,
  ) {
    return this.bookings.mentorDecline(auth.userId, id, dto.reason);
  }

  /** Cancels a confirmed session; the mentee is always refunded in full. */
  @HttpCode(200)
  @ApiEnvelope(MentorBookingDto)
  @Post(':id/cancel')
  cancel(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CancelBookingDto,
  ) {
    return this.bookings.mentorCancel(auth.userId, id, dto.reason);
  }

  @ApiEnvelope(MentorBookingDto)
  @Patch(':id')
  setLink(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetMeetingLinkDto,
  ) {
    return this.bookings.setMeetingLink(auth.userId, id, dto.meetingLink);
  }
}

/** Staff: bookings, cancellations, no-shows, refunds, payout report and review moderation. */
@ApiTags('Admin mentorship')
@ApiBearerAuth('access-token')
@RequiresPermission('admin.access', 'mentor.manage')
@Controller('admin/mentorship')
export class AdminBookingsController {
  constructor(private readonly admin: AdminBookingsService) {}

  private actor(auth: AuthContext, ip?: string, requestId?: string) {
    return { userId: auth.userId, ip, requestId };
  }

  @ApiEnvelope(AdminBookingDto, { isArray: true })
  @Get('bookings')
  async list(@Query() q: AdminBookingsQueryDto) {
    const { items, meta } = await this.admin.list(q);
    return new Paged(items, meta);
  }

  @ApiEnvelope(AdminBookingDetailDto)
  @Get('bookings/:id')
  detail(@Param('id', ParseUUIDPipe) id: string) {
    return this.admin.detail(id);
  }

  /** Cancels on behalf of Atarah support. The mentee is refunded in full. */
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @HttpCode(200)
  @ApiEnvelope(AdminBookingDetailDto)
  @Post('bookings/:id/cancel')
  cancel(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AdminCancelBookingDto,
    @ClientIp() ip?: string,
    @RequestIdParam() requestId?: string,
  ) {
    return this.admin.cancel(this.actor(auth, ip, requestId), id, dto.reason);
  }

  /** Resolves a no-show: a mentor no-show refunds in full, a mentee no-show refunds nothing. */
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @HttpCode(200)
  @ApiEnvelope(AdminBookingDetailDto)
  @Post('bookings/:id/no-show')
  noShow(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AdminNoShowDto,
    @ClientIp() ip?: string,
    @RequestIdParam() requestId?: string,
  ) {
    return this.admin.noShow(this.actor(auth, ip, requestId), id, dto.party, dto.reason);
  }

  /** An extra refund. Needs `payment.manage` and a fresh authenticator check, like the payments console. */
  @RequiresPermission('admin.access', 'mentor.manage', 'payment.manage')
  @RequiresRecentAuth()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @HttpCode(200)
  @ApiEnvelope(AdminBookingDetailDto)
  @Post('bookings/:id/refund')
  refund(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AdminBookingRefundRequestDto,
    @ClientIp() ip?: string,
    @RequestIdParam() requestId?: string,
  ) {
    return this.admin.refund(this.actor(auth, ip, requestId), id, dto);
  }

  /** What each mentor is owed for a period (manual payouts in Phase 2). Needs `payment.view`. */
  @RequiresPermission('admin.access', 'payment.view')
  @ApiEnvelope(PayoutReportDto)
  @Get('payouts/report')
  payoutReport(@Query() q: PayoutReportQueryDto) {
    return this.admin.payoutReport(q);
  }

  @RequiresPermission('admin.access', 'finance.export')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiProduces('text/csv')
  @ApiResponse({
    status: 200,
    description: 'The payout report as CSV.',
    schema: { type: 'string' },
  })
  @Get('payouts/report.csv')
  async payoutCsv(
    @CurrentAuth() auth: AuthContext,
    @Query() q: PayoutReportQueryDto,
    @Res({ passthrough: true }) res: Response,
    @ClientIp() ip?: string,
    @RequestIdParam() requestId?: string,
  ): Promise<StreamableFile> {
    const csv = await this.admin.payoutCsvAudited(this.actor(auth, ip, requestId), q);
    res.set({
      'Cache-Control': 'no-store',
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="mentor-payouts.csv"',
    });
    return new StreamableFile(Buffer.from(csv, 'utf8'));
  }

  @ApiEnvelope(AdminFeedbackDto, { isArray: true })
  @Get('feedback')
  async feedback(@Query() q: AdminFeedbackQueryDto) {
    const { items, meta } = await this.admin.listFeedback(q);
    return new Paged(items, meta);
  }

  @HttpCode(200)
  @ApiEnvelope(AdminFeedbackDto)
  @Post('feedback/:id/hide')
  hide(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ModerateFeedbackDto,
    @ClientIp() ip?: string,
    @RequestIdParam() requestId?: string,
  ) {
    return this.admin.moderateFeedback(this.actor(auth, ip, requestId), id, 'HIDDEN', dto.reason);
  }

  @HttpCode(200)
  @ApiEnvelope(AdminFeedbackDto)
  @Post('feedback/:id/restore')
  restore(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ModerateFeedbackDto,
    @ClientIp() ip?: string,
    @RequestIdParam() requestId?: string,
  ) {
    return this.admin.moderateFeedback(this.actor(auth, ip, requestId), id, 'VISIBLE', dto.reason);
  }
}
