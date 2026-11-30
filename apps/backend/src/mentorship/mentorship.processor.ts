import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import { type OnApplicationBootstrap } from '@nestjs/common';
import { type Job, type Queue } from 'bullmq';
import { BookingCoreService } from './booking-core.service';

export const MENTORSHIP_RELEASE_HOLDS_JOB = 'mentorship-release-holds';
export const MENTORSHIP_REMINDERS_JOB = 'mentorship-reminders';
export const MENTORSHIP_COMPLETE_JOB = 'mentorship-complete';

/**
 * Consumes the `mentorship` queue in the worker (P2-M5): releases expired slot holds every minute, sends the 24 hour
 * and 1 hour reminders every minute, and marks finished sessions completed every five minutes. Every job claims its
 * rows with a compare-and-set, so running twice (or on two workers) does each thing once.
 */
@Processor('mentorship')
export class MentorshipProcessor extends WorkerHost implements OnApplicationBootstrap {
  constructor(
    private readonly bookings: BookingCoreService,
    @InjectQueue('mentorship') private readonly queue: Queue,
  ) {
    super();
  }

  async onApplicationBootstrap(): Promise<void> {
    await this.queue.upsertJobScheduler(
      MENTORSHIP_RELEASE_HOLDS_JOB,
      { pattern: '* * * * *' },
      { name: MENTORSHIP_RELEASE_HOLDS_JOB },
    );
    await this.queue.upsertJobScheduler(
      MENTORSHIP_REMINDERS_JOB,
      { pattern: '* * * * *' },
      { name: MENTORSHIP_REMINDERS_JOB },
    );
    await this.queue.upsertJobScheduler(
      MENTORSHIP_COMPLETE_JOB,
      { pattern: '*/5 * * * *' },
      { name: MENTORSHIP_COMPLETE_JOB },
    );
  }

  async process(job: Job): Promise<unknown> {
    switch (job.name) {
      case MENTORSHIP_RELEASE_HOLDS_JOB:
        return { released: await this.bookings.releaseExpiredHolds() };
      case MENTORSHIP_REMINDERS_JOB:
        return this.bookings.sendReminders();
      case MENTORSHIP_COMPLETE_JOB:
        return { completed: await this.bookings.completeFinished() };
      default:
        throw new Error(`Unknown mentorship job: ${job.name}`);
    }
  }
}
