import { Module } from '@nestjs/common';
import { VerificationBadgeService } from './verification-badge.service';
import { VerificationJobsService } from './verification-jobs.service';

/** Worker side of P2-M6: expiry, ID retention and reference expiry. The processor is registered by the worker module. */
@Module({
  providers: [VerificationBadgeService, VerificationJobsService],
  exports: [VerificationJobsService],
})
export class VerificationJobsModule {}
