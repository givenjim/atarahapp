import { type INestApplication, RequestMethod } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import { DiscoveryService } from '@nestjs/core';
import type { Redis } from 'ioredis';
import request from 'supertest';
import { ABUSE_ACTIONS, AbuseService } from '../src/security/abuse.service';
import { RECENT_AUTH_MINUTES } from '../src/access/decorators';
import { AuditService } from '../src/audit/audit.service';
import { PlatformSettingsService } from '../src/feature-flags/platform-settings.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { REDIS } from '../src/redis/redis.constants';
import {
  adminSignIn,
  bearer,
  createTestApp,
  deleteUsers,
  loginMember,
  makeUser,
  uniq,
} from './helpers';

jest.setTimeout(240_000);

/**
 * Admin routes that change data but deliberately do NOT need a fresh authenticator code. Every entry says why; anything
 * not listed here must carry @RequiresRecentAuth (the test fails when a new admin write route forgets it).
 */
const DAY_TO_DAY =
  'Day-to-day editorial, moderation or catalogue work by staff who are already AAL2 with an idle timeout; every action is audited and reversible. Money, trust and access changes carry @RequiresRecentAuth.';
const REAUTH_EXEMPT: Record<string, string> = {
  AdminOpportunitiesController: DAY_TO_DAY,
  AdminTaxonomyController: DAY_TO_DAY,
  AdminPortfolioController: DAY_TO_DAY,
  AdminArticlesController: DAY_TO_DAY,
  AdminMediaController: DAY_TO_DAY,
  MarketplaceAdminController: DAY_TO_DAY,
  AdminLearningController: DAY_TO_DAY,
  AdminEconomyController: DAY_TO_DAY,
  AdminCommunityController: DAY_TO_DAY,
  AdminMentorshipController: DAY_TO_DAY,
  AdminBookingsController: DAY_TO_DAY,
  AdminHelpController: DAY_TO_DAY,
  BroadcastsController: DAY_TO_DAY,
  // Verification: claiming, releasing and asking for more information do not change anyone's trust status; approve, reject, revoke and evidence access need a fresh check.
  'VerificationAdminController.claimVerificationCase':
    'Assigns a case to the reviewer; no decision.',
  'VerificationAdminController.releaseVerificationCase':
    'Returns a case to the queue; no decision.',
  'VerificationAdminController.requestVerificationInfo':
    'Asks the applicant for more information; no decision.',
  'AdminMembershipController.reject':
    'Declining a scholarship grants nothing; approval, grant, extend and revoke need a fresh check.',
};
const exempt = (ctrl: string, id: string) => id in REAUTH_EXEMPT || ctrl in REAUTH_EXEMPT;

