import { type INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AccessService } from '../src/access/access.service';
import { DomainEventBus } from '../src/community-core/domain-events';
import { FeatureFlagService } from '../src/feature-flags/feature-flag.service';
import { MembershipClock } from '../src/membership/membership.clock';
import { MembershipService } from '../src/membership/membership.service';
import { PREMIUM_ROUTES } from '../src/membership/entitlements-audit.spec';
import { PrismaService } from '../src/prisma/prisma.service';
import { StorageService } from '../src/storage/storage.service';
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
const DAY = 24 * 3600 * 1000;

/** A minimal Safaricom: accepts the STK push and the token request, passes everything else (Supabase) through. */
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
          CheckoutRequestID: `ws_CO_TEST_${uniq()}_${this.seq}`,
          ResponseCode: '0',
        });
      }
      if (u.includes('/stkpushquery/v1/query')) {
        // The payments module trusts only a verified answer, so the provider confirms every query.
        return json(200, {
          ResponseCode: '0',
          ResultCode: '0',
          ResultDesc: 'The service request is processed successfully.',
        });
      }
      return json(500, { errorMessage: 'not mocked' });
    }) as typeof fetch;
  }

  restore(): void {
    global.fetch = this.real;
  }
}

const successCallback = (ref: string, shillings: number) => ({
  Body: {
    stkCallback: {
      MerchantRequestID: 'mr',
      CheckoutRequestID: ref,
      ResultCode: 0,
      ResultDesc: 'The service request is processed successfully.',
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

describe('Atarah Pro membership (integration)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let access: AccessService;
  let membership: MembershipService;
  let clock: MembershipClock;
  let flags: FeatureFlagService;
  let bus: DomainEventBus;
  const daraja = new FakeDaraja();
  const users: string[] = [];
  let admin: { id: string; token: string };
  const http = () => request(app.getHttpServer());

  const as = (token?: string) => {
    const wrap = (r: request.Test) => (token ? r.set(...bearer(token)) : r);
    return {
      get: (p: string, query: object = {}) => wrap(http().get(`/api/v1${p}`).query(query)),
      post: (p: string, b: object = {}, headers: Record<string, string> = {}) => {
        let r = http().post(`/api/v1${p}`).send(b);
        for (const [k, v] of Object.entries(headers)) r = r.set(k, v);
        return wrap(r);
      },
      put: (p: string, b: object = {}) => wrap(http().put(`/api/v1${p}`).send(b)),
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
    access = app.get(AccessService);
    membership = app.get(MembershipService);
    clock = app.get(MembershipClock);
    flags = app.get(FeatureFlagService);
    bus = app.get(DomainEventBus);
    // Object storage is a double here: the upload and download addresses are fixed strings.
    Object.assign(app.get(StorageService), {
      signedUploadUrl: async () => 'https://signed.test/put',
      signedDownloadUrl: async (_b: string, key: string) => `https://signed.test/${key}`,
    });
    admin = await staff('PLATFORM_ADMIN');
    await flags.set('payments-mpesa', true, { id: admin.id });
  });

  afterAll(async () => {
    clock.reset();
    daraja.restore();
    // Leave the flags as the registry defines them (the database baseline suite expects every flag off).
    await flags.set('payments-mpesa', false, { id: admin.id });
    await prisma.platformSetting.update({
      where: { key: 'membership.pro.price_minor' },
      data: { value: 120000 },
    });
    await prisma.$executeRawUnsafe(
      'TRUNCATE "transactions", "refunds", "payment_events", "payments" CASCADE',
    );
    await deleteUsers(app, users);
    await app.close();
  });

  afterEach(() => clock.reset());

  async function member(label = 'Member', opts: Parameters<typeof makeUser>[1] = {}) {
    const { user, email } = await makeUser(app, { fullName: `${label} ${uniq()}`, ...opts });
    users.push(user.id);
    return { id: user.id, token: (await loginMember(app, email)).accessToken };
  }

  async function staff(role: 'SUPER_ADMIN' | 'PLATFORM_ADMIN' | 'MODERATOR') {
    const { user, email } = await makeUser(app, { roles: [role], fullName: `Staff ${uniq()}` });
    users.push(user.id);
    const { session } = await adminSignIn(app, email);
    return { id: user.id, token: session.accessToken };
  }

  /** Starts a membership payment through the real endpoint and settles it with a verified-looking callback. */
  async function pay(m: { token: string }, shillings = 1200) {
    const res = await as(m.token).post(
      '/payments',
      { purpose: 'MEMBERSHIP', method: 'MPESA', phone: '0712345678' },
      { 'Idempotency-Key': `mem-${uniq()}-padding` },
    );
    if (res.status !== 201) return res;
    const row = await prisma.payment.findUniqueOrThrow({ where: { id: res.body.data.id } });
    await http()
      .post(`/api/v1/webhooks/payments/mpesa/${CALLBACK_TOKEN}`)
      .send(successCallback(row.providerReference!, shillings))
      .expect(200);
    return res;
  }

  const current = (userId: string) =>
    prisma.membership.findFirstOrThrow({ where: { userId }, orderBy: { startsAt: 'desc' } });
  const eventTypes = async (userId: string) =>
    (
      await prisma.membershipEvent.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } })
    ).map((e) => e.type);
  const run = (userId: string) => membership.runLifecycle(undefined, { userId });
  const entitled = (userId: string, now?: Date) =>
    access.hasEntitlement(userId, 'MENTORSHIP_BOOKING', now);
  const view = async (m: { token: string }) =>
    (await as(m.token).get('/me/membership').expect(200)).body.data;

  // ---- the screen's data ------------------------------------------------------------------------

  it('shows a Free member the plan, the server price, the table and the scholarship option', async () => {
    const m = await member();
    const v = await view(m);
    expect(v).toMatchObject({
      plan: 'FREE',
      status: null,
      proPriceLabel: 'KES 1,200/month',
      priceMinor: 120000,
      currency: 'KES',
      canUpgrade: true,
      canCancel: false,
      canRenew: false,
      nextPayment: null,
    });
    expect(v.comparison).toHaveLength(6);
    expect(v.scholarship).toMatchObject({ status: 'NONE', canApply: true });
    expect(v.scholarship.criteria.length).toBeGreaterThan(20);
    await as().get('/me/membership').expect(401);
  });

  // ---- upgrade ----------------------------------------------------------------------------------

  describe('upgrade', () => {
    it('charges the server price, starts Pro only after the verified callback, and opens the gates', async () => {
      const m = await member();
      expect(await entitled(m.id)).toBe(false);
      const res = await as(m.token)
        .post(
          '/payments',
          { purpose: 'MEMBERSHIP', method: 'MPESA', phone: '0712345678', sandboxAmountMinor: 100 },
          { 'Idempotency-Key': `mem-${uniq()}-padding` },
        )
        .expect(201);
      // A client cannot choose the amount: the price is the platform setting.
      expect(res.body.data).toMatchObject({
        amountMinor: 120000,
        purpose: 'MEMBERSHIP',
        status: 'PENDING',
      });
      expect(await entitled(m.id)).toBe(false);
      expect(await prisma.membership.count({ where: { userId: m.id } })).toBe(0);

      const row = await prisma.payment.findUniqueOrThrow({ where: { id: res.body.data.id } });
      await http()
        .post(`/api/v1/webhooks/payments/mpesa/${CALLBACK_TOKEN}`)
        .send(successCallback(row.providerReference!, 1200))
        .expect(200);

      const ms = await current(m.id);
      expect(ms).toMatchObject({ status: 'ACTIVE', source: 'PAID' });
      const days = (ms.currentPeriodEnd!.getTime() - Date.now()) / DAY;
      expect(days).toBeGreaterThan(27);
      expect(days).toBeLessThan(32);
      expect(await entitled(m.id)).toBe(true);
      const v = await view(m);
      expect(v).toMatchObject({
        plan: 'PRO',
        status: 'ACTIVE',
        source: 'PAID',
        canCancel: true,
        willRenew: true,
        canUpgrade: false,
      });
      expect(v.nextPayment.amountLabel).toBe('KES 1,200');
      expect(v.lastPayment.amountLabel).toBe('KES 1,200');
      expect(await eventTypes(m.id)).toEqual(['STARTED']);
    });

    it('refuses a second upgrade while Pro is running (double-upgrade protection)', async () => {
      const m = await member();
      await pay(m).then((r) => expect(r.status).toBe(201));
      const again = await as(m.token)
        .post(
          '/payments',
          { purpose: 'MEMBERSHIP', method: 'MPESA', phone: '0712345678' },
          { 'Idempotency-Key': `mem-${uniq()}-padding` },
        )
        .expect(409);
      expect(again.body.error.details).toMatchObject({ reason: 'ALREADY_PRO' });
      expect(await prisma.payment.count({ where: { payerId: m.id } })).toBe(1);
    });

    it('refuses a second prompt while the first is open', async () => {
      const m = await member();
      await as(m.token)
        .post(
          '/payments',
          { purpose: 'MEMBERSHIP', method: 'MPESA', phone: '0712345678' },
          { 'Idempotency-Key': `mem-${uniq()}-padding` },
        )
        .expect(201);
      const dup = await as(m.token)
        .post(
          '/payments',
          { purpose: 'MEMBERSHIP', method: 'MPESA', phone: '0712345678' },
          { 'Idempotency-Key': `mem-${uniq()}-padding` },
        )
        .expect(409);
      expect(dup.body.error.details.paymentId).toBeDefined();
    });

    it('applies a replayed PaymentSucceeded once', async () => {
      const m = await member();
      const res = await pay(m);
      const before = await current(m.id);
      const payment = await prisma.payment.findUniqueOrThrow({ where: { id: res.body.data.id } });
      const event = {
        type: 'PaymentSucceeded' as const,
        paymentId: payment.id,
        purpose: 'MEMBERSHIP' as const,
        referenceType: payment.referenceType,
        referenceId: payment.referenceId,
        payerId: m.id,
        amountMinor: 120000,
        currency: 'KES',
      };
      await bus.emit(event);
      await bus.emit(event);
      const after = await current(m.id);
      expect(after.currentPeriodEnd!.getTime()).toBe(before.currentPeriodEnd!.getTime());
      expect(await prisma.membership.count({ where: { userId: m.id } })).toBe(1);
      expect(await eventTypes(m.id)).toEqual(['STARTED']);
    });

    it('does not start Pro from a failed payment', async () => {
      const m = await member();
      const res = await as(m.token)
        .post(
          '/payments',
          { purpose: 'MEMBERSHIP', method: 'MPESA', phone: '0712345678' },
          { 'Idempotency-Key': `mem-${uniq()}-padding` },
        )
        .expect(201);
      const row = await prisma.payment.findUniqueOrThrow({ where: { id: res.body.data.id } });
      await http()
        .post(`/api/v1/webhooks/payments/mpesa/${CALLBACK_TOKEN}`)
        .send({
          Body: {
            stkCallback: {
              MerchantRequestID: 'mr',
              CheckoutRequestID: row.providerReference,
              ResultCode: 1032,
              ResultDesc: 'cancelled',
            },
          },
        })
        .expect(200);
      expect(await prisma.membership.count({ where: { userId: m.id } })).toBe(0);
      expect(await entitled(m.id)).toBe(false);
    });

    it('rejects the callback amount when it does not match the price', async () => {
      const m = await member();
      await pay(m, 50);
      expect(await prisma.membership.count({ where: { userId: m.id } })).toBe(0);
    });
  });

  // ---- lifecycle with time travel ---------------------------------------------------------------

  describe('lifecycle (time travel)', () => {
    it('reminds 3 days before, goes PAST_DUE at the end, renews by payment, then grace expiry closes the gates', async () => {
      const m = await member();
      await pay(m);
      const first = await current(m.id);
      const end1 = first.currentPeriodEnd!;

      // 10 days before the end: nothing to do.
      clock.travelTo(new Date(end1.getTime() - 10 * DAY));
      expect(await run(m.id)).toEqual({ reminded: 0, pastDue: 0, expired: 0 });
      // Renewal is not due yet: paying again is refused.
      await as(m.token)
        .post(
          '/payments',
          { purpose: 'MEMBERSHIP', method: 'MPESA', phone: '0712345678' },
          { 'Idempotency-Key': `mem-${uniq()}-padding` },
        )
        .expect(409);

      // 2 days before: the reminder goes out once.
      clock.travelTo(new Date(end1.getTime() - 2 * DAY));
      expect(await run(m.id)).toEqual({ reminded: 1, pastDue: 0, expired: 0 });
      expect(await run(m.id)).toEqual({ reminded: 0, pastDue: 0, expired: 0 });
      const reminder = await prisma.notification.findFirst({
        where: { userId: m.id, type: 'membership.reminder' },
      });
      expect(reminder?.body).toContain('M-Pesa');
      expect(await view(m)).toMatchObject({ canRenew: true });

      // One hour past the end: PAST_DUE, but Pro is still on for the 3 days of grace.
      const t1 = new Date(end1.getTime() + 3600_000);
      clock.travelTo(t1);
      expect(await run(m.id)).toEqual({ reminded: 0, pastDue: 1, expired: 0 });
      expect((await current(m.id)).status).toBe('PAST_DUE');
      expect(await entitled(m.id, t1)).toBe(true);
      expect(await run(m.id)).toEqual({ reminded: 0, pastDue: 0, expired: 0 });

      // The member renews with an STK prompt during grace: the period continues from the old end.
      await pay(m).then((r) => expect(r.status).toBe(201));
      const renewed = await current(m.id);
      expect(renewed.status).toBe('ACTIVE');
      expect(renewed.currentPeriodEnd!.getTime()).toBeGreaterThan(end1.getTime() + 27 * DAY);
      expect(renewed.renewalReminderSentAt).toBeNull();
      const end2 = renewed.currentPeriodEnd!;

      // Does not renew again: 1 hour past the second end it is PAST_DUE, 3 days later EXPIRED.
      clock.travelTo(new Date(end2.getTime() + 3600_000));
      expect((await run(m.id)).pastDue).toBe(1);
      const lastDay = new Date(end2.getTime() + 3 * DAY - 3600_000);
      clock.travelTo(lastDay);
      expect(await run(m.id)).toEqual({ reminded: 0, pastDue: 0, expired: 0 });
      expect(await entitled(m.id, lastDay)).toBe(true);
      const gone = new Date(end2.getTime() + 3 * DAY + 3600_000);
      clock.travelTo(gone);
      expect(await run(m.id)).toEqual({ reminded: 0, pastDue: 0, expired: 1 });
      expect((await current(m.id)).status).toBe('EXPIRED');
      expect(await entitled(m.id, gone)).toBe(false);
      expect(await eventTypes(m.id)).toEqual([
        'STARTED',
        'REMINDER_SENT',
        'PAST_DUE',
        'RENEWED',
        'PAST_DUE',
        'EXPIRED',
      ]);
      expect(await view(m)).toMatchObject({ plan: 'FREE', status: 'EXPIRED', canUpgrade: true });
    });

    it('lets an expired member upgrade again, as a new membership', async () => {
      const m = await member();
      await pay(m);
      const first = await current(m.id);
      clock.travelTo(new Date(first.currentPeriodEnd!.getTime() + 5 * DAY));
      await run(m.id); // PAST_DUE
      await run(m.id); // past the grace period too: EXPIRED
      expect((await current(m.id)).status).toBe('EXPIRED');
      clock.reset();
      await pay(m).then((r) => expect(r.status).toBe(201));
      const rows = await prisma.membership.findMany({
        where: { userId: m.id },
        orderBy: { startsAt: 'asc' },
      });
      expect(rows.map((r) => r.status)).toEqual(['EXPIRED', 'ACTIVE']);
      expect(await entitled(m.id)).toBe(true);
    });

    it('cancel keeps Pro until the period ends, blocks double payment, can be resumed, and then expires', async () => {
      const m = await member();
      await pay(m);
      const end = (await current(m.id)).currentPeriodEnd!;
      const cancelled = await as(m.token).post('/me/membership/cancel').expect(200);
      expect(cancelled.body.data).toMatchObject({
        plan: 'PRO',
        status: 'CANCELLED',
        canResume: true,
        canCancel: false,
        willRenew: false,
        nextPayment: null,
      });
      expect(await entitled(m.id)).toBe(true);
      // Cancelling twice is harmless.
      await as(m.token).post('/me/membership/cancel').expect(200);
      const blocked = await as(m.token)
        .post(
          '/payments',
          { purpose: 'MEMBERSHIP', method: 'MPESA', phone: '0712345678' },
          { 'Idempotency-Key': `mem-${uniq()}-padding` },
        )
        .expect(409);
      expect(blocked.body.error.details).toMatchObject({ reason: 'RESUME_INSTEAD' });

      const resumed = await as(m.token).post('/me/membership/resume').expect(200);
      expect(resumed.body.data).toMatchObject({
        status: 'ACTIVE',
        canCancel: true,
        willRenew: true,
      });
      await as(m.token).post('/me/membership/resume').expect(409);

      await as(m.token).post('/me/membership/cancel').expect(200);
      // Nothing happens at the end of the period except expiry; no reminder, no PAST_DUE.
      clock.travelTo(new Date(end.getTime() - 2 * DAY));
      expect(await run(m.id)).toEqual({ reminded: 0, pastDue: 0, expired: 0 });
      const after = new Date(end.getTime() + 3600_000);
      clock.travelTo(after);
      expect(await entitled(m.id, after)).toBe(false);
      expect(await run(m.id)).toEqual({ reminded: 0, pastDue: 0, expired: 1 });
      expect(await eventTypes(m.id)).toEqual([
        'STARTED',
        'CANCELLED',
        'RESUMED',
        'CANCELLED',
        'EXPIRED',
      ]);
    });

    it('cannot cancel Free or non-renewing Pro', async () => {
      const free = await member();
      await as(free.token).post('/me/membership/cancel').expect(409);
      const granted = await member('Granted', {
        membership: { status: 'ACTIVE', periodEndInDays: 20 },
      });
      await as(granted.token).post('/me/membership/cancel').expect(409);
    });

    it('ends Pro when the payment is fully refunded, once', async () => {
      const m = await member();
      const res = await pay(m);
      const payment = await prisma.payment.findUniqueOrThrow({ where: { id: res.body.data.id } });
      const event = {
        type: 'PaymentRefunded' as const,
        paymentId: payment.id,
        refundId: `refund-${uniq()}`,
        purpose: 'MEMBERSHIP' as const,
        referenceType: payment.referenceType,
        referenceId: payment.referenceId,
        payerId: m.id,
        amountMinor: 120000,
        fullyRefunded: true,
      };
      await bus.emit(event);
      await bus.emit(event);
      expect((await current(m.id)).status).toBe('EXPIRED');
      expect(await entitled(m.id)).toBe(false);
      expect(await eventTypes(m.id)).toEqual(['STARTED', 'REFUNDED']);
    });
  });

  // ---- every premium endpoint checks the entitlement on the server ------------------------------

  describe('premium endpoints', () => {
    const concrete = (p: string) =>
      p
        .replace(':id', '00000000-0000-4000-8000-000000000001')
        .replace(':skillId', '00000000-0000-4000-8000-000000000002');
    const call = (token: string, r: { method: string; path: string }) => {
      const url = `/${concrete(r.path)}`;
      return r.method === 'GET' ? as(token).get(url) : as(token).post(url, {});
    };

    it.each(PREMIUM_ROUTES)(
      '$method /$path answers PREMIUM_REQUIRED to Free, and not to Pro',
      async (route) => {
        const free = await member();
        const denied = await call(free.token, route);
        expect(denied.status).toBe(403);
        expect(denied.body.error).toMatchObject({
          code: 'PREMIUM_REQUIRED',
          details: { entitlement: route.entitlement },
        });

        const pro = await member('Pro', { membership: { status: 'ACTIVE', periodEndInDays: 20 } });
        const allowed = await call(pro.token, route);
        expect(allowed.body.error?.code).not.toBe('PREMIUM_REQUIRED');
      },
    );

    it('closes every premium endpoint again when Pro lapses', async () => {
      const cases: Array<
        [
          string,
          { status: 'ACTIVE' | 'PAST_DUE' | 'CANCELLED' | 'EXPIRED'; periodEndInDays: number },
        ]
      > = [
        ['expired', { status: 'EXPIRED', periodEndInDays: -1 }],
        ['active but past its end', { status: 'ACTIVE', periodEndInDays: -1 }],
        ['cancelled and past its end', { status: 'CANCELLED', periodEndInDays: -1 }],
        ['past due beyond the grace period', { status: 'PAST_DUE', periodEndInDays: -4 }],
      ];
      for (const [, membershipOpts] of cases) {
        const m = await member('Lapsed', { membership: membershipOpts });
        for (const route of PREMIUM_ROUTES) {
          const res = await call(m.token, route);
          expect([route.path, res.status, res.body.error?.code]).toEqual([
            route.path,
            403,
            'PREMIUM_REQUIRED',
          ]);
        }
      }
    });

    it('keeps Pro open while PAST_DUE inside the grace period and while CANCELLED inside the paid period', async () => {
      for (const o of [
        { status: 'PAST_DUE' as const, periodEndInDays: -1 },
        { status: 'CANCELLED' as const, periodEndInDays: 5 },
      ]) {
        const m = await member('Open', { membership: o });
        for (const route of PREMIUM_ROUTES) {
          const res = await call(m.token, route);
          expect(res.body.error?.code).not.toBe('PREMIUM_REQUIRED');
        }
      }
    });
  });

  // ---- scholarships -----------------------------------------------------------------------------

  describe('scholarships', () => {
    const form = {
      category: 'STUDENT',
      institution: 'University of Nairobi',
      statement: 'I study fine art and cannot afford a subscription right now.',
    };

    it('validates, takes one open application, and lets the member withdraw it', async () => {
      const m = await member();
      await as(m.token)
        .post('/me/scholarship', { ...form, statement: 'too short' })
        .expect(400);
      await as(m.token)
        .post('/me/scholarship', { ...form, category: 'WIZARD' })
        .expect(400);
      await as(m.token)
        .post('/me/scholarship', {
          ...form,
          evidenceMediaId: '00000000-0000-4000-8000-000000000009',
        })
        .expect(400);
      const ok = await as(m.token).post('/me/scholarship', form).expect(201);
      expect(ok.body.data).toMatchObject({
        status: 'SUBMITTED',
        category: 'STUDENT',
        hasEvidence: false,
      });
      await as(m.token).post('/me/scholarship', form).expect(409);
      expect((await view(m)).scholarship).toMatchObject({ status: 'SUBMITTED', canApply: false });
      await as(m.token).post('/me/scholarship/withdraw').expect(200);
      expect((await view(m)).scholarship).toMatchObject({ status: 'WITHDRAWN', canApply: true });
      await as(m.token).post('/me/scholarship/withdraw').expect(404);
    });

    it('does not take an application from a member who already has Pro', async () => {
      const m = await member('Pro', { membership: { status: 'ACTIVE', periodEndInDays: 20 } });
      await as(m.token).post('/me/scholarship', form).expect(409);
    });

    it('stores evidence privately: the upload address comes from the evidence bucket', async () => {
      const m = await member();
      const up = await as(m.token)
        .post('/me/scholarship/evidence', {
          kind: 'DOCUMENT',
          mimeType: 'application/pdf',
          sizeBytes: 1000,
        })
        .expect(201);
      expect(up.body.data.uploadUrl).toBeDefined();
      const asset = await prisma.mediaAsset.findUniqueOrThrow({ where: { id: up.body.data.id } });
      expect(asset.bucket).toBe('EVIDENCE');
      // Not yet uploaded, so it cannot be attached.
      await as(m.token)
        .post('/me/scholarship', { ...form, evidenceMediaId: asset.id })
        .expect(400);
      await prisma.mediaAsset.update({ where: { id: asset.id }, data: { status: 'READY' } });
      const sent = await as(m.token)
        .post('/me/scholarship', { ...form, evidenceMediaId: asset.id })
        .expect(201);
      expect(sent.body.data.hasEvidence).toBe(true);
      // Someone else's evidence cannot be attached.
      const other = await member();
      await as(other.token)
        .post('/me/scholarship', { ...form, evidenceMediaId: asset.id })
        .expect(400);
    });

    it('staff cannot decide their own scholarship application or grant themselves Pro (P2-M8)', async () => {
      const own = await as(admin.token).post('/me/scholarship', form).expect(201);
      const id = own.body.data.id as string;
      await as(admin.token).post(`/admin/scholarships/${id}/approve`, { note: 'self' }).expect(403);
      await as(admin.token).post(`/admin/scholarships/${id}/reject`, { note: 'self' }).expect(403);
      await as(admin.token)
        .post('/admin/memberships/grant', {
          userId: admin.id,
          months: 1,
          reason: 'Granting myself',
        })
        .expect(403);
      expect(await entitled(admin.id)).toBe(false);
      await as(admin.token).post('/me/scholarship/withdraw').expect(200);
    });

    it('approval grants Pro with the SCHOLARSHIP source for 6 months; the grant expires without a grace period', async () => {
      const m = await member();
      const app1 = await as(m.token).post('/me/scholarship', form).expect(201);
      const id = app1.body.data.id as string;

      const queue = await as(admin.token).get('/admin/scholarships').expect(200);
      expect(queue.body.data.map((a: { id: string }) => a.id)).toContain(id);
      const detail = await as(admin.token).get(`/admin/scholarships/${id}`).expect(200);
      expect(detail.body.data).toMatchObject({
        applicantId: m.id,
        status: 'SUBMITTED',
        alreadyEntitled: false,
      });

      await as(admin.token).post(`/admin/scholarships/${id}/approve`, {}).expect(400); // a note is required
      await as(m.token).post(`/admin/scholarships/${id}/approve`, { note: 'ok' }).expect(403);
      const approved = await as(admin.token)
        .post(`/admin/scholarships/${id}/approve`, { note: 'Welcome aboard' })
        .expect(200);
      expect(approved.body.data).toMatchObject({ status: 'APPROVED', grantedMonths: 6 });
      await as(admin.token)
        .post(`/admin/scholarships/${id}/approve`, { note: 'again' })
        .expect(409);

      const ms = await current(m.id);
      expect(ms).toMatchObject({ source: 'SCHOLARSHIP', status: 'ACTIVE' });
      const months = (ms.currentPeriodEnd!.getTime() - Date.now()) / DAY;
      expect(months).toBeGreaterThan(178);
      expect(months).toBeLessThan(186);
      expect(await entitled(m.id)).toBe(true);
      const v = await view(m);
      expect(v).toMatchObject({
        plan: 'PRO',
        source: 'SCHOLARSHIP',
        canCancel: false,
        willRenew: false,
        nextPayment: null,
      });
      expect(v.scholarship).toMatchObject({ status: 'APPROVED', decisionNote: 'Welcome aboard' });
      // A scholarship member cannot also pay while it runs.
      await as(m.token)
        .post(
          '/payments',
          { purpose: 'MEMBERSHIP', method: 'MPESA', phone: '0712345678' },
          { 'Idempotency-Key': `mem-${uniq()}-padding` },
        )
        .expect(409);
      expect(
        await prisma.notification.count({
          where: { userId: m.id, type: 'membership.scholarship' },
        }),
      ).toBe(1);

      // Expiry: reminder 3 days before, then EXPIRED straight away (no PAST_DUE for a grant).
      const end = ms.currentPeriodEnd!;
      clock.travelTo(new Date(end.getTime() - 2 * DAY));
      expect((await run(m.id)).reminded).toBe(1);
      const after = new Date(end.getTime() + 3600_000);
      clock.travelTo(after);
      expect(await run(m.id)).toEqual({ reminded: 0, pastDue: 0, expired: 1 });
      expect(await entitled(m.id, after)).toBe(false);
      expect(await eventTypes(m.id)).toEqual(['GRANTED', 'REMINDER_SENT', 'EXPIRED']);
    });

    it('rejection needs a note, tells the member, and lets them apply again later', async () => {
      const m = await member();
      const id = (await as(m.token).post('/me/scholarship', form).expect(201)).body.data
        .id as string;
      await as(admin.token).post(`/admin/scholarships/${id}/reject`, {}).expect(400);
      const res = await as(admin.token)
        .post(`/admin/scholarships/${id}/reject`, { note: 'Please add proof of enrolment.' })
        .expect(200);
      expect(res.body.data.status).toBe('REJECTED');
      expect(await entitled(m.id)).toBe(false);
      expect((await view(m)).scholarship).toMatchObject({
        status: 'REJECTED',
        canApply: true,
        decisionNote: 'Please add proof of enrolment.',
      });
      await as(admin.token).post(`/admin/scholarships/${id}/reject`, { note: 'again' }).expect(409);
      await as(m.token).post('/me/scholarship', form).expect(201);
    });

    it('opens evidence for staff with a short-lived address and an audit record', async () => {
      const m = await member();
      const up = await as(m.token)
        .post('/me/scholarship/evidence', {
          kind: 'DOCUMENT',
          mimeType: 'application/pdf',
          sizeBytes: 1000,
        })
        .expect(201);
      await prisma.mediaAsset.update({ where: { id: up.body.data.id }, data: { status: 'READY' } });
      const id = (
        await as(m.token)
          .post('/me/scholarship', { ...form, evidenceMediaId: up.body.data.id })
          .expect(201)
      ).body.data.id as string;
      const res = await as(admin.token).get(`/admin/scholarships/${id}/evidence`).expect(200);
      expect(res.body.data.url).toContain('http');
      expect(
        await prisma.auditLog.count({
          where: { action: 'scholarship.evidence.view', entityId: id },
        }),
      ).toBe(1);
      await as(m.token).get(`/admin/scholarships/${id}/evidence`).expect(403);
    });
  });

  // ---- admin ------------------------------------------------------------------------------------

  describe('admin', () => {
    it('is closed to members and to staff without membership.manage', async () => {
      const m = await member();
      const mod = await staff('MODERATOR');
      for (const token of [m.token, mod.token]) {
        await as(token).get('/admin/memberships').expect(403);
        await as(token).get('/admin/memberships/report').expect(403);
        await as(token).get('/admin/scholarships').expect(403);
        await as(token).get('/admin/membership-plan').expect(403);
      }
      await as().get('/admin/memberships').expect(401);
    });

    it('grants, extends and revokes with a reason, keeps history, and audits each action', async () => {
      const m = await member('Grantee');
      await as(admin.token)
        .post('/admin/memberships/grant', { userId: m.id, months: 2 })
        .expect(400); // reason required
      const granted = await as(admin.token)
        .post('/admin/memberships/grant', {
          userId: m.id,
          months: 2,
          reason: 'Partner programme pilot',
        })
        .expect(200);
      expect(granted.body.data).toMatchObject({
        source: 'ADMIN_GRANT',
        status: 'ACTIVE',
        entitled: true,
        userId: m.id,
      });
      const id = granted.body.data.id as string;
      expect(await entitled(m.id)).toBe(true);
      await as(admin.token)
        .post('/admin/memberships/grant', { userId: m.id, months: 1, reason: 'again please' })
        .expect(409);

      const before = new Date(granted.body.data.currentPeriodEnd as string).getTime();
      const ext = await as(admin.token)
        .post(`/admin/memberships/${id}/extend`, { days: 10, reason: 'Programme extended' })
        .expect(200);
      expect(new Date(ext.body.data.currentPeriodEnd as string).getTime() - before).toBe(10 * DAY);
      await as(admin.token)
        .post(`/admin/memberships/${id}/extend`, { days: 0, reason: 'zero' })
        .expect(400);

      const found = await as(admin.token)
        .get('/admin/memberships', { q: 'Grantee', source: 'ADMIN_GRANT' })
        .expect(200);
      expect(found.body.data.map((x: { id: string }) => x.id)).toContain(id);

      await as(m.token).post(`/admin/memberships/${id}/revoke`, { reason: 'x' }).expect(403);
      await as(admin.token).post(`/admin/memberships/${id}/revoke`, {}).expect(400);
      const revoked = await as(admin.token)
        .post(`/admin/memberships/${id}/revoke`, { reason: 'Granted by mistake' })
        .expect(200);
      expect(revoked.body.data).toMatchObject({ status: 'EXPIRED', entitled: false });
      expect(await entitled(m.id)).toBe(false);
      await as(admin.token)
        .post(`/admin/memberships/${id}/revoke`, { reason: 'twice' })
        .expect(409);
      await as(admin.token)
        .post(`/admin/memberships/${id}/extend`, { days: 5, reason: 'too late' })
        .expect(409);

      const detail = await as(admin.token).get(`/admin/memberships/${id}`).expect(200);
      expect(detail.body.data.history.map((h: { type: string }) => h.type).reverse()).toEqual([
        'GRANTED',
        'EXTENDED',
        'REVOKED',
      ]);
      expect(
        detail.body.data.history.find((h: { type: string }) => h.type === 'REVOKED').reason,
      ).toBe('Granted by mistake');
      const audits = await prisma.auditLog.findMany({
        where: { entityId: id },
        orderBy: { createdAt: 'asc' },
      });
      expect(audits.map((a) => a.action)).toEqual([
        'membership.grant',
        'membership.extend',
        'membership.revoke',
      ]);
      expect(audits.every((a) => a.actorId === admin.id)).toBe(true);
    });

    it('sets the plan price for new payments with a reason, whole shillings only, and audits it', async () => {
      const plan = await as(admin.token).get('/admin/membership-plan').expect(200);
      expect(plan.body.data).toMatchObject({
        priceMinor: 120000,
        priceLabel: 'KES 1,200/month',
        graceDays: 3,
        reminderDays: 3,
        scholarshipMonths: 6,
      });
      await as(admin.token).put('/admin/membership-plan/price', { priceMinor: 150000 }).expect(400); // reason required
      await as(admin.token)
        .put('/admin/membership-plan/price', { priceMinor: 150050, reason: 'cents are refused' })
        .expect(400);
      const m = await member('Pricing');
      const changed = await as(admin.token)
        .put('/admin/membership-plan/price', { priceMinor: 150000, reason: 'Annual price review' })
        .expect(200);
      expect(changed.body.data).toMatchObject({
        priceMinor: 150000,
        priceLabel: 'KES 1,500/month',
      });
      expect((await view(m)).proPriceLabel).toBe('KES 1,500/month');
      const res = await as(m.token)
        .post(
          '/payments',
          { purpose: 'MEMBERSHIP', method: 'MPESA', phone: '0712345678' },
          { 'Idempotency-Key': `mem-${uniq()}-padding` },
        )
        .expect(201);
      expect(res.body.data.amountMinor).toBe(150000);
      expect(
        await prisma.auditLog.count({
          where: { action: 'membership.price.set', actorId: admin.id },
        }),
      ).toBeGreaterThanOrEqual(1);
      await as(admin.token)
        .put('/admin/membership-plan/price', { priceMinor: 120000, reason: 'Back to launch price' })
        .expect(200);
      await as(m.token)
        .put('/admin/membership-plan/price', { priceMinor: 100000, reason: 'nope nope' })
        .expect(403);
    });

    it('reports active Pro, churn and scholarships', async () => {
      const r = (await as(admin.token).get('/admin/memberships/report').expect(200)).body.data;
      expect(r.activePro).toBeGreaterThan(0);
      expect(r.activeBySource).toEqual(expect.objectContaining({ PAID: expect.any(Number) }));
      expect(r.startedLast30Days).toBeGreaterThan(0);
      expect(r.churnedLast30Days).toBeGreaterThan(0);
      expect(r.churnRate).toBeGreaterThan(0);
      expect(r.churnRate).toBeLessThan(1);
      expect(r.scholarshipsApproved).toBeGreaterThan(0);
      expect(r.scholarshipsRejected).toBeGreaterThan(0);
      expect(r.currency).toBe('KES');
    });
  });
});
