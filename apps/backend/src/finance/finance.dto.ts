import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsISO8601, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { PageQueryDto } from '../common/pagination';
import { MAX_STATEMENT_BYTES } from './finance.rules';

export class FinanceRangeQueryDto {
  @ApiPropertyOptional({ description: 'Recorded on or after (default: 30 days ago).' })
  @IsOptional()
  @IsISO8601()
  from?: string;

  @ApiPropertyOptional({
    description: 'Recorded before (default: now). At most 366 days from `from`.',
  })
  @IsOptional()
  @IsISO8601()
  to?: string;
}

export class FinancePurposeTotalsDto {
  @ApiProperty({ enum: ['MEMBERSHIP', 'MENTORSHIP', 'VERIFICATION', 'OTHER'] }) purpose!: string;
  @ApiProperty() payments!: number;
  @ApiProperty({ description: 'Gross collected, minor units.' }) grossMinor!: number;
  @ApiProperty({ description: 'Refunded, minor units (positive).' }) refundedMinor!: number;
  @ApiProperty() platformFeeMinor!: number;
  @ApiProperty({ description: 'Net to payees (mentors) or the platform, after refunds.' })
  netMinor!: number;
}

export class LedgerIntegrityDto {
  @ApiProperty({ description: 'Sum of settled payments, all time, minor units.' })
  paymentsMinor!: number;
  @ApiProperty({ description: 'Sum of completed refunds, all time.' }) refundsMinor!: number;
  @ApiProperty({ description: 'Sum of ledger gross (payments minus refunds).' })
  ledgerGrossMinor!: number;
  @ApiProperty({ description: 'Ledger rows where platform fee plus net differs from gross.' })
  feeNetMismatches!: number;
  @ApiProperty({
    description: 'Payments minus refunds equals ledger gross and every row splits cleanly.',
  })
  reconciled!: boolean;
}

export class FinanceSummaryDto {
  @ApiProperty() from!: string;
  @ApiProperty() to!: string;
  @ApiProperty({ type: [FinancePurposeTotalsDto] }) byPurpose!: FinancePurposeTotalsDto[];
  @ApiProperty({
    description: 'Payments in the range by status.',
    type: 'object',
    additionalProperties: { type: 'number' },
  })
  paymentsByStatus!: Record<string, number>;
  @ApiProperty({ description: 'Failed, cancelled and stuck payments waiting to be looked at.' })
  failedQueue!: number;
  @ApiProperty({ description: 'Manual refunds waiting for finance to pay out.' })
  pendingRefunds!: number;
  @ApiProperty({ type: LedgerIntegrityDto }) integrity!: LedgerIntegrityDto;
}

export class FinanceDayDto {
  @ApiProperty({ description: 'Nairobi calendar day, YYYY-MM-DD.' }) day!: string;
  @ApiProperty() payments!: number;
  @ApiProperty() grossMinor!: number;
  @ApiProperty() refundedMinor!: number;
}

export class MembershipRevenueDto {
  @ApiProperty() from!: string;
  @ApiProperty() to!: string;
  @ApiProperty() grossMinor!: number;
  @ApiProperty() refundedMinor!: number;
  @ApiProperty() payments!: number;
  @ApiProperty({ type: [FinanceDayDto] }) days!: FinanceDayDto[];
}

export class MentorshipEarningsDto {
  @ApiProperty() from!: string;
  @ApiProperty() to!: string;
  @ApiProperty() sessions!: number;
  @ApiProperty() grossMinor!: number;
  @ApiProperty() refundedMinor!: number;
  @ApiProperty() platformFeeMinor!: number;
  @ApiProperty({ description: 'Owed to mentors after refunds, before pending manual refunds.' })
  mentorNetMinor!: number;
  @ApiProperty({ type: [FinanceDayDto] }) days!: FinanceDayDto[];
}

export const FAILED_KINDS = ['FAILED', 'CANCELLED', 'STUCK'] as const;
export type FailedKind = (typeof FAILED_KINDS)[number];

