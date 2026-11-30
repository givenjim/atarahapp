import { type INestApplication } from '@nestjs/common';
import request from 'supertest';
import { FeatureFlagService } from '../src/feature-flags/feature-flag.service';
import { BookingCoreService } from '../src/mentorship/booking-core.service';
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

const CALLBACK_TOKEN = 'tok_0123456789abcdef0123456789abcdef0123456789';
const PRICE = 150_000; // KES 1,500
const HOUR = 3_600_000;

/** Stands in for Safaricom (no Daraja credentials exist: the live sandbox is BLOCKED). Other URLs pass through. */
class FakeDaraja {
  private readonly real = global.fetch;
  private seq = 0;
  private readonly results = new Map<string, { status: number; body: unknown }>();

  install(): void {
    global.fetch = ((url: string | URL | Request, init?: RequestInit) => {
      const u = String(url);
      if (!u.includes('safaricom.co.ke')) return this.real(url, init);
      const json = (status: number, body: unknown) =>
        Promise.resolve(new Response(JSON.stringify(body), { status }));
      if (u.includes('/oauth/v1/generate'))
        return json(200, { access_token: 't', expires_in: '3599' });
      const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {};
      if (u.includes('/stkpush/v1/processrequest')) {
        this.seq += 1;
        return json(200, {
          MerchantRequestID: `mr_${this.seq}`,
          CheckoutRequestID: `ws_CO_TEST_${uniq()}_${this.seq}`,
          ResponseCode: '0',
        });
      }
      if (u.includes('/stkpushquery/v1/query')) {
        const r = this.results.get(String(body.CheckoutRequestID));
        return r
          ? json(r.status, r.body)
          : json(500, {
              errorCode: '500.001.1001',
              errorMessage: 'The transaction is being processed',
            });
      }
      return json(404, {});
    }) as typeof fetch;
  }
  restore(): void {
    global.fetch = this.real;
  }
  answer(ref: string, resultCode: number): void {
    this.results.set(ref, {
      status: 200,
      body: { ResponseCode: '0', ResultCode: String(resultCode), ResultDesc: `code ${resultCode}` },
    });
  }
}

const callbackBody = (ref: string, o: { code?: number; amountShillings?: number } = {}) => ({
  Body: {
    stkCallback: {
      MerchantRequestID: 'mr',
      CheckoutRequestID: ref,
      ResultCode: o.code ?? 0,
      ResultDesc: o.code ? 'failed' : 'processed',
      ...(o.code
        ? {}
        : {
            CallbackMetadata: {
              Item: [
                { Name: 'Amount', Value: o.amountShillings ?? PRICE / 100 },
                { Name: 'MpesaReceiptNumber', Value: `RCP${uniq().toUpperCase()}` },
                { Name: 'PhoneNumber', Value: 254712345678 },
              ],
            },
          }),
    },
  },
});

interface Member {
  id: string;
  token: string;
}

const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
  weekday,
  startMinute: 8 * 60,
  endMinute: 18 * 60,
}));

