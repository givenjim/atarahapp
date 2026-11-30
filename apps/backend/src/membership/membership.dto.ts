import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { PlanRowDto } from '../account/account.dto';
import { PageQueryDto } from '../common/pagination';

export const SCHOLARSHIP_CATEGORIES = ['STUDENT', 'PROGRAMME_PARTICIPANT', 'OTHER'] as const;
export const SCHOLARSHIP_STATUSES = ['SUBMITTED', 'APPROVED', 'REJECTED', 'WITHDRAWN'] as const;
export const MEMBERSHIP_STATUSES = ['ACTIVE', 'PAST_DUE', 'CANCELLED', 'EXPIRED'] as const;
export const MEMBERSHIP_SOURCES = ['PAID', 'SCHOLARSHIP', 'ADMIN_GRANT', 'PARTNER'] as const;

// ---- member ----

export class ScholarshipApplicationDto {
  @ApiProperty() id!: string;
  @ApiProperty({ enum: SCHOLARSHIP_CATEGORIES }) category!: string;
  @ApiProperty() institution!: string;
  @ApiProperty() statement!: string;
  @ApiProperty() hasEvidence!: boolean;
  @ApiProperty({ enum: SCHOLARSHIP_STATUSES }) status!: string;
  @ApiPropertyOptional({ type: String, nullable: true }) decisionNote!: string | null;
  @ApiPropertyOptional({ type: Number, nullable: true }) grantedMonths!: number | null;
  @ApiProperty({ type: String, format: 'date-time' }) createdAt!: Date;
  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true })
  decidedAt!: Date | null;
}

export class ScholarshipStateDto {
  @ApiProperty({
    enum: ['NONE', ...SCHOLARSHIP_STATUSES],
    description: 'The status of the latest application, or NONE.',
  })
  status!: string;
  @ApiProperty({ description: 'False while an application is open or the member already has Pro.' })
  canApply!: boolean;
  @ApiPropertyOptional({ type: String, nullable: true }) applicationId!: string | null;
  @ApiPropertyOptional({ type: String, nullable: true }) decisionNote!: string | null;
  @ApiProperty({
    description:
      'Neutral description of who may apply. The product owner supplies the final criteria (Master Prompt section 12).',
  })
  criteria!: string;
}

export class NextPaymentDto {
  @ApiProperty({ example: 'KES 1,200' }) amountLabel!: string;
  @ApiProperty({ type: String, format: 'date-time' }) dueAt!: Date;
}

export class LastPaymentDto {
  @ApiProperty({ example: 'KES 1,200' }) amountLabel!: string;
  @ApiProperty({ type: String, format: 'date-time' }) paidAt!: Date;
}

export class MembershipViewDto {
  @ApiProperty({ enum: ['FREE', 'PRO'] }) plan!: 'FREE' | 'PRO';
  @ApiPropertyOptional({ enum: MEMBERSHIP_STATUSES, nullable: true, type: String })
  status!: string | null;
  @ApiPropertyOptional({ enum: MEMBERSHIP_SOURCES, nullable: true, type: String })
  source!: string | null;
  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true })
  currentPeriodEnd!: Date | null;
  @ApiProperty({
    description: 'Pro monthly price from the platform setting, e.g. "KES 1,200/month".',
  })
  proPriceLabel!: string;
  @ApiProperty({ description: 'Pro monthly price in minor units (cents).' }) priceMinor!: number;
  @ApiProperty() currency!: string;
  @ApiProperty({ type: [PlanRowDto], description: 'The Free versus Pro table.' })
  comparison!: PlanRowDto[];
  @ApiProperty({ description: 'The scholarship note shown under the table.' })
  scholarshipNote!: string;
  @ApiProperty() canUpgrade!: boolean;
  @ApiProperty({ description: 'Paid Pro that is due (inside the reminder window) or past due.' })
  canRenew!: boolean;
  @ApiProperty() canCancel!: boolean;
  @ApiProperty({ description: 'A cancelled membership that is still inside its paid period.' })
  canResume!: boolean;
  @ApiProperty({ description: 'Paid, active and not cancelled: it will need a renewal payment.' })
  willRenew!: boolean;
  @ApiProperty({ description: 'Payment is late; Pro stays on until graceEndsAt.' })
  inGrace!: boolean;
  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true })
  graceEndsAt!: Date | null;
  @ApiPropertyOptional({ type: NextPaymentDto, nullable: true })
  nextPayment!: NextPaymentDto | null;
  @ApiPropertyOptional({ type: LastPaymentDto, nullable: true })
  lastPayment!: LastPaymentDto | null;
  @ApiProperty({ type: ScholarshipStateDto }) scholarship!: ScholarshipStateDto;
}

