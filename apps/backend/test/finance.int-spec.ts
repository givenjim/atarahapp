import { type INestApplication } from '@nestjs/common';
import request from 'supertest';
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

describe('Finance operations (integration)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const users: string[] = [];
  const http = () => request(app.getHttpServer());
  let ops: string;
  let superAdmin: string;
  let member: { id: string; token: string };
  const receipt = `FIN${uniq().toUpperCase()}`;
  const ids: string[] = [];

  const get = (token: string, p: string, query: object = {}) =>
    http()
      .get(`/api/v1${p}`)
      .query(query)
      .set(...bearer(token));

  async function staff(role: 'SUPER_ADMIN' | 'PLATFORM_ADMIN') {
    const { user, email } = await makeUser(app, { roles: [role], fullName: `Fin ${uniq()}` });
    users.push(user.id);
    return (await adminSignIn(app, email)).session.accessToken;
  }

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    ops = await staff('PLATFORM_ADMIN');
    superAdmin = await staff('SUPER_ADMIN');
    const { user, email } = await makeUser(app, { fullName: `Payer ${uniq()}` });
    users.push(user.id);
    member = { id: user.id, token: (await loginMember(app, email)).accessToken };
    const base = {
      purpose: 'MEMBERSHIP' as const,
      payerId: user.id,
      method: 'MPESA' as const,
      provider: 'MPESA_DARAJA' as const,
    };
    const mk = async (o: Record<string, unknown>) => {
      const p = await prisma.payment.create({
        data: {
          ...base,
          idempotencyKey: `fin-${uniq()}-padding`,
          amountMinor: 120000,
          ...o,
        } as never,
      });
      ids.push(p.id);
      return p;
    };
    await mk({
      status: 'SUCCEEDED',
      receiptNumber: receipt,
      providerReference: `ws_${receipt}`,
      completedAt: new Date(),
    });
    await mk({
      status: 'SUCCEEDED',
      receiptNumber: `${receipt}B`,
      providerReference: `ws_${receipt}B`,
      completedAt: new Date(),
    });
    await mk({
      status: 'FAILED',
      failureCode: 'INSUFFICIENT_FUNDS',
      providerReference: `ws_${receipt}F`,
    });
    await mk({
      status: 'PENDING',
      providerReference: `ws_${receipt}S`,
      expiresAt: new Date(Date.now() - 60 * 60_000),
    });
  });

  afterAll(async () => {
    await prisma.payment.deleteMany({ where: { id: { in: ids } } });
    await deleteUsers(app, users);
    await app.close();
  });

  it('separates finance.view, finance.export and finance.reconcile', async () => {
    expect((await get(ops, '/admin/finance/summary')).status).toBe(200);
    expect((await get(superAdmin, '/admin/finance/summary')).status).toBe(200);
    expect((await get(member.token, '/admin/finance/summary')).status).toBe(403);
    expect((await http().get('/api/v1/admin/finance/summary')).status).toBe(401);
    expect((await get(ops, '/admin/finance/ledger.csv')).status).toBe(403);
    expect((await get(ops, '/admin/finance/payments.csv')).status).toBe(403);
    expect((await get(ops, '/admin/finance/payouts.csv')).status).toBe(403);
    const post = (t: string) =>
      http()
        .post('/api/v1/admin/finance/reconciliation')
        .set(...bearer(t))
        .send({ csv: 'a' });
    expect((await post(ops)).status).toBe(403);
    expect((await post(member.token)).status).toBe(403);
  });

  it('reports totals, a ledger integrity check, and the failed-payments queue', async () => {
    const s = (await get(ops, '/admin/finance/summary').expect(200)).body.data;
    expect(s.integrity).toHaveProperty('reconciled');
    expect(s.failedQueue).toBeGreaterThanOrEqual(2);
    const q = (await get(ops, '/admin/finance/failed-payments', { limit: 100 }).expect(200)).body
      .data as Array<{ id: string; kind: string }>;
    expect(q.find((r) => r.id === ids[2])!.kind).toBe('FAILED');
    expect(q.find((r) => r.id === ids[3])!.kind).toBe('STUCK');
    expect(q.find((r) => r.id === ids[0])).toBeUndefined();
    const stuck = (
      await get(ops, '/admin/finance/failed-payments', { kind: 'STUCK', limit: 100 }).expect(200)
    ).body.data;
    expect(stuck.every((r: { kind: string }) => r.kind === 'STUCK')).toBe(true);
    await get(ops, '/admin/finance/membership-revenue').expect(200);
    await get(ops, '/admin/finance/mentorship-earnings').expect(200);
    await get(ops, '/admin/finance/payouts').expect(200);
    expect(
      (await get(ops, '/admin/finance/summary', { from: '2026-01-01', to: '2024-01-01' })).status,
    ).toBe(400);
    expect(
      (await get(ops, '/admin/finance/summary', { from: '2020-01-01', to: '2026-01-01' })).status,
    ).toBe(400);
  });

  it('exports CSV for finance.export and audits it', async () => {
    const csv = await get(superAdmin, '/admin/finance/payments.csv').expect(200);
    expect(csv.headers['content-type']).toContain('text/csv');
    expect(csv.text.split('\r\n')[0]).toContain('payment_id,created_at,purpose');
    expect(csv.text).toContain(receipt);
    expect(csv.text).not.toMatch(/msisdn|phone/i);
    const ledger = await get(superAdmin, '/admin/finance/ledger.csv').expect(200);
    expect(ledger.text.split('\r\n')[0]).toBe(
      'ledger_id,created_at,type,purpose,payment_id,receipt,payee_id,currency,gross,platform_fee,net',
    );
    expect(
      await prisma.auditLog.count({ where: { action: 'finance.export' } }),
    ).toBeGreaterThanOrEqual(2);
  });

  it('reconciles a provider statement without changing any payment', async () => {
    const before = await prisma.payment.findMany({
      where: { id: { in: ids } },
      orderBy: { id: 'asc' },
    });
    const today = new Date(Date.now() + 3 * 3_600_000).toISOString().slice(0, 10);
    const csv = [
      'Receipt No,Paid In,Completion Time',
      `${receipt},1200.00,${today}`,
      `${receipt}B,1000.00,${today}`,
      `ZZZ999,300.00,${today}`,
      `bad row,abc,${today}`,
    ].join('\n');
    const res = await http()
      .post('/api/v1/admin/finance/reconciliation')
      .set(...bearer(superAdmin))
      .send({ csv })
      .expect(200);
    const r = res.body.data;
    expect(r.changedAnything).toBe(false);
    expect(r.summary).toMatchObject({ statementRows: 3, matched: 1, mismatched: 1, unmatched: 1 });
    expect(r.lines.map((l: { outcome: string }) => l.outcome)).toEqual([
      'MATCHED',
      'MISMATCHED',
      'UNMATCHED',
    ]);
    expect(r.lines[1].issues[0]).toContain('Amount differs');
    expect(r.rejected).toHaveLength(1);
    const after = await prisma.payment.findMany({
      where: { id: { in: ids } },
      orderBy: { id: 'asc' },
    });
    expect(after.map((p) => `${p.status}:${p.amountMinor}:${p.version}`)).toEqual(
      before.map((p) => `${p.status}:${p.amountMinor}:${p.version}`),
    );
    expect(
      await prisma.auditLog.count({ where: { action: 'finance.reconcile' } }),
    ).toBeGreaterThanOrEqual(1);
    const empty = await http()
      .post('/api/v1/admin/finance/reconciliation')
      .set(...bearer(superAdmin))
      .send({ csv: 'a,b\n1,2' });
    expect(empty.status).toBe(400);
  });
});
