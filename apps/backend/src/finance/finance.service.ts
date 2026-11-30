import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { ApiException } from '../common/api.exception';
import { toSkipTake } from '../common/pagination';
import { AdminBookingsService } from '../mentorship/admin-bookings.service';
import { PrismaService } from '../prisma/prisma.service';
import type {
  FailedPaymentDto,
  FailedPaymentsQueryDto,
  FinanceSummaryDto,
  LedgerIntegrityDto,
  MembershipRevenueDto,
  MentorshipEarningsDto,
  ReconcileReportDto,
} from './finance.dto';
import {
  csvCell,
  type LedgerPayment,
  MAX_STATEMENT_BYTES,
  MAX_STATEMENT_ROWS,
  money,
  parseStatement,
  reconcile,
} from './finance.rules';

const DAY_MS = 86_400_000;
/** A payment still waiting this long after its expiry is "stuck": the provider never answered. */
const STUCK_AFTER_MS = 10 * 60_000;
const MAX_EXPORT_ROWS = 50_000;

export interface FinanceActor {
  userId: string;
  ip?: string;
  requestId?: string;
}

const num = (v: bigint | number | null | undefined): number => Number(v ?? 0);

/**
 * Finance operations (P2-M8): totals from the ledger, membership revenue, mentorship earnings, the failed-payments
 * queue, CSV exports and the reconciliation report. Everything here reads; the only write is the audit entry for
 * an export or a statement check. Money is never changed from this service (refunds stay in the payments console).
 */
