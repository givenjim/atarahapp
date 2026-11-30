import { Module } from '@nestjs/common';
import { AnalyticsService } from '../analytics/analytics.service';
import { MediaModule } from '../media/media.module';
import { PaymentsCoreModule } from '../payments/payments-core.module';
import { StorageModule } from '../storage/storage.module';
import { MembershipClock } from './membership.clock';
import { MembershipService } from './membership.service';
import { ScholarshipService } from './scholarship.service';

/**
 * Membership logic without HTTP. The API (`MembershipModule`) and the worker (`MembershipWorkerModule`) both import it,
 * so a payment settled by the callback in the API or by the fallback job in the worker is applied by the same listener.
 */
@Module({
  imports: [PaymentsCoreModule, MediaModule, StorageModule],
  providers: [MembershipClock, MembershipService, ScholarshipService, AnalyticsService],
  exports: [MembershipClock, MembershipService, ScholarshipService],
})
export class MembershipCoreModule {}