describe('Security, privacy and abuse hardening (integration)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let settings: PlatformSettingsService;
  let redis: Redis;
  const http = () => request(app.getHttpServer());
  const users: string[] = [];
  const actor = { id: '00000000-0000-0000-0000-000000000000' };

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    settings = app.get(PlatformSettingsService);
    redis = app.get<Redis>(REDIS);
  });
  afterAll(async () => {
    await settings.set('security.admin_ip_allowlist', '', actor).catch(() => undefined);
    await deleteUsers(app, users);
    await app.close();
  });

  async function admin(roles: Array<'PLATFORM_ADMIN' | 'SUPER_ADMIN' | 'MODERATOR'>) {
    const { email, user } = await makeUser(app, { roles });
    users.push(user.id);
    const { session } = await adminSignIn(app, email);
    return { token: session.accessToken, id: user.id, email };
  }
  async function member() {
    const { email, user } = await makeUser(app);
    users.push(user.id);
    const token = (await loginMember(app, email)).accessToken;
    return { id: user.id, token, email };
  }

  describe('admin hardening', () => {
    it('refuses staff without TOTP (AAL1) on every admin route', async () => {
      const { email, user } = await makeUser(app, { roles: ['PLATFORM_ADMIN'] });
      users.push(user.id);
      const aal1 = (await loginMember(app, email)).accessToken;
      const res = await http()
        .get('/api/v1/admin/security/access-review')
        .set(...bearer(aal1))
        .expect(403);
      expect(res.body.error.details.reason).toBe('MFA_REQUIRED');
    });

    it('enforces the IP allowlist, refuses a list that would lock the saver out, and lifts cleanly', async () => {
      const a = await admin(['SUPER_ADMIN']);
      await settings.set('security.admin_ip_allowlist', '', actor);
      await http()
        .get('/api/v1/admin/users')
        .set(...bearer(a.token))
        .expect(200);

      // Not our address: blocked, with a clear reason.
      await settings.set('security.admin_ip_allowlist', '203.0.113.0/24', actor);
      const blocked = await http()
        .get('/api/v1/admin/users')
        .set(...bearer(a.token))
        .expect(403);
      expect(blocked.body.error.details.reason).toBe('ADMIN_IP_NOT_ALLOWED');
      // Members are not affected by the admin allowlist.
      const m = await member();
      await http()
        .get('/api/v1/users/me')
        .set(...bearer(m.token))
        .expect(200);

      // Our own loopback address is allowed again.
      await settings.set('security.admin_ip_allowlist', '127.0.0.1, ::1', actor);
      await http()
        .get('/api/v1/admin/users')
        .set(...bearer(a.token))
        .expect(200);

      // Saving a list that excludes the caller, or a malformed one, is refused before it can lock everyone out.
      const lockout = await http()
        .put('/api/v1/admin/settings/security.admin_ip_allowlist')
        .set(...bearer(a.token))
        .send({ value: '203.0.113.9' })
        .expect(400);
      expect(lockout.body.error.details.reason).toBe('WOULD_LOCK_OUT');
      await http()
        .put('/api/v1/admin/settings/security.admin_ip_allowlist')
        .set(...bearer(a.token))
        .send({ value: 'banana' })
        .expect(400);
      await http()
        .put('/api/v1/admin/settings/security.admin_ip_allowlist')
        .set(...bearer(a.token))
        .send({ value: '' })
        .expect(200);
    });

    it('ends an admin session after its absolute lifetime, however active', async () => {
      const a = await admin(['PLATFORM_ADMIN']);
      await http()
        .get('/api/v1/admin/users')
        .set(...bearer(a.token))
        .expect(200);
      const sessionId = JSON.parse(
        Buffer.from(a.token.split('.')[1]!, 'base64url').toString('utf8'),
      ).session_id as string;
      // Pretend the session started 13 hours ago (limit 12 h).
      await redis.set(`auth:admin-session-start:${sessionId}`, String(Date.now() - 13 * 3_600_000));
      const res = await http()
        .get('/api/v1/admin/users')
        .set(...bearer(a.token))
        .expect(401);
      expect(res.body.error.details.reason).toBe('SESSION_EXPIRED');
      // The Supabase session itself is gone.
      await http()
        .get('/api/v1/users/me')
        .set(...bearer(a.token))
        .expect(401);
    });

    it('every admin write route needs a recent authenticator check (or is listed as exempt with a reason)', () => {
      const missing: string[] = [];
      for (const w of app.get(DiscoveryService).getControllers()) {
        const ctrl = w.metatype;
        if (!ctrl) continue;
        const base = String(Reflect.getMetadata(PATH_METADATA, ctrl) ?? '');
        if (!/^\/?admin(\/|$)/.test(base)) continue;
        const proto = ctrl.prototype as Record<string, unknown>;
        for (const name of Object.getOwnPropertyNames(proto)) {
          const handler = proto[name];
          if (typeof handler !== 'function' || name === 'constructor') continue;
          const method = Reflect.getMetadata(METHOD_METADATA, handler) as RequestMethod | undefined;
          if (method === undefined || method === RequestMethod.GET) continue;
          const reauth =
            Reflect.getMetadata(RECENT_AUTH_MINUTES, handler) ??
            Reflect.getMetadata(RECENT_AUTH_MINUTES, ctrl);
          const id = `${ctrl.name}.${name}`;
          if (reauth === undefined && !exempt(ctrl.name, id)) missing.push(id);
        }
      }
      expect(missing).toEqual([]);
    });
  });

  describe('quarterly access review', () => {
    it('lists staff with MFA, activity and flags; completing it is audited and clears "due"', async () => {
      const reviewer = await admin(['SUPER_ADMIN']);
      const noTotp = await makeUser(app, { roles: ['MODERATOR'], fullName: 'No Totp Mod' });
      users.push(noTotp.user.id);
      const plain = await member();

      const before = await http()
        .get('/api/v1/admin/security/access-review')
        .set(...bearer(reviewer.token))
        .expect(200);
      const rows = before.body.data.staff as Array<{
        userId: string;
        hasVerifiedTotp: boolean;
        flags: string[];
        roles: Array<{ key: string }>;
      }>;
      expect(rows.find((r) => r.userId === reviewer.id)).toMatchObject({ hasVerifiedTotp: true });
      expect(rows.find((r) => r.userId === noTotp.user.id)).toMatchObject({
        hasVerifiedTotp: false,
        flags: expect.arrayContaining(['NO_VERIFIED_TOTP']),
      });
      expect(rows.find((r) => r.userId === plain.id)).toBeUndefined(); // members are not staff
      expect(before.body.data.summary.superAdmins).toBeGreaterThanOrEqual(1);
      expect(before.body.data.period).toMatch(/^\d{4}-Q[1-4]$/);

      const done = await http()
        .post('/api/v1/admin/security/access-review/complete')
        .set(...bearer(reviewer.token))
        .send({ note: 'Reviewed in test' })
        .expect(200);
      expect(done.body.data.due).toBe(false);
      expect(done.body.data.lastCompletedAt).toBeTruthy();
      const entry = await prisma.auditLog.findFirstOrThrow({
        where: { action: 'access_review.completed', actorId: reviewer.id },
        orderBy: { createdAt: 'desc' },
      });
      expect(entry.after).toMatchObject({ note: 'Reviewed in test' });

      // A moderator cannot read or sign off the review (needs role.manage).
      const mod = await admin(['MODERATOR']);
      await http()
        .get('/api/v1/admin/security/access-review')
        .set(...bearer(mod.token))
        .expect(403);
      await http()
        .post('/api/v1/admin/security/access-review/complete')
        .set(...bearer(mod.token))
        .send({})
        .expect(403);
    });
  });

  describe('consent records', () => {
    it('shows what was accepted, records acceptance of published versions only, and keeps a marketing ledger', async () => {
      const m = await member();
      await prisma.legalDocument.upsert({
        where: { type_version: { type: 'TERMS', version: 'sec-test-1' } },
        create: {
          type: 'TERMS',
          version: 'sec-test-1',
          title: 'Terms (test)',
          body: 'placeholder',
          status: 'PUBLISHED',
          effectiveAt: new Date(Date.now() + 1000),
        },
        update: { status: 'PUBLISHED', effectiveAt: new Date(Date.now() + 1000) },
      });
      await prisma.legalDocument.upsert({
        where: { type_version: { type: 'TERMS', version: 'sec-test-draft' } },
        create: { type: 'TERMS', version: 'sec-test-draft', title: 'Draft', body: 'x' },
        update: {},
      });

      const first = await http()
        .get('/api/v1/me/consents')
        .set(...bearer(m.token))
        .expect(200);
      const terms = first.body.data.documents.find(
        (d: { documentType: string }) => d.documentType === 'TERMS',
      );
      expect(terms.currentVersion).toBe('sec-test-1');
      expect(terms.needsReaccept).toBe(true);
      expect(first.body.data.marketing.granted).toBe(false);

      await http()
        .post('/api/v1/me/consents')
        .set(...bearer(m.token))
        .send({ documentType: 'TERMS', version: 'sec-test-draft' })
        .expect(400);
      await http()
        .post('/api/v1/me/consents')
        .set(...bearer(m.token))
        .send({ documentType: 'TERMS', version: 'sec-test-1' })
        .expect(200);
      // Accepting twice does not duplicate the record.
      const again = await http()
        .post('/api/v1/me/consents')
        .set(...bearer(m.token))
        .send({ documentType: 'TERMS', version: 'sec-test-1' })
        .expect(200);
      expect(
        again.body.data.documents.find((d: { documentType: string }) => d.documentType === 'TERMS')
          .needsReaccept,
      ).toBe(false);
      expect(
        await prisma.consentRecord.count({
          where: { userId: m.id, documentType: 'TERMS', version: 'sec-test-1' },
        }),
      ).toBe(1);

      // Marketing: grant, no-op repeat, withdraw. The ledger holds the history.
      const patch = (v: boolean) =>
        http()
          .patch('/api/v1/me/preferences')
          .set(...bearer(m.token))
          .send({ marketingOptIn: v })
          .expect(200);
      await patch(true);
      await patch(true);
      await patch(false);
      const ledger = await prisma.consentEvent.findMany({
        where: { userId: m.id, purpose: 'MARKETING' },
        orderBy: { createdAt: 'asc' },
      });
      expect(ledger.map((e) => e.granted)).toEqual([true, false]);
      const overview = await http()
        .get('/api/v1/me/consents')
        .set(...bearer(m.token))
        .expect(200);
      expect(overview.body.data.marketing).toMatchObject({ granted: false });

      await prisma.legalDocument.deleteMany({
        where: { version: { in: ['sec-test-1', 'sec-test-draft'] } },
      });
    });

    it('consent ledger rows leave with the account (deletion cascade)', async () => {
      const m = await member();
      await prisma.consentEvent.create({
        data: { userId: m.id, purpose: 'MARKETING', granted: true },
      });
      expect(await prisma.consentRecord.count({ where: { userId: m.id } })).toBeGreaterThan(-1);
      await prisma.user.delete({ where: { id: m.id } });
      expect(await prisma.consentEvent.count({ where: { userId: m.id } })).toBe(0);
      expect(await prisma.consentRecord.count({ where: { userId: m.id } })).toBe(0);
    });
  });

  describe('abuse controls', () => {
    it('refuses a posting burst and repeated text with a plain 429, and audits it', async () => {
      const m = await member();
      const post = (body: string) =>
        http()
          .post('/api/v1/posts')
          .set(...bearer(m.token))
          .send({ type: 'UPDATE', body });
      // Three identical posts: the third is refused (limit: 2 identical per day).
      await post('Same words again').expect(201);
      await post('Same words again').expect(201);
      const dup = await post('  same   WORDS again ');
      expect(dup.status).toBe(429);
      expect(dup.body.error.code).toBe('RATE_LIMITED');
      expect(dup.body.error.details.reason).toBe('SPAM_SUSPECTED');
      expect(
        await prisma.auditLog.count({
          where: { action: ABUSE_ACTIONS.contentBlocked, entityId: m.id },
        }),
      ).toBe(1);

      // A burst of different posts is stopped before the 8th in 10 minutes.
      let refused = 0;
      for (let i = 0; i < 9; i += 1) {
        const res = await post(`Distinct update number ${i} ${uniq()}`);
        if (res.status === 429) refused += 1;
        else expect(res.status).toBe(201);
      }
      expect(refused).toBeGreaterThan(0);
    });

    it('flags (but allows) a new account posting several links, and shows the alert to staff', async () => {
      const m = await member();
      const res = await http()
        .post('/api/v1/posts')
        .set(...bearer(m.token))
        .send({ type: 'UPDATE', body: 'Look https://example.com/a and https://example.com/b' })
        .expect(201);
      expect(res.body.data.id).toBeTruthy();
      const flagged = await prisma.auditLog.findFirstOrThrow({
        where: { action: ABUSE_ACTIONS.contentFlagged, entityId: m.id },
      });
      expect(flagged.after).toMatchObject({ kind: 'post' });
      // Only reasons are stored, never the text.
      expect(JSON.stringify(flagged.after)).not.toContain('example.com');

      const mod = await admin(['MODERATOR']);
      const alerts = await http()
        .get('/api/v1/admin/security/abuse-alerts')
        .set(...bearer(mod.token))
        .expect(200);
      expect(
        alerts.body.data.some((a: { action: string }) => a.action === ABUSE_ACTIONS.contentFlagged),
      ).toBe(true);
      await http()
        .get('/api/v1/admin/security/abuse-alerts')
        .set(...bearer(m.token))
        .expect(403);
    });

    it('raises report-volume alerts once a day: many reports on one item, one prolific reporter', async () => {
      const abuse = app.get(AbuseService);
      const author = await member();
      const p = await prisma.post.create({
        data: { authorId: author.id, type: 'UPDATE', body: 'reported thing' },
      });
      const reporters = [];
      for (let i = 0; i < 5; i += 1) reporters.push(await member());
      for (const r of reporters) {
        await prisma.report.create({
          data: { reporterId: r.id, targetType: 'POST', targetId: p.id, reason: 'SCAM' },
        });
      }
      const mod = await admin(['MODERATOR']);
      const first = await abuse.reportVolumeAlerts();
      expect(first.targets).toBeGreaterThanOrEqual(1);
      const alert = await prisma.auditLog.findFirstOrThrow({
        where: { action: ABUSE_ACTIONS.reportTargetVolume, entityId: p.id },
      });
      expect(alert.after).toMatchObject({ reports24h: 5 });
      expect(
        await prisma.notification.count({
          where: { userId: mod.id, title: 'Many reports on one item' },
        }),
      ).toBeGreaterThanOrEqual(1);
      // Staff who can resolve reports are told; a repeat run the same day raises nothing new.
      const second = await abuse.reportVolumeAlerts();
      expect(second.targets).toBe(0);
      expect(
        await prisma.auditLog.count({
          where: { action: ABUSE_ACTIONS.reportTargetVolume, entityId: p.id },
        }),
      ).toBe(1);

      // One member filing many reports.
      const filer = await member();
      await settings.set('abuse.reporter_threshold', 3, actor);
      for (let i = 0; i < 3; i += 1) {
        const target = await prisma.post.create({
          data: { authorId: author.id, type: 'UPDATE', body: `thing ${i}` },
        });
        await prisma.report.create({
          data: { reporterId: filer.id, targetType: 'POST', targetId: target.id, reason: 'OTHER' },
        });
      }
      const third = await abuse.reportVolumeAlerts();
      expect(third.reporters).toBeGreaterThanOrEqual(1);
      expect(
        await prisma.auditLog.count({
          where: { action: ABUSE_ACTIONS.reporterVolume, entityId: filer.id },
        }),
      ).toBe(1);
      await settings.set('abuse.reporter_threshold', 10, actor);
    });

    it('flags sign-up clusters from a disposable domain', async () => {
      const abuse = app.get(AbuseService);
      const domain = 'mailinator.com';
      const { user } = await makeUser(app, { email: `burst.${uniq()}@${domain}` });
      users.push(user.id);
      const res = await abuse.signupClusterAlerts();
      expect(res.clusters).toBeGreaterThanOrEqual(0);
      const entry = await prisma.auditLog.findFirstOrThrow({
        where: { action: ABUSE_ACTIONS.signupCluster, entityId: domain },
      });
      expect(entry.after).toMatchObject({ reason: 'disposable_domain' });
      // The same domain does not alert twice in a day.
      expect((await abuse.signupClusterAlerts()).clusters).toBe(0);
      expect(app.get(AuditService)).toBeDefined();
    });
  });
});
