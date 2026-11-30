import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BookingStatus, NoShowParty } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { PageQueryDto } from '../common/pagination';

// ---- member requests -------------------------------------------------------------------------------------------

export class CreateBookingDto {
  @ApiProperty({ format: 'uuid', description: 'The mentor profile id (`MentorCard.id`).' })
  @IsUUID()
  mentorId!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  sessionTypeId!: string;

  @ApiProperty({
    format: 'date-time',
    description: 'A slot start returned by `GET /mentors/{id}/slots`.',
  })
  @IsISO8601()
  startsAt!: string;

  @ApiPropertyOptional({ maxLength: 1000, description: 'What the member wants from the session.' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  objective?: string;

  @ApiPropertyOptional({
    example: 'Africa/Nairobi',
    description: 'The member time zone, for labels.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  timeZone?: string;
}

export class RescheduleBookingDto {
  @ApiProperty({ format: 'date-time' })
  @IsISO8601()
  startsAt!: string;
}

export class CancelBookingDto {
  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}

export class BookingFeedbackDto {
  @ApiProperty({ minimum: 1, maximum: 5 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  rating!: number;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  comment?: string;
}

export class BookingsQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ enum: ['upcoming', 'past'], default: 'upcoming' })
  @IsOptional()
  @IsIn(['upcoming', 'past'])
  tab?: 'upcoming' | 'past';
}

export class SetMeetingLinkDto {
  @ApiPropertyOptional({
    nullable: true,
    description:
      'https link for this session. Null clears it (the profile default is not used again).',
  })
  @IsOptional()
  @IsUrl({ protocols: ['https'], require_protocol: true })
  @MaxLength(500)
  meetingLink?: string | null;
}

// ---- views -----------------------------------------------------------------------------------------------------

export class BookingMentorDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) userId!: string;
  @ApiProperty() name!: string;
  @ApiPropertyOptional({ type: String, nullable: true }) avatarUrl!: string | null;
  @ApiProperty() headline!: string;
}

export class CancellationPolicyDto {
  @ApiProperty() freeHours!: number;
  @ApiProperty() lateRefundPercent!: number;
}

export class CancelPreviewDto {
  @ApiProperty() percent!: number;
  @ApiProperty({ description: 'Minor units.' }) amountMinor!: number;
}

export class BookingFeedbackViewDto {
  @ApiProperty() rating!: number;
  @ApiPropertyOptional({ type: String, nullable: true }) comment!: string | null;
}

export class BookingDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ enum: BookingStatus, enumName: 'BookingStatus' }) status!: BookingStatus;
  @ApiProperty({ type: () => BookingMentorDto }) mentor!: BookingMentorDto;
  @ApiProperty({ format: 'uuid' }) sessionTypeId!: string;
  @ApiProperty() sessionName!: string;
  @ApiProperty() durationMinutes!: number;
  @ApiProperty({ example: 'VIDEO_CALL' }) format!: string;
  @ApiProperty({ format: 'date-time' }) startsAt!: string;
  @ApiProperty({ format: 'date-time' }) endsAt!: string;
  @ApiPropertyOptional({ type: String, nullable: true }) objective!: string | null;
  @ApiPropertyOptional({
    type: String,
    format: 'date-time',
    nullable: true,
    description: 'While PENDING_PAYMENT: when the slot hold ends.',
  })
  holdExpiresAt!: string | null;
  @ApiProperty({ description: 'Minor units.' }) priceMinor!: number;
  @ApiProperty({ description: 'Service fee, minor units.' }) feeMinor!: number;
  @ApiProperty({ example: 'KES 0 · Pro member' }) feeLabel!: string;
  @ApiProperty({ description: 'Minor units.' }) totalMinor!: number;
  @ApiProperty() currency!: string;
  @ApiProperty({ type: () => CancellationPolicyDto }) policy!: CancellationPolicyDto;
  @ApiProperty() menteeTimeZone!: string;
  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description:
      'Only while the session can be joined (15 minutes before the start until it ends).',
  })
  meetingLink!: string | null;
  @ApiProperty({ description: 'The mentor has set a meeting link.' }) hasMeetingLink!: boolean;
  @ApiProperty() canJoin!: boolean;
  @ApiProperty() canReschedule!: boolean;
  @ApiProperty() canCancel!: boolean;
  @ApiProperty({
    type: () => CancelPreviewDto,
    description: 'What cancelling right now would refund.',
  })
  cancelPreview!: CancelPreviewDto;
  @ApiProperty() accepted!: boolean;
  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true }) paymentId!: string | null;
  @ApiPropertyOptional({ type: String, nullable: true }) receiptNumber!: string | null;
  @ApiPropertyOptional({ type: Number, nullable: true }) refundPercent!: number | null;
  @ApiPropertyOptional({ type: Number, nullable: true }) refundMinor!: number | null;
  @ApiPropertyOptional({ type: String, nullable: true }) cancelReason!: string | null;
  @ApiProperty({ type: () => BookingFeedbackViewDto, nullable: true })
  feedback!: BookingFeedbackViewDto | null;
  @ApiProperty({ description: 'The session is over and the member has not rated it yet.' })
  canRate!: boolean;
  @ApiProperty() rescheduleCount!: number;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
}

