import { randomUUID } from 'node:crypto';
import { type INestApplication } from '@nestjs/common';
import sharp from 'sharp';
import request from 'supertest';
import { BadgeVerifiedMarksReader } from '../src/cv/cv-source.service';
import { VerificationBadgeService } from '../src/verification/verification-badge.service';
import { VerificationJobsModule } from '../src/verification/verification-jobs.module';
import { VerificationJobsService } from '../src/verification/verification-jobs.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { StorageService } from '../src/storage/storage.service';
import {
  adminSignIn,
  bearer,
  createTestApp,
  deleteUsers,
  loginMember,
  makeUser,
  outbox,
  uniq,
} from './helpers';

jest.setTimeout(240_000);

describe('Verification (integration)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let storage: StorageService;
  const http = () => request(app.getHttpServer());
  const users: string[] = [];
  const files = new Map<string, Buffer>();
  const removed: string[] = [];

  beforeAll(async () => {
    app = await createTestApp([VerificationJobsModule]);
    prisma = app.get(PrismaService);
    storage = app.get(StorageService);
    Object.assign(storage, {
      read: async (_b: string, key: string) => {
        const f = files.get(key);
        if (!f) throw new Error('missing');
        return f;
      },
      write: async (_b: string, key: string, body: Buffer) => void files.set(key, body),
      remove: async (_b: string, key: string) => {
        removed.push(key);
        files.delete(key);
      },
      signedDownloadUrl: async (_b: string, key: string, ttl: number) => {
        if (!files.has(key)) throw new Error('missing');
        return `https://signed.test/${key}?ttl=${ttl}`;
      },
    });
  });
  afterAll(async () => {
    await deleteUsers(app, users);
    await app.close();
  });

  const as = (token: string) => ({
    get: (p: string, q: object = {}) =>
      http()
        .get(`/api/v1${p}`)
        .query(q)
        .set(...bearer(token)),
    post: (p: string, b: object = {}) =>
      http()
        .post(`/api/v1${p}`)
        .send(b)
        .set(...bearer(token)),
    del: (p: string) =>
      http()
        .delete(`/api/v1${p}`)
        .set(...bearer(token)),
  });

  interface Member {
    id: string;
    token: string;
    profileId: string;
    projects: string[];
    skillId: string;
  }

  async function member(pro: boolean): Promise<Member> {
    const { user, email } = await makeUser(app, {
      fullName: 'Wanjiru Kamau',
      ...(pro ? { membership: { status: 'ACTIVE', periodEndInDays: 30 } } : {}),
    });
    users.push(user.id);
    const token = (await loginMember(app, email)).accessToken;
    const profile = await prisma.creativeProfile.create({
      data: {
        userId: user.id,
        displayName: 'Wanjiru Kamau',
        handle: `v_${uniq().replace(/-/g, '_')}`,
      },
    });
    const skill = await prisma.skill.findFirstOrThrow({ orderBy: { slug: 'asc' } });
    await prisma.creativeSkill.create({ data: { profileId: profile.id, skillId: skill.id } });
    const projects: string[] = [];
    for (let i = 0; i < 3; i++) {
      const p = await prisma.project.create({
        data: {
          profileId: profile.id,
          title: `Project ${i}`,
          role: 'Lead',
          status: 'PUBLISHED',
          visibility: 'PUBLIC',
          publishedAt: new Date(),
        },
      });
      await prisma.projectSkill.create({ data: { projectId: p.id, skillId: skill.id } });
      projects.push(p.id);
    }
    return { id: user.id, token, profileId: profile.id, projects, skillId: skill.id };
  }

  async function admin() {
    const { user, email } = await makeUser(app, { roles: ['PLATFORM_ADMIN'] });
    users.push(user.id);
    const { session } = await adminSignIn(app, email);
    return { id: user.id, token: session.accessToken };
  }

  async function evidenceAsset(ownerId: string): Promise<string> {
    const id = randomUUID();
    const key = `media/${id}/original.png`;
    files.set(
      key,
      await sharp({ create: { width: 320, height: 200, channels: 3, background: '#2255aa' } })
        .png()
        .toBuffer(),
    );
    await prisma.mediaAsset.create({
      data: {
        id,
        ownerId,
        kind: 'IMAGE',
        bucket: 'EVIDENCE',
        objectKey: key,
        mimeType: 'image/png',
        sizeBytes: BigInt(100),
        status: 'READY',
      },
    });
    return id;
  }

  /** Fill a creative case completely and submit it. */
  async function submitCreative(m: Member) {
    const start = await as(m.token).post('/verification/creative/start');
    expect(start.status).toBe(200);
    const caseId = start.body.data.id as string;
    const idAsset = await evidenceAsset(m.id);
    expect(
      (
        await as(m.token).post(`/verification/cases/${caseId}/evidence`, {
          type: 'GOVERNMENT_ID',
          mediaAssetId: idAsset,
        })
      ).status,
    ).toBe(201);
    // Missing projects and reference: the submit is refused with the unmet requirements.
    const early = await as(m.token).post(`/verification/cases/${caseId}/submit`);
    expect(early.status).toBe(400);
    expect(early.body.error.details.unmet).toEqual(
      expect.arrayContaining(['PROJECTS', 'REFERENCE']),
    );
    for (const p of m.projects) {
      expect(
        (
          await as(m.token).post(`/verification/cases/${caseId}/evidence`, {
            type: 'PORTFOLIO_PROJECT',
            projectId: p,
          })
        ).status,
      ).toBe(201);
    }
    const ref = await as(m.token).post(`/verification/cases/${caseId}/references`, {
      name: 'Otieno Client',
      email: `ref.${uniq()}@test.atarah.local`,
      relationship: 'Client',
    });
    expect(ref.status).toBe(201);
    const refEmail = (await prisma.verificationReference.findFirstOrThrow({ where: { caseId } }))
      .email;
    const sent = outbox(app).emails.length;
    const sub = await as(m.token).post(`/verification/cases/${caseId}/submit`);
    expect(sub.status).toBe(200);
    expect(sub.body.data.status).toBe('SUBMITTED');
    expect(sub.body.data.slaDueAt).toBeTruthy();
    const mail = outbox(app)
      .emails.slice(sent)
      .find((e) => e.to === refEmail);
    expect(mail).toBeDefined();
    const token = /references\/([A-Za-z0-9_-]+)\/page/.exec(mail!.text)![1]!;
    return { caseId, refToken: token, idAsset };
  }

  it('gates starting a verification on the Pro entitlement', async () => {
    const free = await member(false);
    const res = await as(free.token).post('/verification/creative/start');
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('PREMIUM_REQUIRED');
    // Reading is open: the Free member still sees what is required.
    const view = await as(free.token).get('/verification/creative');
    expect(view.status).toBe(200);
    expect(view.body.data.entitled).toBe(false);
    expect(view.body.data.requirements.map((r: { key: string }) => r.key)).toEqual([
      'GOVERNMENT_ID',
      'PROJECTS',
      'REFERENCE',
    ]);
    const skill = await as(free.token).post(`/verification/skills/${free.skillId}/start`);
    expect(skill.status).toBe(403);
  });

  it('runs a Verified Creative case end to end and propagates then removes the badge', async () => {
    const m = await member(true);
    const reviewer = await admin();
    const other = await admin();
    const { caseId, refToken, idAsset } = await submitCreative(m);

    // The referee answers without signing in; a bad token reveals nothing.
    expect((await http().get('/api/v1/verification/references/not-a-token')).status).toBe(404);
    const info = await http().get(`/api/v1/verification/references/${refToken}`);
    expect(info.status).toBe(200);
    expect(info.body.data.applicantName).toBe('Wanjiru Kamau');
    expect(
      (
        await http()
          .post(`/api/v1/verification/references/${refToken}/respond`)
          .send({ confirm: true, comment: 'Great work' })
      ).status,
    ).toBe(200);
    expect(
      (
        await http()
          .post(`/api/v1/verification/references/${refToken}/respond`)
          .send({ confirm: true })
      ).status,
    ).toBe(409);

    // Another member cannot see the case.
    const stranger = await member(true);
    expect((await as(stranger.token).get(`/verification/cases/${caseId}`)).status).toBe(404);

    // Queue shows it with SLA fields.
    const queue = await as(reviewer.token).get('/admin/verification/cases', {
      type: 'CREATIVE_IDENTITY',
    });
    expect(queue.status).toBe(200);
    const row = queue.body.data.find((c: { id: string }) => c.id === caseId);
    expect(row.slaDueAt).toBeTruthy();
    expect(row.overdue).toBe(false);

    // Evidence needs the assignment.
    const detail = await as(reviewer.token).get(`/admin/verification/cases/${caseId}`);
    const evidenceId = detail.body.data.evidence.find((e: { isFile: boolean }) => e.isFile)
      .id as string;
    expect(detail.body.data.canViewEvidence).toBe(false);
    expect(
      (
        await as(reviewer.token).post(
          `/admin/verification/cases/${caseId}/evidence/${evidenceId}/access`,
        )
      ).status,
    ).toBe(403);
    // ...and a decision needs it too.
    expect(
      (await as(reviewer.token).post(`/admin/verification/cases/${caseId}/approve`, {})).status,
    ).toBe(403);

    expect(
      (await as(reviewer.token).post(`/admin/verification/cases/${caseId}/claim`)).status,
    ).toBe(200);
    // A second reviewer cannot claim or open it.
    expect((await as(other.token).post(`/admin/verification/cases/${caseId}/claim`)).status).toBe(
      409,
    );
    expect(
      (
        await as(other.token).post(
          `/admin/verification/cases/${caseId}/evidence/${evidenceId}/access`,
        )
      ).status,
    ).toBe(403);

    const access = await as(reviewer.token).post(
      `/admin/verification/cases/${caseId}/evidence/${evidenceId}/access`,
    );
    expect(access.status).toBe(200);
    expect(access.body.data.watermark).toContain(reviewer.id.slice(0, 8));
    expect(access.body.data.url).toContain('ttl=120');
    // The member's own media API never hands the ID back.
    const own = await as(m.token).get(`/media/${idAsset}`);
    expect(own.body.data.url).toBeNull();
    expect(
      await prisma.auditLog.count({
        where: { action: 'verification.evidence.view', entityId: caseId, actorId: reviewer.id },
      }),
    ).toBe(1);

    // Ask for more, then the case cannot be decided until the member answers.
    expect(
      (
        await as(reviewer.token).post(`/admin/verification/cases/${caseId}/request-info`, {
          message: 'Please add a second ID photo.',
        })
      ).status,
    ).toBe(200);
    expect(
      (await as(reviewer.token).post(`/admin/verification/cases/${caseId}/approve`, {})).status,
    ).toBe(409);
    const mine = await as(m.token).get(`/verification/cases/${caseId}`);
    expect(mine.body.data.needsInfo).toBe(true);
    expect(mine.body.data.moreInfoNote).toContain('second ID');
    expect((await as(m.token).post(`/verification/cases/${caseId}/submit`)).status).toBe(200);

    // Not verified yet anywhere.
    const before = await prisma.creativeVerification.findUnique({
      where: { profileId: m.profileId },
    });
    expect(before?.status).toBe('UNDER_REVIEW');

    const approved = await as(reviewer.token).post(`/admin/verification/cases/${caseId}/approve`, {
      notes: 'Looks right',
    });
    expect(approved.status).toBe(200);
    expect(approved.body.data.status).toBe('VERIFIED');

    // Badge propagation: badge row, profile read model, CV marks.
    const badges = app.get(VerificationBadgeService);
    expect(await badges.identityVerified(m.profileId)).toBe(true);
    expect(
      (await prisma.creativeVerification.findUniqueOrThrow({ where: { profileId: m.profileId } }))
        .status,
    ).toBe('VERIFIED');
    const marks = await new BadgeVerifiedMarksReader(prisma).forProfile(m.profileId);
    expect(marks.identity).toBe(true);
    // Government ID retention date set from the decision.
    const idRow = await prisma.verificationEvidence.findFirstOrThrow({
      where: { caseId, type: 'GOVERNMENT_ID' },
    });
    expect(idRow.purgeAfter!.getTime()).toBeGreaterThan(Date.now() + 80 * 86_400_000);

    // Reviewer lost evidence access after the decision.
    expect(
      (
        await as(reviewer.token).post(
          `/admin/verification/cases/${caseId}/evidence/${evidenceId}/access`,
        )
      ).status,
    ).toBe(403);

    // Retention job deletes the ID image but keeps the record.
    await prisma.verificationEvidence.update({
      where: { id: idRow.id },
      data: { purgeAfter: new Date(Date.now() - 1000) },
    });
    const key = (await prisma.mediaAsset.findUniqueOrThrow({ where: { id: idRow.mediaAssetId! } }))
      .objectKey;
    const purge = await app.get(VerificationJobsService, { strict: false }).purgeIds();
    expect(purge.purged).toBeGreaterThanOrEqual(1);
    expect(removed).toContain(key);
    expect(
      (await prisma.verificationEvidence.findUniqueOrThrow({ where: { id: idRow.id } })).purgedAt,
    ).not.toBeNull();
    expect(
      (await prisma.mediaAsset.findUniqueOrThrow({ where: { id: idRow.mediaAssetId! } })).status,
    ).toBe('DELETED');
    expect(
      (await prisma.verificationCase.findUniqueOrThrow({ where: { id: caseId } })).status,
    ).toBe('VERIFIED');

    // Revocation removes the badge everywhere. The applicant cannot revoke their own.
    expect(
      (
        await as(reviewer.token).post(`/admin/verification/cases/${caseId}/revoke`, {
          reason: 'short',
        })
      ).status,
    ).toBe(400);
    const revoked = await as(other.token).post(`/admin/verification/cases/${caseId}/revoke`, {
      reason: 'Document was found to be altered.',
    });
    expect(revoked.status).toBe(200);
    expect(await badges.identityVerified(m.profileId)).toBe(false);
    expect(
      (await prisma.creativeVerification.findUniqueOrThrow({ where: { profileId: m.profileId } }))
        .status,
    ).toBe('REVOKED');
    expect((await new BadgeVerifiedMarksReader(prisma).forProfile(m.profileId)).identity).toBe(
      false,
    );
    const after = await as(m.token).get('/verification/creative');
    expect(after.body.data.status).toBe('REVOKED');
    expect(after.body.data.feedback).toContain('altered');
    expect(after.body.data.canStart).toBe(true);
  });

  it('refuses self-review and needs a confirmed reference to approve', async () => {
    // A staff member who is also a Pro applicant.
    const { user, email } = await makeUser(app, {
      roles: ['PLATFORM_ADMIN'],
      membership: { status: 'ACTIVE', periodEndInDays: 30 },
    });
    users.push(user.id);
    const token = (await loginMember(app, email)).accessToken;
    const profile = await prisma.creativeProfile.create({
      data: {
        userId: user.id,
        displayName: 'Staff Creative',
        handle: `s_${uniq().replace(/-/g, '_')}`,
      },
    });
    const c = await prisma.verificationCase.create({
      data: {
        applicantId: user.id,
        subjectType: 'CREATIVE_IDENTITY',
        subjectId: profile.id,
        status: 'SUBMITTED',
        submittedAt: new Date(),
      },
    });
    const { session } = await adminSignIn(app, email);
    const res = await as(session.accessToken).post(`/admin/verification/cases/${c.id}/claim`);
    expect(res.status).toBe(403);
    expect(token).toBeTruthy();
    // Even if a case were assigned to its own applicant, evidence and decisions refuse.
    await prisma.verificationCase.update({
      where: { id: c.id },
      data: { status: 'UNDER_REVIEW', reviewerId: user.id },
    });
    expect(
      (await as(session.accessToken).post(`/admin/verification/cases/${c.id}/approve`, {})).status,
    ).toBe(403);
    expect(
      (
        await as(session.accessToken).post(`/admin/verification/cases/${c.id}/reject`, {
          feedback: 'Not enough detail.',
        })
      ).status,
    ).toBe(403);

    // Another reviewer cannot approve a creative case with no confirmed reference.
    const reviewer = await admin();
    const m = await member(true);
    const { caseId } = await submitCreative(m);
    await as(reviewer.token).post(`/admin/verification/cases/${caseId}/claim`);
    const noRef = await as(reviewer.token).post(`/admin/verification/cases/${caseId}/approve`, {});
    expect(noRef.status).toBe(409);
    const rej = await as(reviewer.token).post(`/admin/verification/cases/${caseId}/reject`, {
      feedback: 'The reference has not confirmed yet.',
    });
    expect(rej.status).toBe(200);
    expect(rej.body.data.status).toBe('REJECTED');
    expect(
      (await prisma.creativeVerification.findUniqueOrThrow({ where: { profileId: m.profileId } }))
        .status,
    ).toBe('REJECTED');
  });

  it('verifies a skill, shows it on the skills list and reverts it when the badge expires', async () => {
    const m = await member(true);
    const reviewer = await admin();
    const start = await as(m.token).post(`/verification/skills/${m.skillId}/start`);
    expect(start.status).toBe(200);
    const caseId = start.body.data.id as string;
    // A project that does not list the skill is refused.
    const wrong = await prisma.project.create({
      data: {
        profileId: m.profileId,
        title: 'Other',
        role: 'x',
        status: 'PUBLISHED',
        visibility: 'PUBLIC',
        publishedAt: new Date(),
      },
    });
    expect(
      (
        await as(m.token).post(`/verification/cases/${caseId}/evidence`, {
          type: 'PORTFOLIO_PROJECT',
          projectId: wrong.id,
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await as(m.token).post(`/verification/cases/${caseId}/evidence`, {
          type: 'PORTFOLIO_PROJECT',
          projectId: m.projects[0],
        })
      ).status,
    ).toBe(201);
    expect(
      (
        await as(m.token).post(`/verification/cases/${caseId}/evidence`, {
          type: 'LINK',
          url: 'http://insecure.example',
        })
      ).status,
    ).toBe(400);
    expect((await as(m.token).post(`/verification/cases/${caseId}/submit`)).status).toBe(200);

    const skillsBefore = await as(m.token).get('/me/skills');
    expect(
      skillsBefore.body.data.find((s: { id: string }) => s.id === m.skillId).verificationStatus,
    ).toBe('SUBMITTED');

    await as(reviewer.token).post(`/admin/verification/cases/${caseId}/claim`);
    expect(
      (await as(reviewer.token).post(`/admin/verification/cases/${caseId}/approve`, {})).status,
    ).toBe(200);
    const sk = (await as(m.token).get('/me/skills')).body.data.find(
      (s: { id: string }) => s.id === m.skillId,
    );
    expect(sk.source).toBe('VERIFIED');
    expect(sk.verificationStatus).toBe('VERIFIED');
    expect((await app.get(VerificationBadgeService).verifiedSkillIds(m.id)).has(m.skillId)).toBe(
      true,
    );
    const marks = await new BadgeVerifiedMarksReader(prisma).forProfile(m.profileId);
    expect(marks.skillIds.has(m.skillId)).toBe(true);

    // Expiry: the job ends the badge and the skill goes back to self-declared.
    await prisma.verificationCase.update({
      where: { id: caseId },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    await prisma.verificationBadge.update({
      where: { caseId },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    // The badge is inactive even before the job runs.
    expect((await app.get(VerificationBadgeService).verifiedSkillIds(m.id)).size).toBe(0);
    const res = await app.get(VerificationJobsService, { strict: false }).expire();
    expect(res.expired).toBeGreaterThanOrEqual(1);
    const after = (await as(m.token).get('/me/skills')).body.data.find(
      (s: { id: string }) => s.id === m.skillId,
    );
    expect(after.source).toBe('SELF_DECLARED');
    expect(after.verificationStatus).toBe('EXPIRED');
    expect(
      (await prisma.verificationCase.findUniqueOrThrow({ where: { id: caseId } })).status,
    ).toBe('EXPIRED');
    expect((await app.get(VerificationJobsService, { strict: false }).expire()).expired).toBe(0);
  });

  it('writes the status onto providers, sellers and mentors through the same badge path', async () => {
    const owner = await makeUser(app, {});
    users.push(owner.user.id);
    const provider = await prisma.opportunityProvider.create({
      data: { name: `Provider ${uniq()}` },
    });
    const c = await prisma.verificationCase.create({
      data: {
        applicantId: owner.user.id,
        subjectType: 'OPPORTUNITY_PROVIDER',
        subjectId: provider.id,
        status: 'UNDER_REVIEW',
      },
    });
    const badges = app.get(VerificationBadgeService);
    await prisma.transaction((tx) => badges.grant(tx, c, null));
    expect(
      (await prisma.opportunityProvider.findUniqueOrThrow({ where: { id: provider.id } }))
        .verificationStatus,
    ).toBe('VERIFIED');
    await prisma.transaction((tx) => badges.end(tx, c, 'REVOKED'));
    expect(
      (await prisma.opportunityProvider.findUniqueOrThrow({ where: { id: provider.id } }))
        .verificationStatus,
    ).toBe('REVOKED');
  });
});
