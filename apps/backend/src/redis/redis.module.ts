import { Global, Inject, Injectable, Module, type OnModuleDestroy } from '@nestjs/common';
import { Redis } from 'ioredis';
import { AppConfigService } from '../config/app-config.service';

import { CacheService } from './cache.service';
import { REDIS } from './redis.constants';

export { REDIS };

@Injectable()
class RedisShutdown implements OnModuleDestroy {
  constructor(@Inject(REDIS) private readonly redis: Redis) {}

  async onModuleDestroy(): Promise<void> {
    if (this.redis.status !== 'end') await this.redis.quit().catch(() => this.redis.disconnect());
  }
}

/** Shared ioredis client for caching, rate limits and idempotency. BullMQ opens its own connections. */
@Global()
@Module({
  providers: [
    {
      provide: REDIS,
      inject: [AppConfigService],
      useFactory: (config: AppConfigService): Redis => {
        const client = new Redis(config.redisUrl, {
          lazyConnect: true,
          maxRetriesPerRequest: 2,
          enableReadyCheck: true,
        });
        client.on('error', () => {
          // Connection errors surface through /health/ready and per-call failures; avoid unhandled events.
        });
        if (!config.skipConnect) void client.connect().catch(() => undefined);
        return client;
      },
    },
    RedisShutdown,
    CacheService,
  ],
  exports: [REDIS, CacheService],
})
export class RedisModule {}
