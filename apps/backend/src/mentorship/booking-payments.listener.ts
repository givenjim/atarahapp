import { Injectable, type OnModuleInit } from '@nestjs/common';
import { ApiException } from '../common/api.exception';
import { DomainEventBus } from '../community-core/domain-events';
import {
  PaymentPurposeRegistry,
  type PaymentPurposeHandler,
  type PaymentQuote,
  type QuoteContext,
} from '../payments/payment-purposes';
import { PrismaService } from '../prisma/prisma.service';
import { BOOKING_REFERENCE_TYPE, BookingCoreService } from './booking-core.service';
import { platformFee } from './booking-rules';

/**
 * Connects mentorship to payments (P2-M5): registers the MENTORSHIP purpose (the server prices a booking, never the
 * client) and reacts to payment events. Lives in the core module so the API and the worker both run it: a payment
 * settled by the fallback job in the worker must confirm the booking too. Handlers are idempotent (compare-and-set).
 */
@Injectable()
export class BookingPaymentsListener implements PaymentPurposeHandler, OnModuleInit {
  readonly purpose = 'MENTORSHIP' as const;

  constructor(
    private readonly registry: PaymentPurposeRegistry,
    private readonly bus: DomainEventBus,
    private readonly prisma: PrismaService,
    private readonly core: BookingCoreService,
  ) {}

  onModuleInit(): void {
    this.registry.register(this);
    this.bus.on('PaymentSucceeded', (e) => this.core.onPaymentSucceeded(e));
    this.bus.on('PaymentFailed', (e) => this.core.onPaymentFailed(e));
    this.bus.on('PaymentRefunded', (e) => this.core.onPaymentRefunded(e));
  }

  async quote(ctx: QuoteContext): Promise<PaymentQuote> {
    if (!ctx.referenceId) throw ApiException.validation('Choose a booking to pay for.');
    const b = await this.prisma.mentorshipBooking.findUnique({ where: { id: ctx.referenceId } });
    // Another member's booking looks the same as a missing one.
    if (!b || b.menteeId !== ctx.userId)
      throw ApiException.notFound('We could not find that booking.');
    if (b.status !== 'PENDING_PAYMENT') {
      throw ApiException.invalidState(
        b.status === 'CONFIRMED'
          ? 'This booking is already paid.'
          : 'This booking can no longer be paid. Please pick a time again.',
        { status: b.status },
      );
    }
    if (!b.holdExpiresAt || b.holdExpiresAt <= new Date()) {
      throw ApiException.invalidState(
        'The hold on this time has ended. Please pick a time again.',
        {
          code: 'HOLD_EXPIRED',
        },
      );
    }
    if (b.totalMinor <= 0) throw ApiException.invalidState('This booking does not need a payment.');
    const rules = await this.core.rules();
    return {
      amountMinor: b.totalMinor,
      currency: b.currency,
      description: `Mentorship: ${b.sessionName}`,
      referenceType: BOOKING_REFERENCE_TYPE,
      referenceId: b.id,
      payeeId: b.mentorUserId,
      platformFeeMinor: Math.min(
        b.totalMinor,
        platformFee(b.priceMinor, b.feeMinor, rules.commissionPercent),
      ),
      accountReference: 'AtarahMentor',
    };
  }
}
