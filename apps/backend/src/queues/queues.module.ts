import { BullModule } from '@nestjs/bullmq';
import { Global, Inject, Injectable, Module, type OnApplicationShutdown } from '@nestjs/common';
import { type ConnectionOptions } from 'bullmq';
import { Redis } from 'ioredis';
import { AppConfigService } from '../config/app-config.service';
import { QueueAdminService } from './queue-admin.service';
import { DEFAULT_JOB_OPTIONS, QUEUE_NAMES } from './queues.constants';
import { redisConnectionFromUrl } from './redis-connection';

/**
 * One Redis connection shared by every BullMQ queue and worker in this process. With a plain options object each
 * queue and each worker opens its own connections (about 30 for ten queues), which exhausts a small hosted Redis
 * (Render's free Key Value) and makes /health/ready fail during a rolling deploy. Workers still duplicate this
 * connection for their one blocking read, so the process opens about one connection per worker instead.
 */
const QUEUE_REDIS = Symbol('QUEUE_REDIS');

@Injectable()
class QueueRedisShutdown implements OnApplicationShutdown {
  constructor(@Inject(QUEUE_REDIS) private readonly redis: Redis) {}

  async onApplicationShutdown(): Promise<void> {
    if (this.redis.status !== 'end') await this.redis.quit().catch(() => this.redis.disconnect());
  }
}

@Module({
  providers: [
    {
      provide: QUEUE_REDIS,
      inject: [AppConfigService],
      useFactory: (config: AppConfigService): Redis => {
        const client = new Redis(redisConnectionFromUrl(config.redisUrl, config.skipConnect));
        client.on('error', () => {
          // Surfaced through /health/ready and per-job failures; avoid unhandled error events.
        });
        return client;
      },
    },
    QueueRedisShutdown,
  ],
  exports: [QUEUE_REDIS],
})
class QueueRedisModule {}

@Global()
@Module({
  imports: [
    BullModule.forRootAsync({
      imports: [QueueRedisModule],
      inject: [QUEUE_REDIS, AppConfigService],
      useFactory: (redis: Redis, config: AppConfigService) => ({
        // bullmq bundles its own ioredis types; the instance is structurally identical.
        connection: redis as unknown as ConnectionOptions,
        prefix: `atarah:${config.environment}`,
        defaultJobOptions: DEFAULT_JOB_OPTIONS,
      }),
    }),
    BullModule.registerQueue(...QUEUE_NAMES.map((name) => ({ name }))),
  ],
  providers: [QueueAdminService],
  exports: [BullModule, QueueAdminService],
})
export class QueuesModule {}
