import { Module } from '@nestjs/common';
import { AnalyticsModule } from '../analytics/analytics.module';
import { DiscoverModule } from '../discover/discover.module';
import { AdminEconomyController } from './admin-economy.controller';
import { AdminEconomyService } from './admin-economy.service';
import { EconomyController } from './economy.controller';
import { EconomyService } from './economy.service';
import { EconomyStatsService } from './economy-stats.service';

/** Creative economy layer (P3-M3): county ecosystems, organisations, rising talent and their admin tools. */
@Module({
  imports: [DiscoverModule, AnalyticsModule],
  controllers: [EconomyController, AdminEconomyController],
  providers: [EconomyService, AdminEconomyService, EconomyStatsService],
  exports: [EconomyStatsService],
})
export class EconomyModule {}