@Injectable()
export class FinanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly bookings: AdminBookingsService,
  ) {}

  range(q: { from?: string; to?: string }, now = new Date()): { from: Date; to: Date } {
    const to = q.to ? new Date(q.to) : now;
    const from = q.from ? new Date(q.from) : new Date(to.getTime() - 30 * DAY_MS);
    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from >= to) {
      throw ApiException.validation('"from" must be before "to".');
    }
    if (to.getTime() - from.getTime() > 366 * DAY_MS) {
      throw ApiException.validation('Choose at most 366 days.', { field: 'from' });
    }
    return { from, to };
  }

  /**
   * The check behind "ledger totals reconcile": settled payments minus completed refunds equals the ledger's gross
   * (refund rows are negative), and every row splits into fee plus net. All time, so range edges cannot disturb it.
   */
  async integrity(
    db: Prisma.TransactionClient | PrismaService = this.prisma,
  ): Promise<LedgerIntegrityDto> {
    const [pay, ref, led] = await Promise.all([
      db.$queryRaw<Array<{ v: bigint }>>(Prisma.sql`
        SELECT COALESCE(SUM(p."amountMinor"), 0) AS v FROM payments p
        WHERE EXISTS (SELECT 1 FROM transactions t WHERE t."paymentId" = p.id AND t."type" = 'PAYMENT')`),
      db.$queryRaw<Array<{ v: bigint }>>(Prisma.sql`
        SELECT COALESCE(SUM(r."amountMinor"), 0) AS v FROM refunds r WHERE r."status" = 'SUCCEEDED'`),
      db.$queryRaw<Array<{ gross: bigint; bad: bigint }>>(Prisma.sql`
        SELECT COALESCE(SUM("grossMinor"), 0) AS gross,
               COUNT(*) FILTER (WHERE "platformFeeMinor" + "netMinor" <> "grossMinor") AS bad
        FROM transactions`),
    ]);
    const paymentsMinor = num(pay[0]?.v);
    const refundsMinor = num(ref[0]?.v);
    const ledgerGrossMinor = num(led[0]?.gross);
    const feeNetMismatches = num(led[0]?.bad);
    return {
      paymentsMinor,
      refundsMinor,
      ledgerGrossMinor,
      feeNetMismatches,
      reconciled: paymentsMinor - refundsMinor === ledgerGrossMinor && feeNetMismatches === 0,
    };
  }

  async summary(q: { from?: string; to?: string }): Promise<FinanceSummaryDto> {
    const { from, to } = this.range(q);
    const rows = await this.prisma.$queryRaw<
      Array<{
        purpose: string;
        payments: bigint;
        gross: bigint;
        refunded: bigint;
        fee: bigint;
        net: bigint;
      }>
    >(Prisma.sql`
      SELECT p."purpose"::text AS purpose,
        COUNT(*) FILTER (WHERE t."type" = 'PAYMENT') AS payments,
        COALESCE(SUM(t."grossMinor") FILTER (WHERE t."type" = 'PAYMENT'), 0) AS gross,
        COALESCE(-SUM(t."grossMinor") FILTER (WHERE t."type" = 'REFUND'), 0) AS refunded,
        COALESCE(SUM(t."platformFeeMinor"), 0) AS fee,
        COALESCE(SUM(t."netMinor"), 0) AS net
      FROM transactions t JOIN payments p ON p.id = t."paymentId"
      WHERE t."createdAt" >= ${from} AND t."createdAt" < ${to}
      GROUP BY p."purpose" ORDER BY p."purpose"`);
    const statuses = await this.prisma.payment.groupBy({
      by: ['status'],
      where: { createdAt: { gte: from, lt: to } },
      _count: { _all: true },
    });
    const [failedQueue, pendingRefunds, integrity] = await Promise.all([
      this.prisma.payment.count({ where: this.failedWhere() }),
      this.prisma.refund.count({ where: { status: 'PENDING' } }),
      this.integrity(),
    ]);
    return {
      from: from.toISOString(),
      to: to.toISOString(),
      byPurpose: rows.map((r) => ({
        purpose: r.purpose,
        payments: num(r.payments),
        grossMinor: num(r.gross),
        refundedMinor: num(r.refunded),
        platformFeeMinor: num(r.fee),
        netMinor: num(r.net),
      })),
      paymentsByStatus: Object.fromEntries(statuses.map((s) => [s.status, s._count._all])),
      failedQueue,
      pendingRefunds,
      integrity,
    };
  }

  private async days(
    purpose: 'MEMBERSHIP' | 'MENTORSHIP',
    from: Date,
    to: Date,
  ): Promise<
    Array<{
      day: string;
      payments: number;
      grossMinor: number;
      refundedMinor: number;
      fee: number;
      net: number;
    }>
  > {
    const rows = await this.prisma.$queryRaw<
      Array<{
        day: string;
        payments: bigint;
        gross: bigint;
        refunded: bigint;
        fee: bigint;
        net: bigint;
      }>
    >(Prisma.sql`
      SELECT to_char((t."createdAt" + interval '3 hours')::date, 'YYYY-MM-DD') AS day,
        COUNT(*) FILTER (WHERE t."type" = 'PAYMENT') AS payments,
        COALESCE(SUM(t."grossMinor") FILTER (WHERE t."type" = 'PAYMENT'), 0) AS gross,
        COALESCE(-SUM(t."grossMinor") FILTER (WHERE t."type" = 'REFUND'), 0) AS refunded,
        COALESCE(SUM(t."platformFeeMinor"), 0) AS fee,
        COALESCE(SUM(t."netMinor"), 0) AS net
      FROM transactions t JOIN payments p ON p.id = t."paymentId"
      WHERE p."purpose" = ${purpose}::"PaymentPurpose" AND t."createdAt" >= ${from} AND t."createdAt" < ${to}
      GROUP BY 1 ORDER BY 1`);
    return rows.map((r) => ({
      day: r.day,
      payments: num(r.payments),
      grossMinor: num(r.gross),
      refundedMinor: num(r.refunded),
      fee: num(r.fee),
      net: num(r.net),
    }));
  }

  async membershipRevenue(q: { from?: string; to?: string }): Promise<MembershipRevenueDto> {
    const { from, to } = this.range(q);
    const days = await this.days('MEMBERSHIP', from, to);
    return {
      from: from.toISOString(),
      to: to.toISOString(),
      grossMinor: days.reduce((a, d) => a + d.grossMinor, 0),
      refundedMinor: days.reduce((a, d) => a + d.refundedMinor, 0),
      payments: days.reduce((a, d) => a + d.payments, 0),
      days: days.map(({ day, payments, grossMinor, refundedMinor }) => ({
        day,
        payments,
        grossMinor,
        refundedMinor,
      })),
    };
  }

  async mentorshipEarnings(q: { from?: string; to?: string }): Promise<MentorshipEarningsDto> {
    const { from, to } = this.range(q);
    const days = await this.days('MENTORSHIP', from, to);
    return {
      from: from.toISOString(),
      to: to.toISOString(),
      sessions: days.reduce((a, d) => a + d.payments, 0),
      grossMinor: days.reduce((a, d) => a + d.grossMinor, 0),
      refundedMinor: days.reduce((a, d) => a + d.refundedMinor, 0),
      platformFeeMinor: days.reduce((a, d) => a + d.fee, 0),
      mentorNetMinor: days.reduce((a, d) => a + d.net, 0),
      days: days.map(({ day, payments, grossMinor, refundedMinor }) => ({
        day,
        payments,
        grossMinor,
        refundedMinor,
      })),
    };
  }

  payoutReport(q: { from?: string; to?: string }) {
    return this.bookings.payoutReport(q);
  }

  // ---- failed payments queue -------------------------------------------------------------------------------------

  private failedWhere(kind?: string, now = new Date()): Prisma.PaymentWhereInput {
    const stuck: Prisma.PaymentWhereInput = {
      status: { in: ['INITIATED', 'PENDING'] },
      expiresAt: { lt: new Date(now.getTime() - STUCK_AFTER_MS) },
    };
    if (kind === 'FAILED') return { status: 'FAILED' };
    if (kind === 'CANCELLED') return { status: 'CANCELLED' };
    if (kind === 'STUCK') return stuck;
    return { OR: [{ status: { in: ['FAILED', 'CANCELLED'] } }, stuck] };
  }

  async failedPayments(q: FailedPaymentsQueryDto) {
    const where: Prisma.PaymentWhereInput = {
      AND: [this.failedWhere(q.kind), q.purpose ? { purpose: q.purpose as 'MEMBERSHIP' } : {}],
    };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.payment.count({ where }),
      this.prisma.payment.findMany({
        where,
        include: { payer: { select: { id: true, fullName: true } } },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        ...toSkipTake(q),
      }),
    ]);
    const items: FailedPaymentDto[] = rows.map((p) => ({
      id: p.id,
      kind: p.status === 'FAILED' ? 'FAILED' : p.status === 'CANCELLED' ? 'CANCELLED' : 'STUCK',
      status: p.status,
      purpose: p.purpose,
      amountMinor: num(p.amountMinor),
      currency: p.currency,
      failureCode: p.failureCode,
      failureReason: p.failureReason,
      payerId: p.payer.id,
      payerName: p.payer.fullName,
      queryAttempts: p.queryAttempts,
      createdAt: p.createdAt.toISOString(),
      expiresAt: p.expiresAt?.toISOString() ?? null,
    }));
    return { items, meta: { page: q.page, limit: q.limit, total } };
  }

  // ---- exports ---------------------------------------------------------------------------------------------------

  async payoutCsv(q: { from?: string; to?: string }, actor: FinanceActor): Promise<string> {
    const csv = await this.bookings.payoutCsv(q);
    await this.auditExport(actor, 'payouts', csv.split('\r\n').length - 2);
    return csv;
  }

  async ledgerCsv(q: { from?: string; to?: string }, actor: FinanceActor): Promise<string> {
    const { from, to } = this.range(q);
    const rows = await this.prisma.$queryRaw<
      Array<{
        id: string;
        createdAt: Date;
        type: string;
        purpose: string;
        paymentId: string;
        receipt: string | null;
        payeeId: string | null;
        currency: string;
        gross: bigint;
        fee: bigint;
        net: bigint;
      }>
    >(Prisma.sql`
      SELECT t.id, t."createdAt", t."type"::text AS type, p."purpose"::text AS purpose, t."paymentId", p."receiptNumber" AS receipt,
             t."payeeId", t."currency", t."grossMinor" AS gross, t."platformFeeMinor" AS fee, t."netMinor" AS net
      FROM transactions t JOIN payments p ON p.id = t."paymentId"
      WHERE t."createdAt" >= ${from} AND t."createdAt" < ${to}
      ORDER BY t."createdAt", t.id LIMIT ${MAX_EXPORT_ROWS}`);
    const head = [
      'ledger_id',
      'created_at',
      'type',
      'purpose',
      'payment_id',
      'receipt',
      'payee_id',
      'currency',
      'gross',
      'platform_fee',
      'net',
    ];
    const lines = [head.join(',')];
    for (const r of rows) {
      lines.push(
        [
          r.id,
          r.createdAt.toISOString(),
          r.type,
          r.purpose,
          r.paymentId,
          r.receipt,
          r.payeeId,
          r.currency.trim(),
          money(num(r.gross)),
          money(num(r.fee)),
          money(num(r.net)),
        ]
          .map(csvCell)
          .join(','),
      );
    }
    await this.auditExport(actor, 'ledger', rows.length);
    return `${lines.join('\r\n')}\r\n`;
  }

  async paymentsCsv(q: { from?: string; to?: string }, actor: FinanceActor): Promise<string> {
    const { from, to } = this.range(q);
    const rows = await this.prisma.payment.findMany({
      where: { createdAt: { gte: from, lt: to } },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      take: MAX_EXPORT_ROWS,
      select: {
        id: true,
        createdAt: true,
        purpose: true,
        method: true,
        status: true,
        amountMinor: true,
        refundedMinor: true,
        currency: true,
        receiptNumber: true,
        providerReference: true,
        failureCode: true,
      },
    });
    const head = [
      'payment_id',
      'created_at',
      'purpose',
      'method',
      'status',
      'amount',
      'refunded',
      'currency',
      'receipt',
      'provider_reference',
      'failure_code',
    ];
    const lines = [head.join(',')];
    for (const r of rows) {
      lines.push(
        [
          r.id,
          r.createdAt.toISOString(),
          r.purpose,
          r.method,
          r.status,
          money(num(r.amountMinor)),
          money(num(r.refundedMinor)),
          r.currency.trim(),
          r.receiptNumber,
          r.providerReference,
          r.failureCode,
        ]
          .map(csvCell)
          .join(','),
      );
    }
    await this.auditExport(actor, 'payments', rows.length);
    return `${lines.join('\r\n')}\r\n`;
  }

  private async auditExport(actor: FinanceActor, what: string, rows: number): Promise<void> {
    await this.audit.record({
      actorType: 'ADMIN',
      actorId: actor.userId,
      action: 'finance.export',
      entityType: 'finance_export',
      after: { what, rows },
      ip: actor.ip ?? null,
      requestId: actor.requestId ?? null,
    });
  }

  // ---- reconciliation --------------------------------------------------------------------------------------------

  /**
   * Compares a provider statement with Atarah's payments and reports matched, mismatched and unmatched lines plus
   * payments the statement does not list. Nothing is stored except an audit entry with the counts, and nothing is
   * corrected: a finance officer decides what to do with each difference.
   */
  async reconcileStatement(
    csv: string,
    toleranceDays: number,
    actor: FinanceActor,
  ): Promise<ReconcileReportDto> {
    if (Buffer.byteLength(csv, 'utf8') > MAX_STATEMENT_BYTES) {
      throw ApiException.validation('The statement is larger than 1 MB.', { field: 'csv' });
    }
    const parsed = parseStatement(csv);
    if (parsed.rows.length === 0) {
      throw ApiException.validation(
        parsed.rejected[0]?.reason ?? 'The statement has no readable rows.',
        {
          field: 'csv',
        },
      );
    }
    if (parsed.rows.length > MAX_STATEMENT_ROWS) {
      throw ApiException.validation(`Upload at most ${MAX_STATEMENT_ROWS} rows at a time.`, {
        field: 'csv',
      });
    }
    const refs = [...new Set(parsed.rows.map((r) => r.reference))];
    const days = parsed.rows.map((r) => r.day).sort();
    const first = new Date(`${days[0]}T00:00:00Z`);
    const last = new Date(`${days[days.length - 1]}T00:00:00Z`);
    // Day boundaries in Nairobi: 21:00Z the evening before.
    const windowFrom = new Date(first.getTime() - 3 * 3_600_000 - DAY_MS);
    const windowTo = new Date(last.getTime() + DAY_MS - 3 * 3_600_000 + DAY_MS);
    const rows = await this.prisma.payment.findMany({
      where: {
        method: 'MPESA',
        OR: [
          { receiptNumber: { in: refs, mode: 'insensitive' } },
          { providerReference: { in: refs, mode: 'insensitive' } },
          {
            status: { in: ['SUCCEEDED', 'PARTIALLY_REFUNDED', 'REFUNDED'] },
            completedAt: { gte: windowFrom, lt: windowTo },
          },
        ],
      },
      select: {
        id: true,
        receiptNumber: true,
        providerReference: true,
        amountMinor: true,
        status: true,
        completedAt: true,
      },
      take: MAX_STATEMENT_ROWS * 2,
    });
    const payments: LedgerPayment[] = rows.map((p) => ({
      id: p.id,
      receiptNumber: p.receiptNumber,
      providerReference: p.providerReference,
      amountMinor: num(p.amountMinor),
      status: p.status,
      day: p.completedAt
        ? new Date(p.completedAt.getTime() + 3 * 3_600_000).toISOString().slice(0, 10)
        : null,
    }));
    const result = reconcile(parsed.rows, payments, toleranceDays);
    await this.audit.record({
      actorType: 'ADMIN',
      actorId: actor.userId,
      action: 'finance.reconcile',
      entityType: 'finance_reconciliation',
      after: { ...result.summary, rejected: parsed.rejected.length },
      ip: actor.ip ?? null,
      requestId: actor.requestId ?? null,
    });
    return {
      summary: result.summary,
      lines: result.lines,
      missing: result.missing.map((p) => ({
        paymentId: p.id,
        receiptNumber: p.receiptNumber,
        amountMinor: p.amountMinor,
        day: p.day,
      })),
      rejected: parsed.rejected,
      changedAnything: false,
    };
  }
}