export class BookingPaymentDto {
  @ApiProperty({ format: 'uuid' }) paymentId!: string;
  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true }) bookingId!: string | null;
  @ApiProperty() amountMinor!: number;
  @ApiProperty() refundedMinor!: number;
  @ApiProperty() currency!: string;
  @ApiProperty({ example: 'SUCCEEDED' }) status!: string;
  @ApiPropertyOptional({ type: String, nullable: true }) receiptNumber!: string | null;
  @ApiProperty({ format: 'date-time' }) paidAt!: string;
  @ApiPropertyOptional({ type: String, nullable: true }) sessionName!: string | null;
  @ApiPropertyOptional({ type: String, nullable: true }) mentorName!: string | null;
}

export class YourMentorDto {
  @ApiProperty({ type: () => BookingMentorDto }) mentor!: BookingMentorDto;
  @ApiProperty() sessionsTogether!: number;
  @ApiProperty({ format: 'date-time' }) lastSessionAt!: string;
}

export class SlotCheckDto {
  @ApiProperty() ok!: boolean;
}

// ---- mentor side -----------------------------------------------------------------------------------------------

export class MentorBookingDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ enum: BookingStatus, enumName: 'BookingStatus' }) status!: BookingStatus;
  @ApiProperty() menteeName!: string;
  @ApiPropertyOptional({ type: String, nullable: true }) menteeAvatarUrl!: string | null;
  @ApiProperty() sessionName!: string;
  @ApiProperty() durationMinutes!: number;
  @ApiProperty({ format: 'date-time' }) startsAt!: string;
  @ApiProperty({ format: 'date-time' }) endsAt!: string;
  @ApiPropertyOptional({ type: String, nullable: true }) objective!: string | null;
  @ApiPropertyOptional({ type: String, nullable: true }) meetingLink!: string | null;
  @ApiProperty({ description: 'The mentor has accepted (acknowledged) the booking.' })
  accepted!: boolean;
  @ApiProperty() priceMinor!: number;
  @ApiProperty() currency!: string;
  @ApiProperty() canCancel!: boolean;
}

// ---- admin -----------------------------------------------------------------------------------------------------

export class AdminBookingsQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ enum: BookingStatus, enumName: 'BookingStatus' })
  @IsOptional()
  @IsEnum(BookingStatus)
  status?: BookingStatus;

  @ApiPropertyOptional({ description: 'Only cancelled, declined and no-show bookings.' })
  @IsOptional()
  @Type(() => Boolean)
  cancellations?: boolean;

  @ApiPropertyOptional({ format: 'uuid', description: 'Mentor profile id.' })
  @IsOptional()
  @IsUUID()
  mentorId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  menteeId?: string;

  @ApiPropertyOptional({ description: 'Session starts on or after.' })
  @IsOptional()
  @IsISO8601()
  from?: string;

  @ApiPropertyOptional({ description: 'Session starts before.' })
  @IsOptional()
  @IsISO8601()
  to?: string;
}

export class AdminPersonDto {
  @ApiProperty({ format: 'uuid' }) userId!: string;
  @ApiProperty() name!: string;
  @ApiPropertyOptional({ type: String, nullable: true }) email!: string | null;
}

export class AdminBookingDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ enum: BookingStatus, enumName: 'BookingStatus' }) status!: BookingStatus;
  @ApiProperty({ type: () => AdminPersonDto }) mentee!: AdminPersonDto;
  @ApiProperty({ type: () => AdminPersonDto }) mentor!: AdminPersonDto;
  @ApiProperty() sessionName!: string;
  @ApiProperty({ format: 'date-time' }) startsAt!: string;
  @ApiProperty({ format: 'date-time' }) endsAt!: string;
  @ApiProperty() totalMinor!: number;
  @ApiProperty() currency!: string;
  @ApiPropertyOptional({ type: Number, nullable: true }) refundMinor!: number | null;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
}

export class AdminBookingRefundDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() amountMinor!: number;
  @ApiProperty({ example: 'SUCCEEDED' }) status!: string;
  @ApiProperty() reason!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
}

export class AdminBookingLedgerDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ example: 'PAYMENT' }) type!: string;
  @ApiProperty() grossMinor!: number;
  @ApiProperty() platformFeeMinor!: number;
  @ApiProperty() netMinor!: number;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
}

