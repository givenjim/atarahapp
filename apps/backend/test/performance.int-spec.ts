import { type INestApplication } from '@nestjs/common';
import request from 'supertest';
import { MediaService } from '../src/media/media.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { CacheService } from '../src/redis/cache.service';
import { StorageService } from '../src/storage/storage.service';
import { bearer, createTestApp, emailFor, loginMember, makeUser } from './helpers';

// P3-M5: compression, Redis caching of taxonomy and Home, cleanup of abandoned upload tickets.
describe('Performance and resilience (P3-M5)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let cache: CacheService;
  let token: string;
  let userId: string;
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    app = await createTestApp([], { realStorage: true });
    prisma = app.get(PrismaService);
    cache = app.get(CacheService);
    await app.get(StorageService).ensureBuckets();
    const u = await makeUser(app, { email: emailFor('perf') });
    userId = u.user.id;
    token = (await loginMember(app, u.email)).accessToken;
  }, 180_000);

  afterAll(async () => {
    await app?.close();
  });

  it('compresses large JSON for clients that accept gzip and leaves tiny answers alone', async () => {
    // Enough interests that the list is well over 1 KB.
    const slugs = Array.from({ length: 80 }, (_, i) => `perf-compress-${i}-padding-padding-padding`);
    await prisma.interest.createMany({
      data: slugs.map((slug) => ({ slug, name: `Compression test ${slug}` })),
    });
    await cache.delByPrefix('taxonomy:');
    const gz = await http()
      .get('/api/v1/taxonomy/interests')
      .set(...bearer(token))
      .set('Accept-Encoding', 'gzip')
      .expect(200);
    expect(gz.headers['content-encoding']).toBe('gzip');
    expect(gz.headers['vary']).toMatch(/Accept-Encoding/i);
    expect(Array.isArray(gz.body.data)).toBe(true);
    expect(gz.body.data.length).toBeGreaterThanOrEqual(80);
    await prisma.interest.deleteMany({ where: { slug: { in: slugs } } });
    await cache.delByPrefix('taxonomy:');

    const plain = await http().get('/health/live').set('Accept-Encoding', 'gzip').expect(200);
    expect(plain.headers['content-encoding']).toBeUndefined();
  });

  it('serves taxonomy from Redis after the first read and drops it when asked', async () => {
    await cache.delByPrefix('taxonomy:');
    const first = await http()
      .get('/api/v1/taxonomy/disciplines')
      .set(...bearer(token))
      .expect(200);
    const stored = await cache.get<unknown[]>('taxonomy:disciplines');
    expect(stored).not.toBeNull();
    expect(stored).toEqual(first.body.data);
    const second = await http()
      .get('/api/v1/taxonomy/disciplines')
      .set(...bearer(token))
      .expect(200);
    expect(second.body.data).toEqual(first.body.data);
    expect(await cache.delByPrefix('taxonomy:')).toBeGreaterThan(0);
    expect(await cache.get('taxonomy:disciplines')).toBeNull();
  });

  it('caches the personalised Home sections per member for a short time, not the unread count', async () => {
    await cache.delByPrefix('home:');
    const first = await http()
      .get('/api/v1/home')
      .set(...bearer(token))
      .expect(200);
    expect(first.body.data.unavailable).toEqual([]);
    // The unread count is computed on every request.
    await prisma.notification.create({
      data: { userId, type: 'system.test', category: 'SYSTEM', title: 'Hello', body: 'World' },
    });
    const second = await http()
      .get('/api/v1/home')
      .set(...bearer(token))
      .expect(200);
    expect(second.body.data.unreadNotifications).toBe(first.body.data.unreadNotifications + 1);
    expect(second.body.data.recommended).toEqual(first.body.data.recommended);
  });

  it('cleans up upload tickets nobody confirmed, and nothing else (DEC-029)', async () => {
    const media = app.get(MediaService);
    const old = new Date(Date.now() - 30 * 3600 * 1000);
    const mk = (status: 'PENDING_UPLOAD' | 'READY', createdAt: Date, key: string) =>
      prisma.mediaAsset.create({
        data: {
          ownerId: userId,
          kind: 'IMAGE',
          bucket: 'PRIVATE',
          objectKey: `media/cleanup-test/${key}.png`,
          mimeType: 'image/png',
          sizeBytes: 10n,
          status,
          createdAt,
        },
      });
    const stale = await mk('PENDING_UPLOAD', old, 'stale');
    const fresh = await mk('PENDING_UPLOAD', new Date(), 'fresh');
    const ready = await mk('READY', old, 'ready');

    const cleaned = await media.cleanupAbandonedUploads();
    expect(cleaned).toBeGreaterThanOrEqual(1);
    const get = (id: string) => prisma.mediaAsset.findUniqueOrThrow({ where: { id } });
    const s = await get(stale.id);
    const f = await get(fresh.id);
    const r = await get(ready.id);
    expect(s.status).toBe('DELETED');
    expect(s.deletedAt).not.toBeNull();
    expect(f.status).toBe('PENDING_UPLOAD');
    expect(r.status).toBe('READY');
    // Running it again finds nothing more of ours.
    await media.cleanupAbandonedUploads();
    const again = await prisma.mediaAsset.findUniqueOrThrow({ where: { id: stale.id } });
    expect(again.status).toBe('DELETED');
  });
});
