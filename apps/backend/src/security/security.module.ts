import { Module } from '@nestjs/common';
import { AbuseService } from './abuse.service';
import { AccessReviewService } from './access-review.service';
import { ConsentService } from './consent.service';
import { AdminSecurityController, ConsentController } from './security.controller';

/** Security, privacy and abuse controls (P3-M6): consent records, the quarterly access review, spam heuristics and alerts. */
@Module({
  controllers: [ConsentController, AdminSecurityController],
  providers: [AbuseService, AccessReviewService, ConsentService],
  exports: [AbuseService, AccessReviewService, ConsentService],
})
export class SecurityModule {}
