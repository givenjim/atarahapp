import { Module } from '@nestjs/common';
import { EconomyStatsService } from './economy-stats.service';

/** Worker side of P3-M3: the nightly county ecosystem rebuild. The processor is registered by the worker module. */
@Module({
  providers: [EconomyStatsService],
  exports: [EconomyStatsService],
})
export class EconomyJobsModule {}