export class ApplyScholarshipDto {
  @ApiProperty({ enum: SCHOLARSHIP_CATEGORIES })
  @IsEnum(SCHOLARSHIP_CATEGORIES)
  category!: (typeof SCHOLARSHIP_CATEGORIES)[number];

  @ApiProperty({ description: 'Institution or programme.', minLength: 2, maxLength: 120 })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  institution!: string;

  @ApiProperty({ description: 'A short statement.', minLength: 20, maxLength: 1000 })
  @IsString()
  @MinLength(20)
  @MaxLength(1000)
  statement!: string;

  @ApiPropertyOptional({ description: 'An evidence upload from POST /me/scholarship/evidence.' })
  @IsOptional()
  @IsUUID()
  evidenceMediaId?: string;
}

export class ScholarshipEvidenceUploadDto {
  @ApiProperty({ enum: ['IMAGE', 'DOCUMENT'] })
  @IsIn(['IMAGE', 'DOCUMENT'])
  kind!: 'IMAGE' | 'DOCUMENT';

  @ApiProperty({ example: 'application/pdf' })
  @IsString()
  @MaxLength(100)
  mimeType!: string;

  @ApiProperty({ description: 'Exact size in bytes.' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  sizeBytes!: number;
}

export class ScholarshipEvidenceUploadResultDto {
  @ApiProperty() id!: string;
  @ApiProperty() uploadUrl!: string;
  @ApiProperty({ example: 'PUT' }) method!: string;
  @ApiProperty({ type: 'object', additionalProperties: { type: 'string' } })
  headers!: Record<string, string>;
  @ApiProperty({ type: String, format: 'date-time' }) expiresAt!: Date;
}

// ---- admin ----

export class AdminMembershipsQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ description: 'Name, email or phone.' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  q?: string;

  @ApiPropertyOptional({ enum: MEMBERSHIP_STATUSES })
  @IsOptional()
  @IsEnum(MEMBERSHIP_STATUSES)
  status?: (typeof MEMBERSHIP_STATUSES)[number];

  @ApiPropertyOptional({ enum: MEMBERSHIP_SOURCES })
  @IsOptional()
  @IsEnum(MEMBERSHIP_SOURCES)
  source?: (typeof MEMBERSHIP_SOURCES)[number];
}

export class AdminMembershipDto {
  @ApiProperty() id!: string;
  @ApiProperty() userId!: string;
  @ApiProperty() memberName!: string;
  @ApiPropertyOptional({ type: String, nullable: true }) memberEmail!: string | null;
  @ApiProperty({ enum: MEMBERSHIP_STATUSES }) status!: string;
  @ApiProperty({ enum: MEMBERSHIP_SOURCES }) source!: string;
  @ApiProperty() entitled!: boolean;
  @ApiProperty({ type: String, format: 'date-time' }) startsAt!: Date;
  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true })
  currentPeriodEnd!: Date | null;
  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true })
  cancelledAt!: Date | null;
}

export class MembershipHistoryItemDto {
  @ApiProperty() id!: string;
  @ApiProperty() type!: string;
  @ApiPropertyOptional({ type: String, nullable: true }) fromStatus!: string | null;
  @ApiPropertyOptional({ type: String, nullable: true }) toStatus!: string | null;
  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true })
  periodEnd!: Date | null;
  @ApiPropertyOptional({ type: String, nullable: true }) actorId!: string | null;
  @ApiPropertyOptional({ type: String, nullable: true }) paymentId!: string | null;
  @ApiPropertyOptional({ type: String, nullable: true }) reason!: string | null;
  @ApiProperty({ type: String, format: 'date-time' }) createdAt!: Date;
}

export class AdminMembershipDetailDto extends AdminMembershipDto {
  @ApiProperty({ type: [MembershipHistoryItemDto] }) history!: MembershipHistoryItemDto[];
}

export class GrantMembershipDto {
  @ApiProperty() @IsUUID() userId!: string;

