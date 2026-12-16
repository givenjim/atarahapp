import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import { type OnApplicationBootstrap } from '@nestjs/common';
import { type Job, type Queue } from 'bullmq';
import { ECONOMY_REFRESH_JOB, EconomyStatsService } from './economy-stats.service';

/** Consumes the `economy` queue in the worker (P3-M3): rebuilds county ecosystem stats nightly at 02:30 EAT (23:30 UTC). */
@Processor('economy')
export class EconomyProcessor extends WorkerHost implements OnApplicationBootstrap {
  constructor(
    private readonly stats: EconomyStatsService,
    @InjectQueue('economy') private readonly queue: Queue,
  ) {
    super();
  }

  async onApplicationBootstrap(): Promise<void> {
    await this.queue.upsertJobScheduler(
      ECONOMY_REFRESH_JOB, // scheduler id = job name, like every other processor (jobs-audit)
      { pattern: '30 23 * * *' },
      { name: ECONOMY_REFRESH_JOB },
    );
  }

  async process(job: Job): Promise<unknown> {
    if (job.name === ECONOMY_REFRESH_JOB) return this.stats.refresh();
    throw new Error(`Unknown economy job: ${job.name}`);
  }
}
