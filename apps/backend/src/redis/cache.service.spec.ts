import { CacheService, type CacheRedis } from './cache.service';

/** An in-memory stand-in for the four Redis commands the cache uses. */
function fakeRedis(opts: { failing?: boolean } = {}) {
  const store = new Map<string, string>();
  const fail = () => Promise.reject(new Error('redis down'));
  const redis = {
    get: (k: string) => (opts.failing ? fail() : Promise.resolve(store.get(k) ?? null)),
    set: (k: string, v: string) => {
      if (opts.failing) return fail();
      store.set(k, v);
      return Promise.resolve('OK');
    },
    del: (...keys: string[]) => {
      keys.forEach((k) => store.delete(k));
      return Promise.resolve(keys.length);
    },
    scan: (_c: string, _m: string, pattern: string) => {
      const prefix = pattern.replace(/\*$/, '');
      return Promise.resolve(['0', [...store.keys()].filter((k) => k.startsWith(prefix))]);
    },
  } as unknown as CacheRedis;
  return { redis, store };
}

describe('CacheService', () => {
  it('loads once and serves later reads from the cache', async () => {
    const { redis } = fakeRedis();
    const cache = new CacheService(redis);
    const load = jest.fn(() => Promise.resolve({ a: 1 }));
    expect(await cache.getOrSet('k', 60, load)).toEqual({ a: 1 });
    expect(await cache.getOrSet('k', 60, load)).toEqual({ a: 1 });
    expect(load).toHaveBeenCalledTimes(1);
    expect(cache.stats).toMatchObject({ hits: 1, misses: 1 });
  });

  it('does not cache a result the loader marks as degraded', async () => {
    const { store, redis } = fakeRedis();
    const cache = new CacheService(redis);
    await cache.getOrSet(
      'home',
      60,
      () => Promise.resolve({ ok: false }),
      (v) => v.ok,
    );
    expect(store.size).toBe(0);
  });

  it('fails open: when Redis is down the loader still answers', async () => {
    const cache = new CacheService(fakeRedis({ failing: true }).redis);
    expect(await cache.getOrSet('k', 60, () => Promise.resolve('fresh'))).toBe('fresh');
    expect(cache.stats.errors).toBeGreaterThan(0);
  });

  it('purges every key under a prefix and leaves the others', async () => {
    const { store, redis } = fakeRedis();
    const cache = new CacheService(redis);
    await cache.set('taxonomy:disciplines', [1], 60);
    await cache.set('taxonomy:skills:x', [2], 60);
    await cache.set('home:sections:u1', [3], 60);
    expect(await cache.delByPrefix('taxonomy:')).toBe(2);
    expect([...store.keys()]).toEqual(['cache:v1:home:sections:u1']);
  });
});
