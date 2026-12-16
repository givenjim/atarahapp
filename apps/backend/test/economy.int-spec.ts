import { type INestApplication } from '@nestjs/common';
import request from 'supertest';
import { EconomyStatsService } from '../src/economy/economy-stats.service';
import { PrismaService } from '../src/prisma/prisma.service';
import {
  adminSignIn,
  bearer,
  createTestApp,
  deleteUsers,
  loginMember,
  makeUser,
  uniq,
} from './helpers';

jest.setTimeout(180_000);

describe('Creative economy layer (integration)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let stats: EconomyStatsService;
  const http = () => request(app.getHttpServer());
  const users: string[] = [];
  const orgIds: string[] = [];

  const as = (token: string) => ({
    get: (p: string, query: object = {}) =>
      http()
        .get(`/api/v1${p}`)
        .query(query)
        .set(...bearer(token)),
    post: (p: string, b: object = {}) =>
      http()
        .post(`/api/v1${p}`)
        .send(b)
        .set(...bearer(token)),
    patch: (p: string, b: object = {}) =>
      http()
        .patch(`/api/v1${p}`)
        .send(b)
        .set(...bearer(token)),
    del: (p: string, b: object = {}) =>
      http()
        .delete(`/api/v1${p}`)
        .send(b)
        .set(...bearer(token)),
  });

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    stats = app.get(EconomyStatsService);
  });
  afterAll(async () => {
    await prisma.creativeOrganisation.deleteMany({ where: { id: { in: orgIds } } });
    await deleteUsers(app, users);
    await app.close();
  });

  const county = (code: string) => prisma.county.findFirstOrThrow({ where: { code } });

  async function member(
    countyId: string | null,
    over: {
      visibility?: 'PUBLIC' | 'MEMBERS' | 'PRIVATE';
      disciplineIds?: string[];
      onboarded?: boolean;
    } = {},
  ) {
    const { user, email } = await makeUser(app, { fullName: `Eco ${uniq()}` });
    users.push(user.id);
    const profile = await prisma.creativeProfile.create({
      data: {
        userId: user.id,
        displayName: `Eco ${uniq()}`,
        handle: `eco_${uniq().replace(/-/g, '_')}`,
        countyId,
        locationVisibility: over.visibility ?? 'MEMBERS',
        onboardingCompletedAt: over.onboarded === false ? null : new Date(),
      },
    });
    for (const disciplineId of over.disciplineIds ?? []) {
      await prisma.creativeDiscipline.create({ data: { profileId: profile.id, disciplineId } });
    }
    return {
      id: user.id,
      email,
      profileId: profile.id,
      handle: profile.handle!,
      token: (await loginMember(app, email)).accessToken,
    };
  }

  async function staff() {
    const { user, email } = await makeUser(app, {
      roles: ['CONTENT_ADMIN'],
      fullName: `Staff ${uniq()}`,
    });
    users.push(user.id);
    const { session } = await adminSignIn(app, email);
    return { id: user.id, token: session.accessToken };
  }

  const rawStat = (countyId: string) =>
    prisma.countyEcosystemStat.findUniqueOrThrow({ where: { countyId } });

  describe('aggregation and privacy', () => {
    it('counts only members whose location is not private, with an active finished account', async () => {
      const lamu = await county('LMU');
      await stats.refresh();
      const base = (await rawStat(lamu.id)).creativesCount;
      const [d1, d2] = await prisma.discipline.findMany({ take: 2, orderBy: { slug: 'asc' } });
      await member(lamu.id, { visibility: 'MEMBERS', disciplineIds: [d1!.id] });
      await member(lamu.id, { visibility: 'PUBLIC', disciplineIds: [d1!.id, d2!.id] });
      await member(lamu.id, { visibility: 'PRIVATE', disciplineIds: [d1!.id] });
      await member(lamu.id, { onboarded: false });
      await member(null);
      const gone = await member(lamu.id);
      await prisma.user.update({ where: { id: gone.id }, data: { status: 'SUSPENDED' } });

      await stats.refresh();
      const after = await rawStat(lamu.id);
      expect(after.creativesCount - base).toBe(2);
      const disc = after.disciplines as unknown as Array<{ disciplineId: string; count: number }>;
      expect(disc.find((d) => d.disciplineId === d1!.id)!.count).toBeGreaterThanOrEqual(2);
      expect(disc.find((d) => d.disciplineId === d2!.id)!.count).toBeGreaterThanOrEqual(1);
    });

    it('shows "Fewer than 5" for a county with 1 to 4 creatives and never leaks the number', async () => {
      const nyamira = await county('NYM');
      await stats.refresh();
      const base = (await rawStat(nyamira.id)).creativesCount;
      expect(base).toBe(0); // the suite starts from a database with no other members in this county
      const viewer = await member(null);
      for (let i = 0; i < 3; i += 1) await member(nyamira.id);
      await stats.refresh();
      expect((await rawStat(nyamira.id)).creativesCount).toBe(3);

      const overview = await as(viewer.token).get('/economy').expect(200);
      const row = overview.body.data.counties.find((c: { code: string }) => c.code === 'NYM');
      expect(row.creatives).toEqual({ count: null, label: 'Fewer than 5', suppressed: true });

      const detail = await as(viewer.token).get('/economy/counties/NYM').expect(200);
      expect(detail.body.data.creatives.suppressed).toBe(true);
      expect(JSON.stringify(detail.body.data)).not.toMatch(/"count":[1-4]\b/);

      for (let i = 0; i < 2; i += 1) await member(nyamira.id);
      await stats.refresh();
      const again = await as(viewer.token).get('/economy/counties/NYM').expect(200);
      expect(again.body.data.creatives).toEqual({ count: 5, label: '5', suppressed: false });
    });

    it('returns the overview totals and all 47 counties with codes', async () => {
      const viewer = await member(null);
      const res = await as(viewer.token).get('/economy').expect(200);
      expect(res.body.data.country).toEqual({ code: 'KE', name: 'Kenya' });
      expect(res.body.data.countiesCount).toBe(47);
      expect(res.body.data.counties).toHaveLength(47);
      expect(res.body.data.counties[0]).toMatchObject({ code: 'MSA', number: 1 });
      expect(res.body.data.computedAt).not.toBeNull();
    });

    it('requires sign-in and an unknown county is a 404', async () => {
      await http().get('/api/v1/economy').expect(401);
      const viewer = await member(null);
      await as(viewer.token).get('/economy/counties/ZZZ').expect(404);
    });
  });

  describe('organisations', () => {
    it('keeps drafts out of member views and publishes only on staff action', async () => {
      const admin = await staff();
      const viewer = await member(null);
      const nairobi = await county('NBI');
      const created = await as(admin.token)
        .post('/admin/economy/organisations', {
          name: `Alliance ${uniq()}`,
          type: 'CREATIVE_SPACE',
          countyId: nairobi.id,
          website: 'https://alliance.example.org/about',
        })
        .expect(201);
      const org = created.body.data;
      orgIds.push(org.id);
      expect(org.status).toBe('DRAFT');
      expect(org.websiteDomain).toBe('alliance.example.org');
      await as(viewer.token).get(`/economy/organisations/${org.id}`).expect(404);

      await as(admin.token).post(`/admin/economy/organisations/${org.id}/publish`).expect(200);
      const seen = await as(viewer.token).get(`/economy/organisations/${org.id}`).expect(200);
      expect(seen.body.data).toMatchObject({
        name: org.name,
        websiteDomain: 'alliance.example.org',
        typeLabel: 'Creative space',
      });
      const nbi = await as(viewer.token).get('/economy/counties/NBI').expect(200);
      expect(nbi.body.data.organisations.map((o: { id: string }) => o.id)).toContain(org.id);

      const audit = await prisma.auditLog.findMany({
        where: { entityId: org.id, action: { startsWith: 'economy.organisation' } },
      });
      expect(audit.map((a) => a.action).sort()).toEqual([
        'economy.organisation.create',
        'economy.organisation.publish',
      ]);

      await as(admin.token).post(`/admin/economy/organisations/${org.id}/archive`).expect(200);
      await as(viewer.token).get(`/economy/organisations/${org.id}`).expect(404);
    });

    it('refuses to publish without a county and refuses non-https websites', async () => {
      const admin = await staff();
      const noCounty = await as(admin.token)
        .post('/admin/economy/organisations', { name: `NoCounty ${uniq()}`, type: 'NGO' })
        .expect(201);
      orgIds.push(noCounty.body.data.id);
      await as(admin.token)
        .post(`/admin/economy/organisations/${noCounty.body.data.id}/publish`)
        .expect(409);
      await as(admin.token)
        .post('/admin/economy/organisations', {
          name: `Http ${uniq()}`,
          type: 'NGO',
          website: 'http://plain.example.org',
        })
        .expect(400);
    });

    it('imports a CSV as drafts only, skips duplicates and reports bad rows by line', async () => {
      const admin = await staff();
      const name = `Imported ${uniq()}`;
      const csv = [
        'name,type,county,town,website,description',
        `${name},festival,Kisumu,Kisumu town,https://fest.example.org,A yearly festival`,
        'X,festival,Kisumu,,,',
        `Bad County ${uniq()},studio,Atlantis,,,`,
        `Bad Url ${uniq()},studio,Kisumu,,ftp://nope,`,
      ].join('\n');
      const preview = await as(admin.token)
        .post('/admin/economy/organisations/import/preview', { csv })
        .expect(200);
      expect(preview.body.data.validCount).toBe(1);
      expect(preview.body.data.issues.map((i: { line: number }) => i.line).sort()).toEqual([
        3, 4, 5,
      ]);

      const commit = await as(admin.token)
        .post('/admin/economy/organisations/import', { csv })
        .expect(200);
      expect(commit.body.data.created).toBe(1);
      const row = await prisma.creativeOrganisation.findFirstOrThrow({ where: { name } });
      orgIds.push(row.id);
      expect(row.status).toBe('DRAFT');
      expect(row.importedAt).not.toBeNull();

      const again = await as(admin.token)
        .post('/admin/economy/organisations/import', { csv })
        .expect(200);
      expect(again.body.data.created).toBe(0);
      expect(again.body.data.skipped).toBe(1);
    });

    it('is closed to members and to staff without the permission', async () => {
      const viewer = await member(null);
      await as(viewer.token).get('/admin/economy/organisations').expect(403);
      await as(viewer.token).post('/admin/economy/stats/refresh').expect(403);
    });
  });

  describe('rising talent', () => {
    it('needs a reason, shows picks on the county page only when the member shows their county, and can be ended', async () => {
      const admin = await staff();
      const viewer = await member(null);
      const kisumu = await county('KSM');
      const shown = await member(kisumu.id, { visibility: 'MEMBERS' });
      const hidden = await member(kisumu.id, { visibility: 'PRIVATE' });

      await as(admin.token)
        .post('/admin/economy/rising-talent', { handle: shown.handle, reason: 'short' })
        .expect(400);
      const pick = await as(admin.token)
        .post('/admin/economy/rising-talent', {
          handle: shown.handle,
          reason: 'Three public mural commissions this year.',
        })
        .expect(201);
      await as(admin.token)
        .post('/admin/economy/rising-talent', {
          handle: hidden.handle,
          reason: 'Won a regional film residency.',
        })
        .expect(201);
      await as(admin.token)
        .post('/admin/economy/rising-talent', {
          handle: shown.handle,
          reason: 'Duplicate pick for the same member.',
        })
        .expect(409);

      const page = await as(viewer.token).get('/economy/counties/KSM').expect(200);
      const handles = page.body.data.risingTalent.map((c: { handle: string }) => c.handle);
      expect(handles).toContain(shown.handle);
      expect(handles).not.toContain(hidden.handle);
      expect(
        page.body.data.risingTalent.find((c: { handle: string }) => c.handle === shown.handle)
          .reason,
      ).toBe('Three public mural commissions this year.');

      // The national list still shows the hidden-county member, but the card never carries the county.
      const all = await as(viewer.token).get('/economy/rising-talent').expect(200);
      const hiddenCard = all.body.data.find((c: { handle: string }) => c.handle === hidden.handle);
      expect(hiddenCard.location).toBeNull();

      await as(admin.token)
        .del(`/admin/economy/rising-talent/${pick.body.data.id}`, { reason: 'Moved on' })
        .expect(200);
      const after = await as(viewer.token)
        .get('/economy/rising-talent', { county: 'KSM' })
        .expect(200);
      expect(after.body.data.map((c: { handle: string }) => c.handle)).not.toContain(shown.handle);
      const audit = await prisma.auditLog.findMany({ where: { entityId: pick.body.data.id } });
      expect(audit.map((a) => a.action).sort()).toEqual([
        'economy.rising_talent.add',
        'economy.rising_talent.end',
      ]);
    });
  });

  describe('stats refresh and data quality', () => {
    it('queues a refresh, audits it and reports data quality', async () => {
      const admin = await staff();
      await as(admin.token).post('/admin/economy/stats/refresh').expect(202);
      const status = await as(admin.token).get('/admin/economy/stats').expect(200);
      expect(status.body.data.countiesTotal).toBe(47);
      const report = await as(admin.token).get('/admin/economy/data-quality').expect(200);
      const keys = report.body.data.checks.map((c: { key: string }) => c.key);
      expect(keys).toEqual(
        expect.arrayContaining([
          'no_county',
          'no_website',
          'duplicates',
          'counties_no_orgs',
          'stale_stats',
          'ineligible_picks',
        ]),
      );
      const audit = await prisma.auditLog.count({
        where: { action: 'economy.stats.refresh', actorId: admin.id },
      });
      expect(audit).toBe(1);
    });
  });
});
