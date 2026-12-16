import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import { type OnApplicationBootstrap } from '@nestjs/common';
import { type Job, type Queue } from 'bullmq';
import { MediaService } from './media.service';
import { VideoTranscoder } from './video-transcode';

export const MEDIA_CLEANUP_JOB = 'media-cleanup-abandoned-uploads';

/** Consumes the `media` queue in the worker process. Retries use the platform default backoff. */
@Processor('media')
export class MediaProcessor extends WorkerHost implements OnApplicationBootstrap {
  constructor(
    private readonly media: MediaService,
    private readonly video: VideoTranscoder,
    @InjectQueue('media') private readonly queue: Queue,
  ) {
    super();
  }

  /** 01:00 UTC (04:00 in Nairobi): remove upload tickets nobody confirmed (DEC-029). */
  async onApplicationBootstrap(): Promise<void> {
    await this.queue.upsertJobScheduler(
      MEDIA_CLEANUP_JOB,
      { pattern: '0 1 * * *' },
      { name: MEDIA_CLEANUP_JOB },
    );
  }

  async process(job: Job<{ assetId: string }>): Promise<void> {
    if (job.name === MEDIA_CLEANUP_JOB) {
      await this.media.cleanupAbandonedUploads();
      return;
    }
    if (job.name === 'process') return this.media.process(job.data.assetId);
    if (job.name === 'transcode') {
      await this.video.transcode(job.data.assetId);
      return;
    }
    throw new Error(`Unknown media job "${job.name}"`);
  }
}
