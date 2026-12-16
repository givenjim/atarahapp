import { Inject, Injectable, Logger } from '@nestjs/common';
import { type Redis } from 'ioredis';
import { REDIS } from './redis.constants';

/** Minimal Redis surface the cache uses (a fake implements it in unit tests). */
export type CacheRedis = Pick<Redis, 'get' | 'set' | 'del' | 'scan'>;

const PREFIX = 'cache:v1:';

/**
 * JSON read-through cache on Redis (P3-M5) for payloads that are expensive to build and tolerate a short delay:
 * the taxonomy lists and the personalised sections of Home. It fails open: when Redis is slow or down the loader runs
 * and the request is served from the database, so the cache can never take a screen down.
 * Never cache anything that is private to a request unless the key carries the member id.
 */
@Injectable()
export class CacheService {
  private readonly log = new Logger(CacheService.name);
  readonly stats = { hits: 0, misses: 0, errors: 0 };

  constructor(@Inject(REDIS) private readonly redis: CacheRedis) {}

  async get<T>(key: string): Promise<T | null> {
    try {
      const raw = await this.redis.get(PREFIX + key);
      if (raw === null || raw === undefined) return null;
      return JSON.parse(raw) as T;
    } catch (e) {
      this.stats.errors += 1;
      this.log.warn(`Cache read failed for ${key}: ${(e as Error).message}`);
      return null;
    }
  }

  async set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    try {
      await this.redis.set(PREFIX + key, JSON.stringify(value), 'EX', Math.max(1, ttlSeconds));
    } catch (e) {
      this.stats.errors += 1;
      this.log.warn(`Cache write failed for ${key}: ${(e as Error).message}`);
    }
  }

  /**
   * The cached value, or `load()`'s result stored for `ttlSeconds`. `shouldCache` lets a loader refuse to cache a
   * degraded result (a Home section that failed must not be remembered as empty).
   */
  async getOrSet<T>(
    key: string,
    ttlSeconds: number,
    load: () => Promise<T>,
    shouldCache: (value: T) => boolean = () => true,
  ): Promise<T> {
    const hit = await this.get<T>(key);
    if (hit !== null) {
      this.stats.hits += 1;
      return hit;
    }
    this.stats.misses += 1;
    const value = await load();
    if (value !== undefined && shouldCache(value)) await this.set(key, value, ttlSeconds);
    return value;
  }

  async del(...keys: string[]): Promise<void> {
    if (keys.length === 0) return;
    try {
      await this.redis.del(...keys.map((k) => PREFIX + k));
    } catch (e) {
      this.stats.errors += 1;
      this.log.warn(`Cache delete failed: ${(e as Error).message}`);
    }
  }

  /** Remove every key that starts with `prefix` (taxonomy changes by an admin). Uses SCAN, never KEYS. */
  async delByPrefix(prefix: string): Promise<number> {
    let removed = 0;
    try {
      let cursor = '0';
      do {
        const [next, keys] = await this.redis.scan(cursor, 'MATCH', `${PREFIX}${prefix}*`, 'COUNT', 200);
        cursor = next;
        if (keys.length > 0) {
          await this.redis.del(...keys);
          removed += keys.length;
        }
      } while (cursor !== '0');
    } catch (e) {
      this.stats.errors += 1;
      this.log.warn(`Cache purge failed for ${prefix}: ${(e as Error).message}`);
    }
    return removed;
  }
}