export class AdminBookingPaymentDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ example: 'SUCCEEDED' }) status!: string;
  @ApiProperty() amountMinor!: number;
  @ApiProperty() refundedMinor!: number;
  @ApiProperty() platformFeeMinor!: number;
  @ApiPropertyOptional({ type: String, nullable: true }) receiptNumber!: string | null;
}

export class AdminFeedbackDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) bookingId!: string;
  @ApiProperty() menteeName!: string;
  @ApiProperty() mentorName!: string;
  @ApiProperty() rating!: number;
  @ApiPropertyOptional({ type: String, nullable: true }) comment!: string | null;
  @ApiProperty({ enum: ['VISIBLE', 'HIDDEN'], enumName: 'FeedbackVisibility' }) visibility!:
    'VISIBLE' | 'HIDDEN';
  @ApiPropertyOptional({ type: String, nullable: true }) moderationNote!: string | null;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
}

export class AdminBookingDetailDto extends AdminBookingDto {
  @ApiPropertyOptional({ type: String, nullable: true }) objective!: string | null;
  @ApiPropertyOptional({ type: String, nullable: true }) meetingLink!: string | null;
  @ApiPropertyOptional({ type: String, nullable: true }) cancelReason!: string | null;
  @ApiPropertyOptional({ enum: NoShowParty, enumName: 'NoShowParty', nullable: true })
  noShowParty!: NoShowParty | null;
  @ApiProperty() accepted!: boolean;
  @ApiProperty() rescheduleCount!: number;
  @ApiPropertyOptional({ type: () => AdminBookingPaymentDto, nullable: true })
  payment!: AdminBookingPaymentDto | null;
  @ApiProperty({ type: () => [AdminBookingRefundDto] }) refunds!: AdminBookingRefundDto[];
  @ApiProperty({ type: () => [AdminBookingLedgerDto] }) ledger!: AdminBookingLedgerDto[];
  @ApiPropertyOptional({ type: () => AdminFeedbackDto, nullable: true })
  feedback!: AdminFeedbackDto | null;
}

export class AdminCancelBookingDto {
  @ApiProperty({ minLength: 3, maxLength: 500 })
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  reason!: string;
}

export class AdminBookingRefundRequestDto {
  @ApiPropertyOptional({ description: 'Minor units. Omit to refund everything still refundable.' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  amountMinor?: number;

  @ApiProperty({ minLength: 3, maxLength: 500 })
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  reason!: string;
}

export class AdminNoShowDto {
  @ApiProperty({ enum: NoShowParty, enumName: 'NoShowParty' })
  @IsEnum(NoShowParty)
  party!: NoShowParty;

  @ApiProperty({ minLength: 3, maxLength: 500 })
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  reason!: string;
}

export class PayoutReportQueryDto {
  @ApiPropertyOptional({ description: 'Earnings recorded on or after (default: 30 days ago).' })
  @IsOptional()
  @IsISO8601()
  from?: string;

  @ApiPropertyOptional({ description: 'Earnings recorded before (default: now).' })
  @IsOptional()
  @IsISO8601()
  to?: string;
}

export class PayoutRowDto {
  @ApiProperty({ format: 'uuid' }) mentorUserId!: string;
  @ApiProperty() mentorName!: string;
  @ApiPropertyOptional({ type: String, nullable: true }) mentorEmail!: string | null;
  @ApiProperty() currency!: string;
  @ApiProperty() sessions!: number;
  @ApiProperty({ description: 'Gross received, minor units.' }) grossMinor!: number;
  @ApiProperty({ description: 'Refunded, minor units.' }) refundedMinor!: number;
  @ApiProperty({ description: 'Platform fee kept (net of refunds), minor units.' })
  platformFeeMinor!: number;
  @ApiProperty({ description: 'Refunds awaiting payout by finance, held back from the net.' })
  pendingRefundMinor!: number;
  @ApiProperty({
    description: 'Owed to the mentor (ledger net less pending refunds), minor units.',
  })
  netMinor!: number;
}

export class PayoutReportDto {
  @ApiProperty({ format: 'date-time' }) from!: string;
  @ApiProperty({ format: 'date-time' }) to!: string;
  @ApiProperty({ type: () => [PayoutRowDto] }) rows!: PayoutRowDto[];
}

export class AdminFeedbackQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ enum: ['VISIBLE', 'HIDDEN'], enumName: 'FeedbackVisibility' })
  @IsOptional()
  @IsIn(['VISIBLE', 'HIDDEN'])
  visibility?: 'VISIBLE' | 'HIDDEN';
}

export class ModerateFeedbackDto {
  @ApiProperty({ minLength: 3, maxLength: 500 })
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  reason!: string;
}