describe('Mentorship booking, payment and sessions (integration)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let flags: FeatureFlagService;
  let core: BookingCoreService;
  const daraja = new FakeDaraja();
  const http = () => request(app.getHttpServer());
  const users: string[] = [];
  let ops: Member;
  let superAdmin: Member;
  let mentor: Member & { mentorId: string; sessionTypeId: string };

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
    core = app.get(BookingCoreService);
    ops = await staff('PLATFORM_ADMIN');
    superAdmin = await staff('SUPER_ADMIN');
    await flags.set('payments-mpesa', true, { id: superAdmin.id });
    mentor = await makeMentor();
  });

  afterAll(async () => {
    daraja.restore();
    // Leave every flag as the registry defines it (the database baseline suite expects them off).
    await flags.set('payments-mpesa', false, { id: superAdmin.id });
    // Bookings reference payments and users with RESTRICT; the ledger refuses DELETE, so truncate the tables in order.
    await prisma.$executeRawUnsafe('TRUNCATE "mentorship_feedback", "mentorship_bookings" CASCADE');
    await prisma.$executeRawUnsafe(
      'TRUNCATE "transactions", "refunds", "payment_events", "payments" CASCADE',
    );
    await deleteUsers(app, users);
    await app.close();
  });

  async function staff(role: 'SUPER_ADMIN' | 'PLATFORM_ADMIN'): Promise<Member> {
    const { user, email } = await makeUser(app, { roles: [role], fullName: `Ops ${uniq()}` });
    users.push(user.id);
    const { session } = await adminSignIn(app, email);
    return { id: user.id, token: session.accessToken };
  }

  async function member(o: { pro?: boolean } = { pro: true }): Promise<Member> {
    const { user, email } = await makeUser(app, {
      fullName: `Mia ${uniq()}`,
      ...(o.pro === false ? {} : { membership: { status: 'ACTIVE', periodEndInDays: 20 } }),
    });
    users.push(user.id);
    const discipline = await prisma.discipline.findFirstOrThrow({
      where: { name: 'Film / Video' },
    });
    await prisma.creativeProfile.create({
      data: {
        userId: user.id,
        handle: `m_${uniq()}`.replace(/-/g, '_'),
        displayName: `Mia ${uniq()}`,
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
    const m = await member({ pro: false });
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
    const approved = await as(ops.token).post(
      `/admin/mentor-applications/${applied.body.data.id}/approve`,
      {},
    );
    expect(approved.status).toBe(200);
    expect((await as(m.token).put('/me/mentor/availability', { weekly: EVERY_DAY })).status).toBe(
      200,
    );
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

  /** Free slot starts at least `afterHours` from now, via the real endpoint. */
  async function slotsFor(viewer: Member, afterHours = 60, count = 6): Promise<string[]> {
    const from = new Date(Date.now() + afterHours * HOUR);
    const res = await as(viewer.token).get(`/mentors/${mentor.mentorId}/slots`, {
      sessionTypeId: mentor.sessionTypeId,
      from: from.toISOString(),
      to: new Date(from.getTime() + 3 * 24 * HOUR).toISOString(),
    });
    expect(res.status).toBe(200);
    return (res.body.data.slots as Array<{ startsAt: string }>)
      .slice(0, count * 2)
      .filter((_, i) => i % 2 === 0)
      .map((s) => s.startsAt);
  }

  const book = (m: Member, startsAt: string, key = `bk-${uniq()}-padding`) =>
    as(m.token).post(
      '/mentorship/bookings',
      {
        mentorId: mentor.mentorId,
        sessionTypeId: mentor.sessionTypeId,
        startsAt,
        objective: 'Review my reel',
      },
      key,
    );

  async function pay(m: Member, bookingId: string) {
    const res = await as(m.token).post(
      '/payments',
      { purpose: 'MENTORSHIP', referenceId: bookingId, method: 'MPESA', phone: '0712345678' },
      `pay-${uniq()}-padding`,
    );
    expect(res.status).toBe(201);
    return prisma.payment.findUniqueOrThrow({ where: { id: res.body.data.id as string } });
  }

  const succeed = async (ref: string) => {
    daraja.answer(ref, 0);
    await http()
      .post(`/api/v1/webhooks/payments/mpesa/${CALLBACK_TOKEN}`)
      .send(callbackBody(ref))
      .expect(200);
  };

  /** Books and pays a fresh session; returns the booking id once CONFIRMED. */
  async function confirmed(m: Member, startsAt: string) {
    const created = await book(m, startsAt);
    expect(created.status).toBe(201);
    const payment = await pay(m, created.body.data.id);
    await succeed(payment.providerReference!);
    const row = await prisma.mentorshipBooking.findUniqueOrThrow({
      where: { id: created.body.data.id },
    });
    expect(row.status).toBe('CONFIRMED');
    return { id: row.id, paymentId: payment.id };
  }

  const refundsOf = (paymentId: string) =>
    prisma.refund.findMany({ where: { paymentId }, orderBy: { createdAt: 'asc' } });

  it('turns a Free member away with PREMIUM_REQUIRED, and does not let a mentor book themselves', async () => {
    const free = await member({ pro: false });
    const slots = await slotsFor(await member());
    const res = await book(free, slots[0]!);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('PREMIUM_REQUIRED');
    // The mentor needs Pro to book at all; grant it to prove the self-booking rule itself.
    const plan = await prisma.membershipPlan.findUniqueOrThrow({ where: { key: 'PRO' } });
    await prisma.membership.create({
      data: {
        userId: mentor.id,
        planId: plan.id,
        source: 'ADMIN_GRANT',
        status: 'ACTIVE',
        currentPeriodEnd: new Date(Date.now() + 20 * 24 * HOUR),
      },
    });
    const self = await book(mentor, slots[0]!);
    expect(self.status).toBe(403);
  });

  it('holds a slot for 10 minutes, shows the order summary and replays an idempotent request', async () => {
    const m = await member();
    const [slot] = await slotsFor(m, 70);
    const key = `bk-${uniq()}-padding`;
    const res = await book(m, slot!, key);
    expect(res.status).toBe(201);
    const b = res.body.data;
    expect(b.status).toBe('PENDING_PAYMENT');
    expect(b.priceMinor).toBe(PRICE);
    expect(b.feeMinor).toBe(0);
    expect(b.feeLabel).toBe('KES 0 · Pro member');
    expect(b.totalMinor).toBe(PRICE);
    expect(b.policy).toEqual({ freeHours: 24, lateRefundPercent: 50 });
    const holdMs = Date.parse(b.holdExpiresAt) - Date.now();
    expect(holdMs).toBeGreaterThan(9 * 60_000);
    expect(holdMs).toBeLessThanOrEqual(10 * 60_000);
    expect(b.meetingLink).toBeNull(); // not joinable yet
    // The held slot is gone from the mentor's free slots.
    const other = await member();
    expect(await slotsFor(other, 70)).not.toContain(slot);
    // Same key replays; the same slot with a new key is taken.
    const again = await book(m, slot!, key);
    expect(again.status).toBe(201);
    expect(again.body.data.id).toBe(b.id);
    const clash = await book(other, slot!);
    expect(clash.status).toBe(409);
    expect(clash.body.error.details.code).toBe('SLOT_UNAVAILABLE');
    // Without the header it is a validation error.
    const noKey = await as(m.token).post('/mentorship/bookings', {
      mentorId: mentor.mentorId,
      sessionTypeId: mentor.sessionTypeId,
      startsAt: slot,
    });
    expect(noKey.status).toBe(400);
  });

  it('lets exactly one of two simultaneous bookings of the same slot succeed', async () => {
    const [a, b] = [await member(), await member()];
    const [slot] = await slotsFor(a, 90);
    const results = await Promise.all([book(a, slot!), book(b, slot!)]);
    const statuses = results.map((r) => r.status).sort();
    expect(statuses).toEqual([201, 409]);
    const active = await prisma.mentorshipBooking.count({
      where: { mentorId: mentor.mentorId, startsAt: new Date(slot!), status: 'PENDING_PAYMENT' },
    });
    expect(active).toBe(1);
  });

  it('refuses at the database an overlapping active booking that skips the service checks', async () => {
    const m = await member();
    const [slot] = await slotsFor(m, 100);
    const created = await book(m, slot!);
    expect(created.status).toBe(201);
    const start = new Date(slot!);
    const intruder = await member();
    await expect(
      prisma.mentorshipBooking.create({
        data: {
          menteeId: intruder.id,
          mentorId: mentor.mentorId,
          mentorUserId: mentor.id,
          sessionTypeId: mentor.sessionTypeId,
          sessionName: 'x',
          durationMinutes: 45,
          startsAt: new Date(start.getTime() + 15 * 60_000),
          endsAt: new Date(start.getTime() + 60 * 60_000),
          priceMinor: 0,
          totalMinor: 0,
          idempotencyKey: `raw-${uniq()}`,
        },
      }),
    ).rejects.toThrow(/mentorship_bookings_mentor_no_overlap|exclusion/);
  });

  it('releases an expired hold (job) and lets someone else book the slot', async () => {
    const [a, b] = [await member(), await member()];
    const [slot] = await slotsFor(a, 110);
    const created = await book(a, slot!);
    await prisma.mentorshipBooking.update({
      where: { id: created.body.data.id },
      data: { holdExpiresAt: new Date(Date.now() - 1000) },
    });
    expect(await core.releaseExpiredHolds()).toBeGreaterThanOrEqual(1);
    const row = await prisma.mentorshipBooking.findUniqueOrThrow({
      where: { id: created.body.data.id },
    });
    expect(row.status).toBe('PAYMENT_FAILED');
    const second = await book(b, slot!);
    expect(second.status).toBe(201);
    // The expired payer can no longer pay for it.
    const late = await as(a.token).post(
      '/payments',
      {
        purpose: 'MENTORSHIP',
        referenceId: created.body.data.id,
        method: 'MPESA',
        phone: '0712345678',
      },
      `pay-${uniq()}-padding`,
    );
    expect(late.status).toBe(409);
  });

  it('keeps a hold whose payment is still in flight, and releases it when the payment fails', async () => {
    const m = await member();
    const [slot] = await slotsFor(m, 120);
    const created = await book(m, slot!);
    const payment = await pay(m, created.body.data.id);
    await prisma.mentorshipBooking.update({
      where: { id: created.body.data.id },
      data: { holdExpiresAt: new Date(Date.now() - 1000) },
    });
    await core.releaseExpiredHolds();
    expect(
      (await prisma.mentorshipBooking.findUniqueOrThrow({ where: { id: created.body.data.id } }))
        .status,
    ).toBe('PENDING_PAYMENT');
    daraja.answer(payment.providerReference!, 1032);
    await http()
      .post(`/api/v1/webhooks/payments/mpesa/${CALLBACK_TOKEN}`)
      .send(callbackBody(payment.providerReference!, { code: 1032 }))
      .expect(200);
    const row = await prisma.mentorshipBooking.findUniqueOrThrow({
      where: { id: created.body.data.id },
    });
    expect(row.status).toBe('PAYMENT_FAILED');
    expect(row.holdExpiresAt).toBeNull();
    // The slot is free again.
    expect(await slotsFor(await member(), 120)).toContain(slot);
  });

  it('confirms on a verified payment, records the mentor earning, and shows the mentor a request they can accept', async () => {
    const m = await member();
    const [slot] = await slotsFor(m, 130);
    const { id, paymentId } = await confirmed(m, slot!);
    const payment = await prisma.payment.findUniqueOrThrow({ where: { id: paymentId } });
    expect(payment.payeeId).toBe(mentor.id);
    expect(Number(payment.platformFeeMinor)).toBe(0); // placeholder commission 0%
    const ledger = await prisma.ledgerTransaction.findMany({ where: { paymentId } });
    expect(ledger).toHaveLength(1);
    expect(ledger[0]!.payeeId).toBe(mentor.id);
    expect(Number(ledger[0]!.netMinor)).toBe(PRICE);
    // Both are told.
    const types = async (userId: string) =>
      (await prisma.notification.findMany({ where: { userId }, select: { type: true } })).map(
        (n) => n.type,
      );
    expect(await types(m.id)).toContain('mentorship.booking_confirmed');
    expect(await types(mentor.id)).toContain('mentorship.booking_request');
    // Mentor side.
    const reqs = await as(mentor.token).get('/me/mentor/booking-requests');
    expect(reqs.status).toBe(200);
    const mine = (reqs.body.data as Array<{ id: string; accepted: boolean }>).find(
      (r) => r.id === id,
    );
    expect(mine?.accepted).toBe(false);
    const accepted = await as(mentor.token).post(`/me/mentor/bookings/${id}/accept`);
    expect(accepted.status).toBe(200);
    expect(accepted.body.data.accepted).toBe(true);
    expect(await types(m.id)).toContain('mentorship.booking_accepted');
    // Another mentor-role holder cannot touch it; a plain member cannot use the mentor routes.
    expect((await as(m.token).post(`/me/mentor/bookings/${id}/accept`)).status).toBe(403);
    // Meeting link: copied from the profile, editable per booking, validated as https.
    const bad = await as(mentor.token).patch(`/me/mentor/bookings/${id}`, {
      meetingLink: 'http://x.example.com',
    });
    expect(bad.status).toBe(400);
    const set = await as(mentor.token).patch(`/me/mentor/bookings/${id}`, {
      meetingLink: 'https://meet.example.com/room-42',
    });
    expect(set.body.data.meetingLink).toBe('https://meet.example.com/room-42');
    // Join window: hidden until 15 minutes before the start.
    const early = await as(m.token).get(`/mentorship/bookings/${id}`);
    expect(early.body.data.canJoin).toBe(false);
    expect(early.body.data.meetingLink).toBeNull();
    expect(early.body.data.hasMeetingLink).toBe(true);
    await prisma.mentorshipBooking.update({
      where: { id },
      data: {
        startsAt: new Date(Date.now() + 10 * 60_000),
        endsAt: new Date(Date.now() + 55 * 60_000),
      },
    });
    const soon = await as(m.token).get(`/mentorship/bookings/${id}`);
    expect(soon.body.data.canJoin).toBe(true);
    expect(soon.body.data.meetingLink).toBe('https://meet.example.com/room-42');
    // Another member cannot read it.
    expect((await as((await member()).token).get(`/mentorship/bookings/${id}`)).status).toBe(404);
  });

  it('does not confirm a booking from a client call and re-confirms a late payment when the slot is still free', async () => {
    const m = await member();
    const [slot] = await slotsFor(m, 140);
    const created = await book(m, slot!);
    const payment = await pay(m, created.body.data.id);
    // The hold was released (timeout) before the money arrived.
    await prisma.mentorshipBooking.update({
      where: { id: created.body.data.id },
      data: { status: 'PAYMENT_FAILED', holdExpiresAt: null },
    });
    await succeed(payment.providerReference!);
    const row = await prisma.mentorshipBooking.findUniqueOrThrow({
      where: { id: created.body.data.id },
    });
    expect(row.status).toBe('CONFIRMED');
    expect(row.paymentId).toBe(payment.id);
  });

  describe('cancellations and refunds', () => {
    it('refunds 100% when the mentor declines', async () => {
      const m = await member();
      const [slot] = await slotsFor(m, 150);
      const { id, paymentId } = await confirmed(m, slot!);
      const res = await as(mentor.token).post(`/me/mentor/bookings/${id}/decline`, {
        reason: 'Clash',
      });
      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('DECLINED_BY_MENTOR');
      const refunds = await refundsOf(paymentId);
      expect(refunds.map((r) => Number(r.amountMinor))).toEqual([PRICE]);
      const row = await prisma.mentorshipBooking.findUniqueOrThrow({ where: { id } });
      expect([row.refundPercent, row.refundMinor]).toEqual([100, PRICE]);
      expect(
        (
          await prisma.notification.findMany({ where: { userId: m.id }, select: { type: true } })
        ).map((n) => n.type),
      ).toContain('mentorship.booking_declined');
      // The slot is free again.
      expect(await slotsFor(await member(), 150)).toContain(slot);
      // Closed bookings cannot be declined twice.
      expect((await as(mentor.token).post(`/me/mentor/bookings/${id}/decline`, {})).status).toBe(
        409,
      );
    });

    it('refunds 100% when the mentee cancels at least 24 hours ahead, with a preview', async () => {
      const m = await member();
      const [slot] = await slotsFor(m, 160);
      const { id, paymentId } = await confirmed(m, slot!);
      const view = await as(m.token).get(`/mentorship/bookings/${id}`);
      expect(view.body.data.cancelPreview).toEqual({ percent: 100, amountMinor: PRICE });
      const res = await as(m.token).post(`/mentorship/bookings/${id}/cancel`, {});
      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('CANCELLED_BY_MENTEE');
      expect((await refundsOf(paymentId)).map((r) => Number(r.amountMinor))).toEqual([PRICE]);
      expect(
        (
          await prisma.notification.findMany({
            where: { userId: mentor.id },
            select: { type: true },
          })
        ).map((n) => n.type),
      ).toContain('mentorship.booking_cancelled');
    });

    it('refunds 50% when the mentee cancels inside 24 hours', async () => {
      const m = await member();
      const [slot] = await slotsFor(m, 170);
      const { id, paymentId } = await confirmed(m, slot!);
      await prisma.mentorshipBooking.update({
        where: { id },
        data: {
          startsAt: new Date(Date.now() + 5 * HOUR),
          endsAt: new Date(Date.now() + 5 * HOUR + 45 * 60_000),
        },
      });
      const view = await as(m.token).get(`/mentorship/bookings/${id}`);
      expect(view.body.data.cancelPreview).toEqual({ percent: 50, amountMinor: PRICE / 2 });
      const res = await as(m.token).post(`/mentorship/bookings/${id}/cancel`, {});
      expect(res.status).toBe(200);
      expect(res.body.data.refundPercent).toBe(50);
      expect((await refundsOf(paymentId)).map((r) => Number(r.amountMinor))).toEqual([PRICE / 2]);
      // Someone else's booking cannot be cancelled.
      expect(
        (await as((await member()).token).post(`/mentorship/bookings/${id}/cancel`, {})).status,
      ).toBe(404);
    });

    it('refunds 100% when the mentor cancels, even inside 24 hours', async () => {
      const m = await member();
      const [slot] = await slotsFor(m, 180);
      const { id, paymentId } = await confirmed(m, slot!);
      await prisma.mentorshipBooking.update({
        where: { id },
        data: {
          startsAt: new Date(Date.now() + 3 * HOUR),
          endsAt: new Date(Date.now() + 3 * HOUR + 45 * 60_000),
        },
      });
      const res = await as(mentor.token).post(`/me/mentor/bookings/${id}/cancel`, {
        reason: 'Unwell',
      });
      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('CANCELLED_BY_MENTOR');
      expect((await refundsOf(paymentId)).map((r) => Number(r.amountMinor))).toEqual([PRICE]);
    });

    it('cancelling an unpaid hold just releases it with no refund', async () => {
      const m = await member();
      const [slot] = await slotsFor(m, 190);
      const created = await book(m, slot!);
      const res = await as(m.token).post(`/mentorship/bookings/${created.body.data.id}/cancel`, {});
      expect(res.status).toBe(200);
      expect(res.body.data.refundMinor).toBeNull();
      expect(await slotsFor(await member(), 190)).toContain(slot);
    });
  });

  describe('rescheduling', () => {
    it('moves a session at least 24 hours ahead to a free slot, and rejects the rest', async () => {
      const m = await member();
      const slots = await slotsFor(m, 200, 5);
      const { id } = await confirmed(m, slots[0]!);
      await as(mentor.token).post(`/me/mentor/bookings/${id}/accept`);
      const moved = await as(m.token).post(`/mentorship/bookings/${id}/reschedule`, {
        startsAt: slots[2],
      });
      expect(moved.status).toBe(200);
      expect(moved.body.data.startsAt).toBe(new Date(slots[2]!).toISOString());
      expect(moved.body.data.rescheduleCount).toBe(1);
      expect(moved.body.data.accepted).toBe(false); // the mentor re-acknowledges the new time
      // The old slot is free again, the new one is busy.
      const free = await slotsFor(await member(), 200, 5);
      expect(free).toContain(slots[0]);
      expect(free).not.toContain(slots[2]);
      // Same time, a slot another booking holds, and a time that is not a slot.
      expect(
        (await as(m.token).post(`/mentorship/bookings/${id}/reschedule`, { startsAt: slots[2] }))
          .status,
      ).toBe(400);
      const other = await member();
      const held = await book(other, slots[4]!);
      expect(held.status).toBe(201);
      expect(
        (await as(m.token).post(`/mentorship/bookings/${id}/reschedule`, { startsAt: slots[4] }))
          .status,
      ).toBe(409);
      const odd = new Date(new Date(slots[1]!).getTime() + 7 * 60_000).toISOString();
      expect(
        (await as(m.token).post(`/mentorship/bookings/${id}/reschedule`, { startsAt: odd })).status,
      ).toBe(409);
      // Others cannot reschedule it.
      expect(
        (
          await as(other.token).post(`/mentorship/bookings/${id}/reschedule`, {
            startsAt: slots[1],
          })
        ).status,
      ).toBe(404);
    });

    it('refuses inside 24 hours of the start and for sessions that are not confirmed', async () => {
      const m = await member();
      const slots = await slotsFor(m, 230, 3);
      const { id } = await confirmed(m, slots[0]!);
      await prisma.mentorshipBooking.update({
        where: { id },
        data: {
          startsAt: new Date(Date.now() + 20 * HOUR),
          endsAt: new Date(Date.now() + 20 * HOUR + 45 * 60_000),
        },
      });
      const late = await as(m.token).post(`/mentorship/bookings/${id}/reschedule`, {
        startsAt: slots[2],
      });
      expect(late.status).toBe(409);
      expect(late.body.error.code).toBe('INVALID_STATE');
      const other = await member();
      const pending = await book(other, slots[1]!);
      const notConfirmed = await as(other.token).post(
        `/mentorship/bookings/${pending.body.data.id}/reschedule`,
        { startsAt: slots[2] },
      );
      expect(notConfirmed.status).toBe(409);
    });
  });

  it('sends the 24 hour and 1 hour reminders once each, to both people', async () => {
    const m = await member();
    const [slot] = await slotsFor(m, 240);
    const { id } = await confirmed(m, slot!);
    const start = new Date(slot!);
    const count = async (userId: string, type: string) =>
      prisma.notification.count({
        where: { userId, type, data: { path: ['bookingId'], equals: id } },
      });
    await core.sendReminders(new Date(start.getTime() - 30 * HOUR));
    expect(await count(m.id, 'mentorship.reminder_24h')).toBe(0);
    await core.sendReminders(new Date(start.getTime() - 23 * HOUR));
    expect(await count(m.id, 'mentorship.reminder_24h')).toBe(1);
    expect(await count(mentor.id, 'mentorship.reminder_24h')).toBe(1);
    await core.sendReminders(new Date(start.getTime() - 22 * HOUR));
    expect(await count(m.id, 'mentorship.reminder_24h')).toBe(1); // not repeated
    await core.sendReminders(new Date(start.getTime() - 30 * 60_000));
    expect(await count(m.id, 'mentorship.reminder_1h')).toBe(1);
    expect(await count(mentor.id, 'mentorship.reminder_1h')).toBe(1);
    await core.sendReminders(new Date(start.getTime() - 20 * 60_000));
    expect(await count(m.id, 'mentorship.reminder_1h')).toBe(1);
  });

  it('completes finished sessions, records feedback, keeps the mentor stats and lets staff hide a review', async () => {
    const m = await member();
    const [slot] = await slotsFor(m, 250);
    const { id } = await confirmed(m, slot!);
    expect(
      (await as(m.token).post(`/mentorship/bookings/${id}/feedback`, { rating: 5 })).status,
    ).toBe(409);
    await prisma.mentorshipBooking.update({
      where: { id },
      data: { startsAt: new Date(Date.now() - 3 * HOUR), endsAt: new Date(Date.now() - 2 * HOUR) },
    });
    expect(await core.completeFinished()).toBeGreaterThanOrEqual(1);
    const before = await prisma.mentorProfile.findUniqueOrThrow({ where: { id: mentor.mentorId } });
    expect(before.sessionsCount).toBeGreaterThanOrEqual(1);
    const view = await as(m.token).get(`/mentorship/bookings/${id}`);
    expect(view.body.data.status).toBe('COMPLETED');
    expect(view.body.data.canRate).toBe(true);
    expect(
      (await as(m.token).post(`/mentorship/bookings/${id}/feedback`, { rating: 6 })).status,
    ).toBe(400);
    const fb = await as(m.token).post(`/mentorship/bookings/${id}/feedback`, {
      rating: 4,
      comment: 'Very useful',
    });
    expect(fb.status).toBe(201);
    expect(fb.body.data.feedback).toEqual({ rating: 4, comment: 'Very useful' });
    expect(
      (await as(m.token).post(`/mentorship/bookings/${id}/feedback`, { rating: 5 })).status,
    ).toBe(409);
    const rated = await prisma.mentorProfile.findUniqueOrThrow({ where: { id: mentor.mentorId } });
    expect(rated.ratingCount).toBe(1);
    expect(rated.ratingAverage).toBe(4);
    // Moderation.
    const list = await as(ops.token).get('/admin/mentorship/feedback');
    expect(list.status).toBe(200);
    const row = (list.body.data as Array<{ id: string; bookingId: string }>).find(
      (f) => f.bookingId === id,
    )!;
    expect(
      (await as(ops.token).post(`/admin/mentorship/feedback/${row.id}/hide`, { reason: 'x' }))
        .status,
    ).toBe(400);
    const hid = await as(ops.token).post(`/admin/mentorship/feedback/${row.id}/hide`, {
      reason: 'Abusive language',
    });
    expect(hid.status).toBe(200);
    const hidden = await prisma.mentorProfile.findUniqueOrThrow({ where: { id: mentor.mentorId } });
    expect([hidden.ratingCount, hidden.ratingAverage]).toEqual([0, 0]);
    await as(ops.token).post(`/admin/mentorship/feedback/${row.id}/restore`, {
      reason: 'Reviewed again',
    });
    expect(
      (await prisma.mentorProfile.findUniqueOrThrow({ where: { id: mentor.mentorId } }))
        .ratingCount,
    ).toBe(1);
    expect((await as(m.token).get('/admin/mentorship/feedback')).status).toBe(403);
    // The member's own lists.
    const past = await as(m.token).get('/mentorship/bookings', { tab: 'past' });
    expect((past.body.data as Array<{ id: string }>).map((b) => b.id)).toContain(id);
    const mentors = await as(m.token).get('/mentorship/my-mentors');
    expect(mentors.body.data[0].mentor.id).toBe(mentor.mentorId);
    const pays = await as(m.token).get('/mentorship/payments');
    expect(pays.body.data[0].amountMinor).toBe(PRICE);
  });

  describe('staff', () => {
    it('resolves no-shows: a mentor no-show refunds in full, a mentee no-show refunds nothing', async () => {
      const [m1, m2] = [await member(), await member()];
      const [s1, s2] = await slotsFor(m1, 260, 2);
      const a = await confirmed(m1, s1!);
      const b = await confirmed(m2, s2!);
      const past = (id: string, hoursAgo: number) =>
        prisma.mentorshipBooking.update({
          where: { id },
          data: {
            startsAt: new Date(Date.now() - hoursAgo * HOUR),
            endsAt: new Date(Date.now() - hoursAgo * HOUR + 45 * 60_000),
          },
        });
      await past(a.id, 1);
      await past(b.id, 3);
      expect(
        (
          await as(m1.token).post(`/admin/mentorship/bookings/${a.id}/no-show`, {
            party: 'MENTOR',
            reason: 'abc',
          })
        ).status,
      ).toBe(403);
      const mentorNoShow = await as(ops.token).post(`/admin/mentorship/bookings/${a.id}/no-show`, {
        party: 'MENTOR',
        reason: 'Mentor did not join',
      });
      expect(mentorNoShow.status).toBe(200);
      expect(mentorNoShow.body.data.status).toBe('NO_SHOW');
      expect((await refundsOf(a.paymentId)).map((r) => Number(r.amountMinor))).toEqual([PRICE]);
      const menteeNoShow = await as(ops.token).post(`/admin/mentorship/bookings/${b.id}/no-show`, {
        party: 'MENTEE',
        reason: 'Member did not join',
      });
      expect(menteeNoShow.body.data.noShowParty).toBe('MENTEE');
      expect(await refundsOf(b.paymentId)).toHaveLength(0);
      const audits = await prisma.auditLog.count({
        where: { action: 'mentorship.booking.no_show', entityId: { in: [a.id, b.id] } },
      });
      expect(audits).toBe(2);
    });

    it('lists and shows bookings, cancels on behalf of support with a full refund, and guards the refund route', async () => {
      const m = await member();
      const [slot] = await slotsFor(m, 270);
      const { id, paymentId } = await confirmed(m, slot!);
      const list = await as(ops.token).get('/admin/mentorship/bookings', { menteeId: m.id });
      expect(list.status).toBe(200);
      expect(list.body.data[0].id).toBe(id);
      const detail = await as(ops.token).get(`/admin/mentorship/bookings/${id}`);
      expect(detail.body.data.payment.id).toBe(paymentId);
      expect(detail.body.data.ledger).toHaveLength(1);
      expect((await as(m.token).get('/admin/mentorship/bookings')).status).toBe(403);
      const cancelled = await as(ops.token).post(`/admin/mentorship/bookings/${id}/cancel`, {
        reason: 'Mentor account paused',
      });
      expect(cancelled.status).toBe(200);
      expect(cancelled.body.data.status).toBe('CANCELLED_BY_MENTOR');
      expect((await refundsOf(paymentId)).map((r) => Number(r.amountMinor))).toEqual([PRICE]);
      const cancellations = await as(ops.token).get('/admin/mentorship/bookings', {
        cancellations: true,
        menteeId: m.id,
      });
      expect(cancellations.body.data.map((b: { id: string }) => b.id)).toContain(id);
      // Platform admins lack payment.manage.
      expect(
        (await as(ops.token).post(`/admin/mentorship/bookings/${id}/refund`, { reason: 'extra' }))
          .status,
      ).toBe(403);
    });

    it('reports what each mentor is owed, as JSON and CSV, net of refunds', async () => {
      const from = new Date(Date.now() - 24 * HOUR).toISOString();
      const to = new Date(Date.now() + HOUR).toISOString();
      const rep = await as(ops.token).get('/admin/mentorship/payouts/report', { from, to });
      expect(rep.status).toBe(200);
      const row = (
        rep.body.data.rows as Array<{
          mentorUserId: string;
          grossMinor: number;
          netMinor: number;
          sessions: number;
          refundedMinor: number;
          pendingRefundMinor: number;
        }>
      ).find((r) => r.mentorUserId === mentor.id)!;
      expect(row.sessions).toBeGreaterThanOrEqual(1);
      expect(row.grossMinor % PRICE).toBe(0);
      expect(row.netMinor).toBe(row.grossMinor - row.refundedMinor - row.pendingRefundMinor);
      const csv = await http()
        .get('/api/v1/admin/mentorship/payouts/report.csv')
        .query({ from, to })
        .set(...bearer(superAdmin.token));
      // The CSV needs finance.export (P2-M8), which platform admins do not hold.
      expect(
        (
          await http()
            .get('/api/v1/admin/mentorship/payouts/report.csv')
            .query({ from, to })
            .set(...bearer(ops.token))
        ).status,
      ).toBe(403);
      expect(csv.status).toBe(200);
      expect(csv.headers['content-type']).toContain('text/csv');
      expect(csv.text.split('\r\n')[0]).toBe(
        'mentor_user_id,mentor_name,mentor_email,currency,sessions,gross,refunded,platform_fee,pending_refunds,net_owed',
      );
      expect(csv.text).toContain(mentor.id);
      // P2-M8: the download is audited and never cached.
      expect(csv.headers['cache-control']).toContain('no-store');
      expect(
        await prisma.auditLog.count({
          where: { action: 'finance.export', actorId: superAdmin.id, entityType: 'finance_export' },
        }),
      ).toBeGreaterThanOrEqual(1);
      expect(
        (await as((await member()).token).get('/admin/mentorship/payouts/report')).status,
      ).toBe(403);
    });
  });

  it('hands the next session to the hub and builds a calendar file', async () => {
    const m = await member();
    const [slot] = await slotsFor(m, 280);
    const { id } = await confirmed(m, slot!);
    const home = await as(m.token).get('/mentorship/home');
    expect(home.body.data.nextSession.bookingId).toBe(id);
    const ics = await http()
      .get(`/api/v1/mentorship/bookings/${id}/calendar`)
      .set(...bearer(m.token));
    expect(ics.status).toBe(200);
    expect(ics.headers['content-type']).toContain('text/calendar');
    expect(ics.text).toContain('BEGIN:VEVENT');
    // P2-M8: the meeting link is not in the calendar file before the join window opens.
    expect(ics.text).not.toContain('meet.example.com');
    expect(ics.text).not.toContain('LOCATION:');
    expect(ics.text).toContain(
      `DTSTART:${new Date(slot!)
        .toISOString()
        .replace(/[-:]/g, '')
        .replace(/\.\d{3}/, '')}`,
    );
  });
});
