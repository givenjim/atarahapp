import { Module } from '@nestjs/common';
import { AnalyticsService } from '../analytics/analytics.service';
import { PaymentsCoreModule } from '../payments/payments-core.module';
import { BookingCoreService } from './booking-core.service';
import { BookingPaymentsListener } from './booking-payments.listener';

/**
 * The booking state machine and its payment wiring, without HTTP or availability. Imported by the API module and by the
 * worker, so a payment settled in either process confirms or releases the booking the same way.
 */
@Module({
  imports: [PaymentsCoreModule],
  providers: [BookingCoreService, BookingPaymentsListener, AnalyticsService],
  exports: [BookingCoreService, PaymentsCoreModule],
})
export class MentorshipBookingCoreModule {}
