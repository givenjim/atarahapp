import { type INestApplication } from '@nestjs/common';
import request from 'supertest';
import { handleProblem } from '../src/creative/handle';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp, deleteUsers, makeUser, uniq } from './helpers';

jest.setTimeout(120_000);

/** The public-web endpoints (P3-M4): signed out, PUBLIC data only. */
describe('Public web endpoints (integration)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const http = () => request(app.getHttpServer());
  const users: string[] = [];
  const created = { providers: [] as string[], opportunities: [] as string[] };

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });
  afterAll(async () => {
    await prisma.opportunity.deleteMany({ where: { id: { in: created.opportunities } } });
    await prisma.opportunityProvider.deleteMany({ where: { id: { in: created.providers } } });
    await deleteUsers(app, users);
    await app.close();
  });

  async function opportunity(o: { isPublic: boolean; status: 'PUBLISHED' | 'DRAFT'; title: string }) {
    const prov = await prisma.opportunityProvider.create({ data: { name: `PW ${uniq()}` } });
    created.providers.push(prov.id);
    const row = await prisma.opportunity.create({
      data: {
        providerId: prov.id,
        slug: `pw-${uniq()}`,
        type: 'GRANT',
        title: o.title,
        summary: 'A listing used by the public web test only.',
        status: o.status,
        isPublic: o.isPublic,
        publishedAt: o.status === 'PUBLISHED' ? new Date() : null,
        applicationUrl: 'https://example.org/apply',
        applicationDomain: 'example.org',
      },
    });
    created.opportunities.push(row.id);
    return row;
  }

  async function creative(o: { completion: number; bioVisibility?: 'PUBLIC' | 'MEMBERS' }) {
    const { user } = await makeUser(app, { fullName: `Pat ${uniq()}` });
    users.push(user.id);
    const profile = await prisma.creativeProfile.create({
      data: {
        userId: user.id,
        handle: `pw_${uniq()}`.replace(/-/g, '_'),
        displayName: 'Pat Public',
        headline: 'Sculptor',
        onboardingStep: 'DONE',
        onboardingCompletedAt: new Date(),
        completionPercent: o.completion,
      },
    });
    if (o.bioVisibility) {
      await prisma.profileSectionVisibility.create({
        data: { profileId: profile.id, section: 'BIO', visibility: o.bioVisibility },
      });
    }
    return profile;
  }

  it('lists only PUBLISHED opportunities the admin marked public, signed out', async () => {
    const pub = await opportunity({ isPublic: true, status: 'PUBLISHED', title: 'Public grant' });
    const hidden = await opportunity({ isPublic: false, status: 'PUBLISHED', title: 'Members grant' });
    const draft = await opportunity({ isPublic: true, status: 'DRAFT', title: 'Public draft' });

    const list = await http().get('/api/v1/public-web/opportunities').query({ limit: 100 });
    expect(list.status).toBe(200);
    const slugs = (list.body.data as Array<{ slug: string }>).map((o) => o.slug);
    expect(slugs).toContain(pub.slug);
    expect(slugs).not.toContain(hidden.slug);
    expect(slugs).not.toContain(draft.slug);
    // Signed-out cards carry no member state.
    expect(list.body.data[0]).not.toHaveProperty('saved');
    expect(list.body.data[0]).not.toHaveProperty('tracking');

    expect((await http().get(`/api/v1/public-web/opportunities/${pub.slug}`)).status).toBe(200);
    expect((await http().get(`/api/v1/public-web/opportunities/${hidden.slug}`)).status).toBe(404);
    expect((await http().get(`/api/v1/public-web/opportunities/${draft.slug}`)).status).toBe(404);
  });

  it('lists creatives only when complete enough, active and the bio is public', async () => {
    const listed = await creative({ completion: 80 });
    const thin = await creative({ completion: 20 });
    const bioHidden = await creative({ completion: 80, bioVisibility: 'MEMBERS' });

    const res = await http().get('/api/v1/public-web/creatives').query({ limit: 1000 });
    expect(res.status).toBe(200);
    const handles = (res.body.data as Array<{ handle: string }>).map((c) => c.handle);
    expect(handles).toContain(listed.handle);
    expect(handles).not.toContain(thin.handle);
    expect(handles).not.toContain(bioHidden.handle);
    // Only name-level fields: no email, phone or bio.
    expect(Object.keys(res.body.data[0]).sort()).toEqual(
      ['avatarUrl', 'discipline', 'displayName', 'handle', 'headline', 'updatedAt'].sort(),
    );

    const sm = await http().get('/api/v1/public-web/sitemap');
    expect(sm.status).toBe(200);
    expect((sm.body.data.creatives as Array<{ handle: string }>).map((c) => c.handle)).toContain(
      listed.handle,
    );
  });

  it('serves the Pro price and article categories without signing in', async () => {
    const pro = await http().get('/api/v1/public-web/pro');
    expect(pro.status).toBe(200);
    expect(pro.body.data.priceLabel).toMatch(/KES .*\/month/);
    expect((await http().get('/api/v1/public-web/article-categories')).status).toBe(200);
  });

  it('answers 404 for every shared CV link that does not exist', async () => {
    const res = await http().get('/api/v1/public-web/cv/nobody_here/not-a-real-token');
    expect(res.status).toBe(404);
    expect(res.headers['cache-control']).toBe('no-store');
  });

  it('reserves the web fixed routes as handles', () => {
    for (const word of ['articles', 'account', 'join', 'cookies', 'sitemap', 'rss']) {
      expect(handleProblem(word)).toBe('RESERVED');
    }
    expect(handleProblem('nia_wairimu')).toBeNull();
  });
});
