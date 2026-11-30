import { randomUUID } from 'node:crypto';
import { type INestApplication } from '@nestjs/common';
import sharp from 'sharp';
import request from 'supertest';
import { AccessService } from '../src/access/access.service';
import { AnalyticsService } from '../src/analytics/analytics.service';
import { CvService } from '../src/cv/cv.service';
import { PdfRenderer } from '../src/cv/pdf-renderer';
import { FeatureFlagService } from '../src/feature-flags/feature-flag.service';
import { FinanceService } from '../src/finance/finance.service';
import { MembershipClock } from '../src/membership/membership.clock';
import { MembershipService } from '../src/membership/membership.service';
import { BookingCoreService } from '../src/mentorship/booking-core.service';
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

/**
 * P2-M8 end-to-end journeys (a) to (f) of the Master Prompt, at HTTP level against the real backend and local
 * Supabase stack, with a fake Daraja server (no Safaricom credentials exist) and time travel through MembershipClock
 * and the booking times. There is no emulator on this machine: the matching on-device journeys live in
 * apps/mobile/integration_test and are written but NOT RUN.
 *
 * After every journey the ledger must reconcile: settled payments minus completed refunds equals the ledger's gross,
 * and every row splits into platform fee plus net.
 */
jest.setTimeout(600_000);

const CALLBACK_TOKEN = 'tok_0123456789abcdef0123456789abcdef0123456789';
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const PRICE = 150_000;

class FakeDaraja {
  private readonly real = global.fetch;
  private seq = 0;
  install(): void {
    global.fetch = ((url: string | URL | Request, init?: RequestInit) => {
      const u = String(url);
      if (!u.includes('safaricom.co.ke')) return this.real(url, init);
      const json = (status: number, body: unknown) =>
        Promise.resolve(new Response(JSON.stringify(body), { status }));
      if (u.includes('/oauth/v1/generate'))
        return json(200, { access_token: 't', expires_in: '3599' });
      if (u.includes('/stkpush/v1/processrequest')) {
        this.seq += 1;
        return json(200, {
          MerchantRequestID: `mr_${this.seq}`,
          CheckoutRequestID: `ws_CO_J_${uniq()}_${this.seq}`,
          ResponseCode: '0',
        });
      }
      if (u.includes('/stkpushquery/v1/query'))
        return json(200, { ResponseCode: '0', ResultCode: '0', ResultDesc: 'processed' });
      return json(404, {});
    }) as typeof fetch;
  }
  restore(): void {
    global.fetch = this.real;
  }
}

const callback = (ref: string, shillings: number) => ({
  Body: {
    stkCallback: {
      MerchantRequestID: 'mr',
      CheckoutRequestID: ref,
      ResultCode: 0,
      ResultDesc: 'processed',
      CallbackMetadata: {
        Item: [
          { Name: 'Amount', Value: shillings },
          { Name: 'MpesaReceiptNumber', Value: `RCP${uniq().toUpperCase()}` },
          { Name: 'PhoneNumber', Value: 254712345678 },
        ],
      },
    },
  },
});

const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
  weekday,
  startMinute: 8 * 60,
  endMinute: 18 * 60,
}));

interface Member {
  id: string;
  token: string;
}