  @ApiProperty({ minimum: 1, maximum: 24 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(24)
  months!: number;

  @ApiPropertyOptional({ enum: ['ADMIN_GRANT', 'PARTNER'], default: 'ADMIN_GRANT' })
  @IsOptional()
  @IsIn(['ADMIN_GRANT', 'PARTNER'])
  source?: 'ADMIN_GRANT' | 'PARTNER';

  @ApiProperty({ minLength: 3, maxLength: 500 })
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  reason!: string;
}

export class ReasonDto {
  @ApiProperty({ minLength: 3, maxLength: 500 })
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  reason!: string;
}

export class ExtendMembershipDto extends ReasonDto {
  @ApiProperty({ minimum: 1, maximum: 366, description: 'Days to add to the paid period.' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(366)
  days!: number;
}

export class AdminScholarshipsQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ enum: SCHOLARSHIP_STATUSES, default: 'SUBMITTED' })
  @IsOptional()
  @IsEnum(SCHOLARSHIP_STATUSES)
  status?: (typeof SCHOLARSHIP_STATUSES)[number];
}

export class AdminScholarshipDto extends ScholarshipApplicationDto {
  @ApiProperty() applicantId!: string;
  @ApiProperty() applicantName!: string;
  @ApiPropertyOptional({ type: String, nullable: true }) applicantEmail!: string | null;
  @ApiPropertyOptional({ type: String, nullable: true }) reviewerId!: string | null;
  @ApiProperty({ description: 'The applicant already has live Pro; approval would be refused.' })
  alreadyEntitled!: boolean;
}

export class DecideScholarshipDto {
  @ApiPropertyOptional({
    minimum: 1,
    maximum: 24,
    description: 'Approval only. Defaults to the platform setting (6 months).',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(24)
  months?: number;

  @ApiProperty({
    description: 'Shown to the member. Required.',
    minLength: 3,
    maxLength: 500,
  })
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  note!: string;
}

export class ScholarshipEvidenceUrlDto {
  @ApiProperty() url!: string;
  @ApiProperty({ type: String, format: 'date-time' }) expiresAt!: Date;
  @ApiProperty() mimeType!: string;
}

export class MembershipPlanSettingDto {
  @ApiProperty({ example: 'membership.pro.price_minor' }) priceSettingKey!: string;
  @ApiProperty() priceMinor!: number;
  @ApiProperty() currency!: string;
  @ApiProperty() priceLabel!: string;
  @ApiProperty() graceDays!: number;
  @ApiProperty() reminderDays!: number;
  @ApiProperty() scholarshipMonths!: number;
}

export class SetPlanPriceDto {
  @ApiProperty({
    description: 'Minor units (cents). M-Pesa takes whole shillings, so a multiple of 100.',
    minimum: 10_000,
    maximum: 10_000_000,
  })
  @Type(() => Number)
  @IsInt()
  @Min(10_000)
  @Max(10_000_000)
  priceMinor!: number;

  @ApiProperty({ minLength: 3, maxLength: 500 })
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  reason!: string;
}

export class MembershipReportDto {
  @ApiProperty() activePro!: number;
  @ApiProperty() pastDue!: number;
  @ApiProperty() cancelledStillActive!: number;
  @ApiProperty({ type: 'object', additionalProperties: { type: 'integer' } })
  activeBySource!: Record<string, number>;
  @ApiProperty({ description: 'Memberships started in the last 30 days.' })
  startedLast30Days!: number;
  @ApiProperty({ description: 'Paid renewals in the last 30 days.' }) renewedLast30Days!: number;
  @ApiProperty({ description: 'Memberships that expired or were revoked in the last 30 days.' })
  churnedLast30Days!: number;
  @ApiProperty({ description: 'Churned in 30 days divided by (active now + churned), 0 to 1.' })
  churnRate!: number;
  @ApiProperty({ description: 'Paid memberships active now times the price, in minor units.' })
  monthlyRecurringMinor!: number;
  @ApiProperty() currency!: string;
  @ApiProperty() scholarshipsSubmitted!: number;
  @ApiProperty() scholarshipsApproved!: number;
  @ApiProperty() scholarshipsRejected!: number;
  @ApiProperty({ description: 'Pro memberships from a scholarship that are active now.' })
  scholarshipMembersActive!: number;
}
