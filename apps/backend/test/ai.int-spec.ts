import { type INestApplication } from '@nestjs/common';
import request from 'supertest';
import { IntelligenceService } from '../src/intelligence/intelligence.service';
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

jest.setTimeout(240_000);

const PRIVATE_SKILL = 'PrivateSkillZed';
const PHONE = '+254 712 000 111';

describe('AI foundation (integration)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let ai: IntelligenceService;
  const users: string[] = [];
  const http = () => request(app.getHttpServer());
  let admin: string;
  let member: { id: string; token: string; profileId: string };
  let other: { id: string; profileId: string };

  const setFlag = (key: string, enabled: boolean) =>
    http()
      .patch(`/api/v1/admin/ai/flags/${key}`)
      .set(...bearer(admin))
      .send({ enabled });

  async function profileFor(userId: string, name: string) {
    return prisma.creativeProfile.create({
      data: {
        userId,
        displayName: name,
        headline: 'Photographer',
        bio: `Studio line. Call me on ${PHONE} or mail me@example.com`,
      },
    });
  }

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    ai = app.get(IntelligenceService);
    const a = await makeUser(app, { roles: ['PLATFORM_ADMIN'], fullName: `Ai Admin ${uniq()}` });
    users.push(a.user.id);
    admin = (await adminSignIn(app, a.email)).session.accessToken;
    const m = await makeUser(app, { fullName: 'Amani Otieno' });
    users.push(m.user.id);
    const p = await profileFor(m.user.id, 'Amani Otieno');
    member = {
      id: m.user.id,
      token: (await loginMember(app, m.email)).accessToken,
      profileId: p.id,
    };
    const o = await makeUser(app, { fullName: 'Other Person' });
    users.push(o.user.id);
    other = { id: o.user.id, profileId: (await profileFor(o.user.id, 'Other Person')).id };
    // Reset the AI state the other suites might have left behind.
    await prisma.aiInteraction.deleteMany({});
    await http()
      .put('/api/v1/admin/ai/limits')
      .set(...bearer(admin))
      .send({ userPerMinute: 60 })
      .expect(200);
  });

  afterAll(async () => {
    await deleteUsers(app, users);
    await app.close();
  });

  it('is off by default: the member sees nothing available and run() refuses gracefully', async () => {
    const status = await http()
      .get('/api/v1/ai/status')
      .set(...bearer(member.token))
      .expect(200);
    expect(status.body.data.capabilities.every((c: { available: boolean }) => !c.available)).toBe(
      true,
    );
    expect(status.body.data.quota).toMatchObject({ plan: 'FREE', used: 0 });
    const e = await ai.run('ai_bio', { id: member.id }, {}).catch((x) => x);
    expect(e.getStatus()).toBe(503);
    expect(e.message).toBe("AI help isn't available right now. Your work is unchanged.");
  });

  it('the AI console is only for ai.configure holders', async () => {
    await http()
      .get('/api/v1/admin/ai/settings')
      .set(...bearer(member.token))
      .expect(403);
    await http()
      .get('/api/v1/admin/ai/usage')
      .set(...bearer(member.token))
      .expect(403);
    const s = await http()
      .get('/api/v1/admin/ai/settings')
      .set(...bearer(admin))
      .expect(200);
    expect(s.body.data.provider).toMatchObject({
      active: 'fake',
      testMode: true,
      keyConfigured: false,
    });
    // beforeAll raised the per-minute limit to 60 for the run; the caps are the defaults.
    expect(s.body.data.limits).toMatchObject({
      userPerMinute: 60,
      monthlyCapFree: 20,
      monthlyCapPro: 200,
    });
    expect(s.body.data.flags.map((f: { key: string }) => f.key)).toEqual(
      expect.arrayContaining(['ai-assist', 'ai-bio', 'ai-learning-recommendations']),
    );
    // Only AI switches can be flipped here.
    await setFlag('community', true).expect(404);
  });

  it('runs ai_bio through the real context builder and never writes member data', async () => {
    for (const k of ['ai-assist', 'ai-bio']) await setFlag(k, true).expect(200);
    const before = await prisma.creativeProfile.findUniqueOrThrow({
      where: { id: member.profileId },
    });
    const res = await ai.run('ai_bio', { id: member.id }, { tone: 'warm' });
    expect(res).toMatchObject({ testMode: true, aiAssisted: true, applied: false });
    expect((res.output as { suggestion: string }).suggestion).toContain('Amani Otieno');
    const after = await prisma.creativeProfile.findUniqueOrThrow({
      where: { id: member.profileId },
    });
    expect(after.bio).toBe(before.bio);
    expect(after.updatedAt).toEqual(before.updatedAt);
    // Nothing the member typed (including the phone number in the bio) appears in the output.
    expect(JSON.stringify(res.output)).not.toMatch(/712|example\.com/);
  });

  it('logs metadata only', async () => {
    const rows = await prisma.aiInteraction.findMany({ where: { userId: member.id } });
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) {
      expect(r.debugPrompt).toBeNull();
      expect(r.debugOutput).toBeNull();
      expect(JSON.stringify(r)).not.toMatch(/Amani|712|example\.com/);
    }
    expect(rows.find((r) => r.outcome === 'OK')).toMatchObject({
      capability: 'ai_bio',
      templateVersion: 'ai_bio@1',
      testMode: true,
    });
  });

  it('withholds a PRIVATE skills section and county from publishable output', async () => {
    const skill = await prisma.skill.create({
      data: { slug: `s-${uniq()}`, name: PRIVATE_SKILL },
    });
    await prisma.creativeSkill.create({ data: { profileId: member.profileId, skillId: skill.id } });
    const open = await ai.run('ai_onboarding_bio', { id: member.id }, {});
    expect(JSON.stringify(open.output)).toContain(PRIVATE_SKILL);
    await prisma.profileSectionVisibility.upsert({
      where: { profileId_section: { profileId: member.profileId, section: 'SKILLS' } },
      create: { profileId: member.profileId, section: 'SKILLS', visibility: 'PRIVATE' },
      update: { visibility: 'PRIVATE' },
    });
    const closed = await ai.run('ai_onboarding_bio', { id: member.id }, {});
    expect(JSON.stringify(closed.output)).not.toContain(PRIVATE_SKILL);
  });

  it("a member cannot run AI over someone else's project", async () => {
    await setFlag('ai-project-description', true).expect(200);
    const project = await prisma.project.create({
      data: { profileId: other.profileId, title: 'Their secret project', status: 'DRAFT' },
    });
    const e = await ai
      .run('ai_project_description', { id: member.id }, { projectId: project.id })
      .catch((x) => x);
    expect(e.getStatus()).toBe(404);
    // And their own works.
    const mine = await prisma.project.create({
      data: { profileId: member.profileId, title: 'Mvua video', role: 'Editor', status: 'DRAFT' },
    });
    const ok = await ai.run('ai_project_description', { id: member.id }, { projectId: mine.id });
    expect(JSON.stringify(ok.output)).toContain('Mvua video');
  });

  it('opportunities must be published to be summarised', async () => {
    await setFlag('ai-opportunity-summary', true).expect(200);
    const e = await ai
      .run('opp_ai', { id: member.id }, { opportunityId: '33333333-3333-4333-8333-333333333333' })
      .catch((x) => x);
    expect(e.getStatus()).toBe(404);
  });

  it('learn_next only recommends published catalogue items', async () => {
    await setFlag('ai-learning-recommendations', true).expect(200);
    const res = await ai.run('learn_next', { id: member.id }, {});
    const recs = (res.output as { recommendations: Array<{ contentId: string }> }).recommendations;
    for (const r of recs) {
      const c = await prisma.learningContent.findUnique({ where: { id: r.contentId } });
      expect(c?.status).toBe('PUBLISHED');
    }
  });

  it('the kill switch stops a capability immediately and is audited', async () => {
    await setFlag('ai-bio', false).expect(200);
    const e = await ai.run('ai_bio', { id: member.id }, {}).catch((x) => x);
    expect(e.getStatus()).toBe(503);
    expect(e.details.reason).toBe('DISABLED');
    const status = await http()
      .get('/api/v1/ai/status')
      .set(...bearer(member.token))
      .expect(200);
    const bio = status.body.data.capabilities.find((c: { id: string }) => c.id === 'ai_bio');
    expect(bio.available).toBe(false);
    const audit = await prisma.auditLog.count({
      where: { action: 'feature_flag.set', entityId: 'ai-bio' },
    });
    expect(audit).toBeGreaterThan(0);
    await setFlag('ai-bio', true).expect(200);
  });

  it('enforces limits changed in the console, per plan', async () => {
    await http()
      .put('/api/v1/admin/ai/limits')
      .set(...bearer(admin))
      .send({ userPerMinute: 60, monthlyCapFree: 1 })
      .expect(200);
    const used = await prisma.aiInteraction.count({
      where: {
        userId: member.id,
        outcome: { in: ['OK', 'REFUSED', 'MODERATED_OUTPUT', 'INVALID_OUTPUT'] },
      },
    });
    expect(used).toBeGreaterThan(1);
    const e = await ai.run('ai_bio', { id: member.id }, {}).catch((x) => x);
    expect(e.getStatus()).toBe(429);
    expect(e.details).toMatchObject({ reason: 'MONTHLY_CAP', plan: 'FREE' });
    // Console validation: out-of-range numbers are refused.
    await http()
      .put('/api/v1/admin/ai/limits')
      .set(...bearer(admin))
      .send({ userPerMinute: 0 })
      .expect(400);
    await http()
      .put('/api/v1/admin/ai/limits')
      .set(...bearer(admin))
      .send({ monthlyCapFree: 20 })
      .expect(200);
  });

  it('the usage dashboard returns aggregates only', async () => {
    const res = await http()
      .get('/api/v1/admin/ai/usage')
      .set(...bearer(admin))
      .expect(200);
    const d = res.body.data;
    expect(d.total).toBeGreaterThan(0);
    expect(d.uniqueMembers).toBeGreaterThanOrEqual(1);
    expect(d.testModeCalls).toBeGreaterThan(0);
    expect(
      d.byCapability.find((c: { capability: string }) => c.capability === 'ai_bio').ok,
    ).toBeGreaterThan(0);
    expect(d.byOutcome.OK).toBeGreaterThan(0);
    const text = JSON.stringify(res.body);
    expect(text).not.toMatch(/Amani|userId|debugPrompt|prompt|712/);
  });

  it('keeps the usage aggregate when the member deletes their account', async () => {
    const before = await prisma.aiInteraction.count();
    await deleteUsers(app, [member.id]);
    users.splice(users.indexOf(member.id), 1);
    expect(await prisma.aiInteraction.count()).toBe(before);
    expect(await prisma.aiInteraction.count({ where: { userId: member.id } })).toBe(0);
  });
});
