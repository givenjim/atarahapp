import { Body, Controller, Get, HttpCode, Post, Query, Res, StreamableFile } from '@nestjs/common';
import { ApiBearerAuth, ApiProduces, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { type Response } from 'express';
import { type AuthContext } from '../access/access.types';
import {
  ClientIp,
  CurrentAuth,
  RequestIdParam,
  RequiresPermission,
  RequiresRecentAuth,
} from '../access/decorators';
import { ApiEnvelope } from '../common/api-envelope';
import { Paged } from '../common/response-envelope.interceptor';
import { PayoutReportDto, PayoutReportQueryDto } from '../mentorship/booking.dto';
import {
  FailedPaymentDto,
  FailedPaymentsQueryDto,
  FinanceRangeQueryDto,
  FinanceSummaryDto,
  MembershipRevenueDto,
  MentorshipEarningsDto,
  ReconcileReportDto,
  ReconcileRequestDto,
} from './finance.dto';
import { FinanceService } from './finance.service';

/**
 * The finance area under /api/v1/admin/finance (P2-M8). Three permissions, deliberately separate:
 * `finance.view` reads totals and queues, `finance.export` downloads CSV files, `finance.reconcile` checks a provider
 * statement. Moving money (refunds, re-queries) stays under `payment.manage` in the payments console.
 */
@ApiTags('Admin finance')
@ApiBearerAuth('access-token')
@Controller('admin/finance')
export class FinanceController {
  constructor(private readonly finance: FinanceService) {}

  private actor(auth: AuthContext, ip?: string, requestId?: string) {
    return { userId: auth.userId, ip, requestId };
  }

  private csv(res: Response, csv: string, name: string): StreamableFile {
    res.set({
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${name}"`,
      'Cache-Control': 'no-store',
    });
    return new StreamableFile(Buffer.from(csv, 'utf8'));
  }

  @RequiresPermission('admin.access', 'finance.view')
  @ApiEnvelope(FinanceSummaryDto)
  @Get('summary')
  summary(@Query() q: FinanceRangeQueryDto) {
    return this.finance.summary(q);
  }

  @RequiresPermission('admin.access', 'finance.view')
  @ApiEnvelope(MembershipRevenueDto)
  @Get('membership-revenue')
  membershipRevenue(@Query() q: FinanceRangeQueryDto) {
    return this.finance.membershipRevenue(q);
  }

  @RequiresPermission('admin.access', 'finance.view')
  @ApiEnvelope(MentorshipEarningsDto)
  @Get('mentorship-earnings')
  mentorshipEarnings(@Query() q: FinanceRangeQueryDto) {
    return this.finance.mentorshipEarnings(q);
  }

  @RequiresPermission('admin.access', 'finance.view')
  @ApiEnvelope(PayoutReportDto)
  @Get('payouts')
  payouts(@Query() q: PayoutReportQueryDto) {
    return this.finance.payoutReport(q);
  }

  @RequiresPermission('admin.access', 'finance.view')
  @ApiEnvelope(FailedPaymentDto, { isArray: true })
  @Get('failed-payments')
  async failed(@Query() q: FailedPaymentsQueryDto) {
    const { items, meta } = await this.finance.failedPayments(q);
    return new Paged(items, meta);
  }

  @RequiresPermission('admin.access', 'finance.export')
  @RequiresRecentAuth()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiProduces('text/csv')
  @ApiResponse({
    status: 200,
    description: 'The mentor payout report as CSV.',
    schema: { type: 'string' },
  })
  @Get('payouts.csv')
  async payoutsCsv(
    @CurrentAuth() auth: AuthContext,
    @Query() q: PayoutReportQueryDto,
    @Res({ passthrough: true }) res: Response,
    @ClientIp() ip?: string,
    @RequestIdParam() requestId?: string,
  ) {
    return this.csv(
      res,
      await this.finance.payoutCsv(q, this.actor(auth, ip, requestId)),
      'mentor-payouts.csv',
    );
  }

  @RequiresPermission('admin.access', 'finance.export')
  @RequiresRecentAuth()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiProduces('text/csv')
  @ApiResponse({
    status: 200,
    description: 'Ledger transactions as CSV.',
    schema: { type: 'string' },
  })
  @Get('ledger.csv')
  async ledgerCsv(
    @CurrentAuth() auth: AuthContext,
    @Query() q: FinanceRangeQueryDto,
    @Res({ passthrough: true }) res: Response,
    @ClientIp() ip?: string,
    @RequestIdParam() requestId?: string,
  ) {
    return this.csv(
      res,
      await this.finance.ledgerCsv(q, this.actor(auth, ip, requestId)),
      'ledger.csv',
    );
  }

  @RequiresPermission('admin.access', 'finance.export')
  @RequiresRecentAuth()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiProduces('text/csv')
  @ApiResponse({
    status: 200,
    description: 'Payments (metadata only) as CSV.',
    schema: { type: 'string' },
  })
  @Get('payments.csv')
  async paymentsCsv(
    @CurrentAuth() auth: AuthContext,
    @Query() q: FinanceRangeQueryDto,
    @Res({ passthrough: true }) res: Response,
    @ClientIp() ip?: string,
    @RequestIdParam() requestId?: string,
  ) {
    return this.csv(
      res,
      await this.finance.paymentsCsv(q, this.actor(auth, ip, requestId)),
      'payments.csv',
    );
  }

  @RequiresPermission('admin.access', 'finance.reconcile')
  @RequiresRecentAuth()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(200)
  @ApiEnvelope(ReconcileReportDto)
  @Post('reconciliation')
  reconcile(
    @CurrentAuth() auth: AuthContext,
    @Body() dto: ReconcileRequestDto,
    @ClientIp() ip?: string,
    @RequestIdParam() requestId?: string,
  ) {
    return this.finance.reconcileStatement(
      dto.csv,
      dto.toleranceDays ?? 1,
      this.actor(auth, ip, requestId),
    );
  }
}
