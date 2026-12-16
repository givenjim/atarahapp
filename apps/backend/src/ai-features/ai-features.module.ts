import { Module } from '@nestjs/common';
import { AnalyticsModule } from '../analytics/analytics.module';
import { CreativeModule } from '../creative/creative.module';
import { IntelligenceModule } from '../intelligence/intelligence.module';
import { OpportunitiesModule } from '../opportunities/opportunities.module';
import { AiFeaturesController } from './ai-features.controller';
import { AiFeaturesService } from './ai-features.service';

/** The member-facing AI features (P3-M2): draft endpoints plus the explicit Apply endpoints. */
@Module({
  imports: [IntelligenceModule, OpportunitiesModule, CreativeModule, AnalyticsModule],
  controllers: [AiFeaturesController],
  providers: [AiFeaturesService],
})
export class AiFeaturesModule {}
