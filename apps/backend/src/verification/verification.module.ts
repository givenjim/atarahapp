import { Module } from '@nestjs/common';
import { AnalyticsModule } from '../analytics/analytics.module';
import { MediaModule } from '../media/media.module';
import { VerificationAdminController } from './verification-admin.controller';
import { VerificationBadgeService } from './verification-badge.service';
import { VerificationReferenceController } from './verification-reference.controller';
import { VerificationReviewService } from './verification-review.service';
import { VerificationController } from './verification.controller';
import { VerificationService } from './verification.service';

/**
 * Verified Creative and skill verification (P2-M6): member cases, the reviewer workspace and the badge write/read model.
 * `VerificationBadgeService` is exported so other modules read badges through it; background jobs are in
 * `VerificationJobsModule`, registered by the worker.
 */
@Module({
  imports: [MediaModule, AnalyticsModule],
  controllers: [
    VerificationController,
    VerificationReferenceController,
    VerificationAdminController,
  ],
  providers: [VerificationService, VerificationReviewService, VerificationBadgeService],
  exports: [VerificationBadgeService],
})
export class VerificationModule {}