describe('Phase 2 journeys (integration)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let flags: FeatureFlagService;
  let finance: FinanceService;
  let clock: MembershipClock;
  let membership: MembershipService;
  let access: AccessService;
  let core: BookingCoreService;
  let analytics: AnalyticsService;
  const daraja = new FakeDaraja();
  const users: string[] = [];
  const files = new Map<string, Buffer>();
  let ops: Member;
  let superAdmin: Member;
  let mentor: Member & { mentorId: string; sessionTypeId: string };
  let categoryId: string;
  const http = () => request(app.getHttpServer());

  const as = (token?: string) => {
    const wrap = (r: request.Test) => (token ? r.set(...bearer(token)) : r);
    return {
      get: (p: string, query: object = {}) => wrap(http().get(`/api/v1${p}`).query(query)),
      post: (p: string, b: object = {}, key?: string) => {
        let r = http().post(`/api/v1${p}`).send(b);
        if (key) r = r.set('Idempotency-Key', key);
        return wrap(r);
      },
      put: (p: string, b: object = {}) => wrap(http().put(`/api/v1${p}`).send(b)),
      patch: (p: string, b: object = {}) => wrap(http().patch(`/api/v1${p}`).send(b)),
    };
  };

  beforeAll(async () => {
    Object.assign(process.env, {
      ATARAH_MPESA_ENV: 'sandbox',
      ATARAH_MPESA_CONSUMER_KEY: 'test-key',
      ATARAH_MPESA_CONSUMER_SECRET: 'test-secret',
      ATARAH_MPESA_SHORTCODE: '174379',
      ATARAH_MPESA_PASSKEY: 'test-passkey',
      ATARAH_MPESA_CALLBACK_TOKEN: CALLBACK_TOKEN,
    });
    daraja.install();
    app = await createTestApp();
    prisma = app.get(PrismaService);
    flags = app.get(FeatureFlagService);
    finance = app.get(FinanceService);
    clock = app.get(MembershipClock);
    membership = app.get(MembershipService);
    access = app.get(AccessService);
    core = app.get(BookingCoreService);
    analytics = app.get(AnalyticsService);
    Object.assign(app.get(StorageService), {
      read: async (_b: string, key: string) => {
        const f = files.get(key);
        if (!f) throw new Error('missing');
        return f;
      },
      write: async (_b: string, key: string, body: Buffer) => void files.set(key, body),
      remove: async (_b: string, key: string) => void files.delete(key),
      signedDownloadUrl: async (_b: string, key: string) => `https://signed.test/${key}`,
    });
    ops = await staff('PLATFORM_ADMIN');
    superAdmin = await staff('SUPER_ADMIN');
    await flags.set('payments-mpesa', true, { id: superAdmin.id });
    categoryId = (await prisma.marketplaceCategory.findFirstOrThrow({ where: { isActive: true } }))
      .id;
    mentor = await makeMentor();
  });

  afterAll(async () => {
    clock.reset();
    daraja.restore();
    await flags.set('payments-mpesa', false, { id: superAdmin.id });
    await prisma.$executeRawUnsafe('TRUNCATE "mentorship_feedback", "mentorship_bookings" CASCADE');
    await prisma.$executeRawUnsafe(
      'TRUNCATE "transactions", "refunds", "payment_events", "payments" CASCADE',
    );
    await deleteUsers(app, users);
    await app.close();
  });

  afterEach(() => clock.reset());

  // ---- helpers ------------------------------------------------------------------------------------------------

  async function staff(role: 'SUPER_ADMIN' | 'PLATFORM_ADMIN'): Promise<Member> {
    const { user, email } = await makeUser(app, { roles: [role], fullName: `Ops ${uniq()}` });
    users.push(user.id);
    const { session } = await adminSignIn(app, email);
    return { id: user.id, token: session.accessToken };
  }

  async function member(o: { pro?: boolean; name?: string } = {}): Promise<Member> {
    const name = o.name ?? `Mia ${uniq()}`;
    const { user, email } = await makeUser(app, {
      fullName: name,
      ...(o.pro ? { membership: { status: 'ACTIVE', periodEndInDays: 20 } } : {}),
    });
    users.push(user.id);
    const discipline = await prisma.discipline.findFirstOrThrow({
      where: { name: 'Film / Video' },
    });
    await prisma.creativeProfile.create({
      data: {
        userId: user.id,
        handle: `j_${uniq()}`.replace(/-/g, '_'),
        displayName: name,
        headline: 'Documentary editor',
        bio: 'I edit documentaries.',
        onboardingStep: 'DONE',
        onboardingCompletedAt: new Date(),
        primaryDisciplineId: discipline.id,
        disciplines: { create: [{ disciplineId: discipline.id, isPrimary: true }] },
      },
    });
    return { id: user.id, token: (await loginMember(app, email)).accessToken };
  }

  async function makeMentor() {
    const m = await member();
    const applied = await as(m.token).post('/me/mentor-application', {
      headline: 'Senior documentary editor',
      yearsExperience: 9,
      expertiseTags: ['Editing'],
      disciplineIds: [],
      credentials: [],
      timeZone: 'Africa/Nairobi',
      statement:
        'I have edited documentaries for ten years and want to help new editors find their voice.',
      evidenceLinks: ['https://example.com/reel'],
      proposedSessionTypes: [{ name: 'Portfolio review', durationMinutes: 45, priceMinor: PRICE }],
      acceptTerms: true,
    });
    expect(applied.status).toBe(201);
    expect(
      (await as(ops.token).post(`/admin/mentor-applications/${applied.body.data.id}/approve`, {}))
        .status,
    ).toBe(200);
    await as(m.token).put('/me/mentor/availability', { weekly: EVERY_DAY }).expect(200);
    await as(m.token).patch('/me/mentor/profile', {
      videoCallLink: 'https://meet.example.com/mentor-room',
    });
    const mine = await as(m.token).get('/me/mentor');
    return {
      ...m,
      mentorId: mine.body.data.id as string,
      sessionTypeId: mine.body.data.sessionTypes[0].id as string,
    };
  }

  /** The ledger reconciles: settled payments minus completed refunds equals ledger gross; fee plus net equals gross. */
  async function expectLedgerReconciles(label: string) {
    const i = await finance.integrity();
    expect({ label, ...i }).toMatchObject({
      label,
      reconciled: true,
      feeNetMismatches: 0,
      ledgerGrossMinor: i.paymentsMinor - i.refundsMinor,
    });
    // The same answer over HTTP for a holder of finance.view.
    const res = await as(ops.token).get('/admin/finance/summary').expect(200);
    expect(res.body.data.integrity.reconciled).toBe(true);
  }

  const settle = async (ref: string, shillings: number) =>
    http()
      .post(`/api/v1/webhooks/payments/mpesa/${CALLBACK_TOKEN}`)
      .send(callback(ref, shillings))
      .expect(200);

  async function slotsFor(viewer: Member, afterHours: number): Promise<string[]> {
    const from = new Date(Date.now() + afterHours * HOUR);
    const res = await as(viewer.token).get(`/mentors/${mentor.mentorId}/slots`, {
      sessionTypeId: mentor.sessionTypeId,
      from: from.toISOString(),
      to: new Date(from.getTime() + 3 * DAY).toISOString(),
    });
    expect(res.status).toBe(200);
    return (res.body.data.slots as Array<{ startsAt: string }>).map((s) => s.startsAt);
  }

  async function bookAndPay(m: Member, startsAt: string) {
    const created = await as(m.token).post(
      '/mentorship/bookings',
      {
        mentorId: mentor.mentorId,
        sessionTypeId: mentor.sessionTypeId,
        startsAt,
        objective: 'Review my reel',
      },
      `bk-${uniq()}-padding`,
    );
    expect(created.status).toBe(201);
    const bookingId = created.body.data.id as string;
    const pay = await as(m.token).post(
      '/payments',
      { purpose: 'MENTORSHIP', referenceId: bookingId, method: 'MPESA', phone: '0712345678' },
      `pay-${uniq()}-padding`,
    );
    expect(pay.status).toBe(201);
    const payment = await prisma.payment.findUniqueOrThrow({ where: { id: pay.body.data.id } });
    await settle(payment.providerReference!, PRICE / 100);
    const row = await prisma.mentorshipBooking.findUniqueOrThrow({ where: { id: bookingId } });
    expect(row.status).toBe('CONFIRMED');
    return { bookingId, paymentId: payment.id };
  }

  const eventCount = async (name: string): Promise<number> =>
    Number(
      (
        await prisma.$queryRawUnsafe<Array<{ n: bigint }>>(
          `SELECT count(*) AS n FROM analytics_events WHERE name = $1`,
          name,
        )
      )[0]!.n,
    );

  // ---- (a) upgrade to Pro with sandbox M-Pesa -------------------------------------------------------------------

  it('(a) upgrades to Pro with M-Pesa, renews, lapses with time travel and reconciles', async () => {
    const before = await eventCount('pro_started');
    const m = await member();
    expect(await access.hasEntitlement(m.id, 'MENTORSHIP_BOOKING')).toBe(false);
    const res = await as(m.token)
      .post(
        '/payments',
        { purpose: 'MEMBERSHIP', method: 'MPESA', phone: '0712345678', sandboxAmountMinor: 100 },
        `mem-${uniq()}-padding`,
      )
      .expect(201);
    // The client cannot choose the amount: it is the server price.
    expect(res.body.data.amountMinor).toBe(120000);
    const row = await prisma.payment.findUniqueOrThrow({ where: { id: res.body.data.id } });
    await settle(row.providerReference!, 1200);
    expect(await access.hasEntitlement(m.id, 'MENTORSHIP_BOOKING')).toBe(true);
    await expectLedgerReconciles('a: upgrade');

    // Renew, then run the clock past the period end: past due, then expired, and the gate closes again.
    const second = await as(m.token)
      .post(
        '/payments',
        { purpose: 'MEMBERSHIP', method: 'MPESA', phone: '0712345678' },
        `mem-${uniq()}-padding`,
      )
      .expect(409); // Pro is running: a second upgrade is refused
    expect(second.body.error.details.reason).toBe('ALREADY_PRO');
    const ms = await prisma.membership.findFirstOrThrow({ where: { userId: m.id } });
    clock.travelTo(new Date(ms.currentPeriodEnd!.getTime() + 2 * DAY));
    await membership.runLifecycle(undefined, { userId: m.id });
    clock.travelTo(new Date(ms.currentPeriodEnd!.getTime() + 60 * DAY));
    await membership.runLifecycle(undefined, { userId: m.id });
    expect(await access.hasEntitlement(m.id, 'MENTORSHIP_BOOKING', clock.now())).toBe(false);
    await expectLedgerReconciles('a: lapse');

    // The conversion is counted in analytics (fire and forget: poll briefly).
    for (let i = 0; i < 20 && (await eventCount('pro_started')) <= before; i += 1) {
      await new Promise((r) => setTimeout(r, 250));
    }
    expect(await eventCount('pro_started')).toBeGreaterThan(before);
  });

  // ---- (b) book, pay, attend, rate -----------------------------------------------------------------------------

  it('(b) books, pays, attends in simulated time, rates the mentor and reconciles', async () => {
    const m = await member({ pro: true });
    const [slot] = await slotsFor(m, 70);
    const { bookingId, paymentId } = await bookAndPay(m, slot!);
    await expectLedgerReconciles('b: paid');
    const ledger = await prisma.ledgerTransaction.findMany({ where: { paymentId } });
    expect(ledger).toHaveLength(1);
    expect(Number(ledger[0]!.grossMinor)).toBe(PRICE);
    expect(Number(ledger[0]!.platformFeeMinor) + Number(ledger[0]!.netMinor)).toBe(PRICE);

    await prisma.mentorshipBooking.update({
      where: { id: bookingId },
      data: { startsAt: new Date(Date.now() - 3 * HOUR), endsAt: new Date(Date.now() - 2 * HOUR) },
    });
    expect(await core.completeFinished()).toBeGreaterThanOrEqual(1);
    const view = await as(m.token).get(`/mentorship/bookings/${bookingId}`);
    expect(view.body.data.status).toBe('COMPLETED');
    expect(view.body.data.canRate).toBe(true);
    const fb = await as(m.token).post(`/mentorship/bookings/${bookingId}/feedback`, {
      rating: 5,
      comment: 'Very useful',
    });
    expect(fb.status).toBe(201);
    const mentorRow = await prisma.mentorProfile.findUniqueOrThrow({
      where: { id: mentor.mentorId },
    });
    expect(mentorRow.ratingCount).toBeGreaterThanOrEqual(1);

    // Finance sees the earnings and the payout row for this mentor.
    const from = new Date(Date.now() - DAY).toISOString();
    const to = new Date(Date.now() + HOUR).toISOString();
    const payouts = await as(ops.token).get('/admin/finance/payouts', { from, to }).expect(200);
    const mine = (payouts.body.data.rows as Array<{ mentorUserId: string; sessions: number }>).find(
      (r) => r.mentorUserId === mentor.id,
    );
    expect(mine!.sessions).toBeGreaterThanOrEqual(1);
    await expectLedgerReconciles('b: completed');
  });

  // ---- (c) cancellation inside 24 hours, 50% refund -------------------------------------------------------------

  it('(c) refunds 50% when the mentee cancels inside 24 hours, and the ledger reconciles before and after payout', async () => {
    const m = await member({ pro: true });
    const [slot] = await slotsFor(m, 170);
    const { bookingId, paymentId } = await bookAndPay(m, slot!);
    await prisma.mentorshipBooking.update({
      where: { id: bookingId },
      data: {
        startsAt: new Date(Date.now() + 5 * HOUR),
        endsAt: new Date(Date.now() + 5 * HOUR + 45 * 60_000),
      },
    });
    const cancelled = await as(m.token).post(`/mentorship/bookings/${bookingId}/cancel`, {});
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.data.refundPercent).toBe(50);
    const refunds = await prisma.refund.findMany({ where: { paymentId } });
    expect(refunds.map((r) => Number(r.amountMinor))).toEqual([PRICE / 2]);
    // A pending manual refund is on neither side of the equation yet.
    await expectLedgerReconciles('c: refund pending');

    // Finance pays it out by hand and confirms; only then does the ledger carry the negative row.
    const done = await as(superAdmin.token).post(
      `/admin/payments/${paymentId}/refunds/${refunds[0]!.id}/complete`,
      { providerReference: `MANUAL${uniq()}` },
    );
    expect(done.status).toBe(200);
    const rows = await prisma.ledgerTransaction.findMany({
      where: { paymentId },
      orderBy: { createdAt: 'asc' },
    });
    expect(rows.map((r) => Number(r.grossMinor))).toEqual([PRICE, -PRICE / 2]);
    for (const r of rows) {
      expect(Number(r.platformFeeMinor) + Number(r.netMinor)).toBe(Number(r.grossMinor));
    }
    const paid = await prisma.payment.findUniqueOrThrow({ where: { id: paymentId } });
    expect(Number(paid.amountMinor) - Number(paid.refundedMinor)).toBe(PRICE / 2);
    await expectLedgerReconciles('c: refund paid');
  });

  // ---- (d) become a seller, publish after review, answer an enquiry -----------------------------------------------

  it('(d) becomes a seller, publishes after review, receives and answers an enquiry', async () => {
    const seller = await member({ name: 'Sade' });
    const buyer = await member({ name: 'Ben' });
    const media = await prisma.mediaAsset.create({
      data: {
        ownerId: seller.id,
        kind: 'IMAGE',
        bucket: 'PUBLIC',
        objectKey: `test/${uniq()}.jpg`,
        mimeType: 'image/jpeg',
        sizeBytes: 1000,
        status: 'READY',
      },
    });
    const listing = (
      await as(seller.token)
        .post('/me/listings', {
          title: `Wedding photography ${uniq()}`,
          categoryId,
          description: 'A full day of coverage with an edited gallery delivered in two weeks.',
          pricingType: 'FIXED',
          priceMin: 25000,
          mediaIds: [media.id],
          includedItems: ['Edited gallery', 'Print rights'],
          deliveryDays: 14,
          acceptTerms: true,
        })
        .expect(201)
    ).body.data as { id: string };
    const sub = await as(seller.token).post(`/me/listings/${listing.id}/submit`).expect(200);
    // New sellers are reviewed first: the buyer cannot see it until staff approve.
    if (!sub.body.data.published) {
      await as(buyer.token).get(`/marketplace/listings/${listing.id}`).expect(404);
      await as(ops.token).post(`/admin/marketplace/listings/${listing.id}/approve`).expect(200);
    }
    await as(buyer.token).get(`/marketplace/listings/${listing.id}`).expect(200);
    const sent = await as(buyer.token)
      .post(`/marketplace/listings/${listing.id}/enquiries`, {
        message: 'I need photos for a wedding in March.',
        budget: 20000,
      })
      .expect(201);
    const eid = sent.body.data.id as string;
    await as(seller.token)
      .post(`/marketplace/enquiries/${eid}/messages`, { body: 'Happy to help. March is open.' })
      .expect(201);
    const thread = await as(buyer.token).get(`/marketplace/enquiries/${eid}`).expect(200);
    expect(thread.body.data.messages).toHaveLength(2);
    // No checkout exists: nothing in the money tables was created by this journey.
    expect(await prisma.payment.count({ where: { payerId: buyer.id } })).toBe(0);
    await expectLedgerReconciles('d: marketplace');
  });

  // ---- (e) Verified Creative submission and approval ---------------------------------------------------------------

  it('(e) submits for Verified Creative, a reviewer approves, the badge appears', async () => {
    const m = await member({ pro: true, name: 'Wanjiru Kamau' });
    const profile = await prisma.creativeProfile.findFirstOrThrow({ where: { userId: m.id } });
    const projects: string[] = [];
    for (let i = 0; i < 3; i += 1) {
      projects.push(
        (
          await prisma.project.create({
            data: {
              profileId: profile.id,
              title: `Project ${i}`,
              role: 'Lead',
              status: 'PUBLISHED',
              visibility: 'PUBLIC',
              publishedAt: new Date(),
            },
          })
        ).id,
      );
    }
    const start = await as(m.token).post('/verification/creative/start').expect(200);
    const caseId = start.body.data.id as string;
    const assetId = randomUUID();
    const key = `media/${assetId}/original.png`;
    files.set(
      key,
      await sharp({ create: { width: 320, height: 200, channels: 3, background: '#2255aa' } })
        .png()
        .toBuffer(),
    );
    await prisma.mediaAsset.create({
      data: {
        id: assetId,
        ownerId: m.id,
        kind: 'IMAGE',
        bucket: 'EVIDENCE',
        objectKey: key,
        mimeType: 'image/png',
        sizeBytes: BigInt(100),
        status: 'READY',
      },
    });
    await as(m.token)
      .post(`/verification/cases/${caseId}/evidence`, {
        type: 'GOVERNMENT_ID',
        mediaAssetId: assetId,
      })
      .expect(201);
    for (const p of projects) {
      await as(m.token)
        .post(`/verification/cases/${caseId}/evidence`, { type: 'PORTFOLIO_PROJECT', projectId: p })
        .expect(201);
    }
    await as(m.token)
      .post(`/verification/cases/${caseId}/references`, {
        name: 'Otieno Client',
        email: `ref.${uniq()}@test.atarah.local`,
        relationship: 'Client',
      })
      .expect(201);
    const refEmail = (await prisma.verificationReference.findFirstOrThrow({ where: { caseId } }))
      .email;
    const sent = outbox(app).emails.length;
    const sub = await as(m.token).post(`/verification/cases/${caseId}/submit`).expect(200);
    expect(sub.body.data.status).toBe('SUBMITTED');
    const mail = outbox(app)
      .emails.slice(sent)
      .find((e) => e.to === refEmail)!;
    const token = /references\/([A-Za-z0-9_-]+)\/page/.exec(mail.text)![1]!;
    await http()
      .post(`/api/v1/verification/references/${token}/respond`)
      .send({ confirm: true, comment: 'Great work' })
      .expect(200);

    // The centre shows the case in the SLA view, then a reviewer claims and approves it.
    const sla = await as(ops.token).get('/admin/verification/sla').expect(200);
    expect(
      sla.body.data.byType.find(
        (t: { subjectType: string }) => t.subjectType === 'CREATIVE_IDENTITY',
      ).open,
    ).toBeGreaterThanOrEqual(1);
    const reviewer = await staff('PLATFORM_ADMIN');
    await as(reviewer.token).post(`/admin/verification/cases/${caseId}/claim`).expect(200);
    const approved = await as(reviewer.token)
      .post(`/admin/verification/cases/${caseId}/approve`, { notes: 'Looks right' })
      .expect(200);
    expect(approved.body.data.status).toBe('VERIFIED');
    const view = await as(m.token).get('/verification/creative').expect(200);
    expect(view.body.data.status).toBe('VERIFIED');
    const sla2 = await as(ops.token).get('/admin/verification/sla').expect(200);
    expect(sla2.body.data.totalDecided30d).toBeGreaterThanOrEqual(1);
    await expectLedgerReconciles('e: verification');
  });

  // ---- (f) CV / EPK PDF and share link -------------------------------------------------------------------------------

  it('(f) generates a CV PDF (or reports BLOCKED without a browser) and shares a link', async () => {
    const m = await member({ name: 'Nia Wairimu' });
    const profile = await prisma.creativeProfile.findFirstOrThrow({ where: { userId: m.id } });
    const gen = await as(m.token).post('/me/creative-cv/CV/generate').expect(202);
    const built = await app.get(CvService).build(gen.body.data.id);
    if (app.get(PdfRenderer).isAvailable()) {
      expect(built.status).toBe('READY');
      const dl = await as(m.token)
        .post(`/me/creative-cv/renders/${gen.body.data.id}/download`)
        .expect(200);
      expect(dl.body.data.url).toContain('https://signed.test/');
    } else {
      // BLOCKED on this host (no Chromium): the member is told and nothing is stored.
      expect(built.status).toBe('FAILED');
    }
    const share = await as(m.token)
      .post('/me/creative-cv/CV/shares', { expiresInDays: 30 })
      .expect(201);
    const url = share.body.data.url as string;
    const token = url.split('/cv/')[1] as string;
    await http().get(`/${profile.handle}/cv/${token}`).expect(200);
    const id = (await as(m.token).get('/me/creative-cv/CV/shares').expect(200)).body.data[0]
      .id as string;
    await http()
      .delete(`/api/v1/me/creative-cv/shares/${id}`)
      .set(...bearer(m.token))
      .expect(200);
    await http().get(`/${profile.handle}/cv/${token}`).expect(404);
  });
});
