import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import { type OnApplicationBootstrap } from '@nestjs/common';
import { type Job, type Queue } from 'bullmq';
import { MembershipService } from './membership.service';

export const MEMBERSHIP_LIFECYCLE_JOB = 'membership-lifecycle';

/**
 * Consumes the `membership` queue in the worker. Every 15 minutes it sends renewal reminders, moves paid memberships
 * past their end to PAST_DUE (3 days of grace), and expires what is over. Idempotent: running it twice applies each
 * change once.
 */
@Processor('membership')
export class MembershipLifecycleProcessor extends WorkerHost implements OnApplicationBootstrap {
  constructor(
    private readonly membership: MembershipService,
    @InjectQueue('membership') private readonly queue: Queue,
  ) {
    super();
  }

  async onApplicationBootstrap(): Promise<void> {
    await this.queue.upsertJobScheduler(
      MEMBERSHIP_LIFECYCLE_JOB,
      { pattern: '*/15 * * * *' },
      { name: MEMBERSHIP_LIFECYCLE_JOB },
    );
  }

  async process(job: Job): Promise<unknown> {
    switch (job.name) {
      case MEMBERSHIP_LIFECYCLE_JOB:
        return this.membership.runLifecycle();
      default:
        throw new Error(`Unknown membership job: ${job.name}`);
    }
  }
}