export class FailedPaymentsQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ enum: FAILED_KINDS })
  @IsOptional()
  @IsIn(FAILED_KINDS)
  kind?: FailedKind;

  @ApiPropertyOptional({ enum: ['MEMBERSHIP', 'MENTORSHIP', 'VERIFICATION', 'OTHER'] })
  @IsOptional()
  @IsIn(['MEMBERSHIP', 'MENTORSHIP', 'VERIFICATION', 'OTHER'])
  purpose?: string;
}

export class FailedPaymentDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ enum: FAILED_KINDS }) kind!: FailedKind;
  @ApiProperty() status!: string;
  @ApiProperty() purpose!: string;
  @ApiProperty() amountMinor!: number;
  @ApiProperty() currency!: string;
  @ApiPropertyOptional({ nullable: true, type: String }) failureCode!: string | null;
  @ApiPropertyOptional({ nullable: true, type: String }) failureReason!: string | null;
  @ApiProperty({ format: 'uuid' }) payerId!: string;
  @ApiProperty() payerName!: string;
  @ApiProperty() queryAttempts!: number;
  @ApiProperty({ type: String, format: 'date-time' }) createdAt!: string;
  @ApiPropertyOptional({ nullable: true, type: String, format: 'date-time' }) expiresAt!:
    string | null;
}

export class ReconcileRequestDto {
  @ApiProperty({
    description:
      'The provider statement as CSV text (header row with reference, amount and date columns; status optional). At most 1 MB and 5000 rows.',
  })
  @IsString()
  @MaxLength(MAX_STATEMENT_BYTES)
  csv!: string;

  @ApiPropertyOptional({
    minimum: 0,
    maximum: 5,
    default: 1,
    description: 'Days the dates may differ by.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(5)
  toleranceDays?: number;
}

export class ReconcileLineDto {
  @ApiProperty() line!: number;
  @ApiProperty() reference!: string;
  @ApiProperty() statementAmountMinor!: number;
  @ApiProperty() statementDay!: string;
  @ApiProperty({ enum: ['MATCHED', 'MISMATCHED', 'UNMATCHED'] }) outcome!: string;
  @ApiPropertyOptional({ nullable: true, type: String, format: 'uuid' }) paymentId!: string | null;
  @ApiPropertyOptional({ nullable: true, type: Number }) paymentAmountMinor!: number | null;
  @ApiPropertyOptional({ nullable: true, type: String }) paymentStatus!: string | null;
  @ApiProperty({ type: [String] }) issues!: string[];
}

export class ReconcileMissingDto {
  @ApiProperty({ format: 'uuid' }) paymentId!: string;
  @ApiPropertyOptional({ nullable: true, type: String }) receiptNumber!: string | null;
  @ApiProperty() amountMinor!: number;
  @ApiPropertyOptional({ nullable: true, type: String }) day!: string | null;
}

export class ReconcileSummaryDto {
  @ApiProperty() statementRows!: number;
  @ApiProperty() matched!: number;
  @ApiProperty() mismatched!: number;
  @ApiProperty() unmatched!: number;
  @ApiProperty() duplicates!: number;
  @ApiProperty() missingFromStatement!: number;
  @ApiProperty() statementTotalMinor!: number;
  @ApiProperty() matchedTotalMinor!: number;
}

export class ReconcileRejectedDto {
  @ApiProperty() line!: number;
  @ApiProperty() reason!: string;
}

export class ReconcileReportDto {
  @ApiProperty({ type: ReconcileSummaryDto }) summary!: ReconcileSummaryDto;
  @ApiProperty({ type: [ReconcileLineDto] }) lines!: ReconcileLineDto[];
  @ApiProperty({
    description: 'Settled payments in the statement period that the statement does not list.',
    type: [ReconcileMissingDto],
  })
  missing!: ReconcileMissingDto[];
  @ApiProperty({
    type: [ReconcileRejectedDto],
    description: 'Statement lines that could not be read.',
  })
  rejected!: ReconcileRejectedDto[];
  @ApiProperty({ description: 'Always false: reconciliation reports and never changes a payment.' })
  changedAnything!: boolean;
}
