import 'server-only';
import type { Schemas } from '@atarah/api-contracts';
import { api, apiBaseUrl } from './api';
import { accessToken } from './session';
import type { ExportFile } from './finance';

export type FinanceSummary = Schemas['FinanceSummaryDto'];
export type MembershipRevenue = Schemas['MembershipRevenueDto'];
export type MentorshipEarnings = Schemas['MentorshipEarningsDto'];
export type PayoutReport = Schemas['PayoutReportDto'];
export type FailedPayment = Schemas['FailedPaymentDto'];
export type ReconcileReport = Schemas['ReconcileReportDto'];

export type Result<T> = { data?: T; error?: unknown; response: Response };
type List<T> = { data: T[]; meta?: unknown };

interface Client {
  GET: (path: string, init: unknown) => Promise<Result<unknown>>;
  POST: (path: string, init: unknown) => Promise<Result<unknown>>;
}

/** Same typing escape hatch as the other admin API wrappers: the calls are unchanged. */
const client = () => api() as unknown as Client;
const P = '/api/v1/admin/finance';

export interface RangeQuery {
  from?: string;
  to?: string;
}

const query = (q: RangeQuery) => ({ params: { query: q } });

export const getFinanceSummary = async (q: RangeQuery) =>
  (await client().GET(`${P}/summary`, query(q))) as Result<{ data: FinanceSummary }>;

export const getMembershipRevenue = async (q: RangeQuery) =>
  (await client().GET(`${P}/membership-revenue`, query(q))) as Result<{ data: MembershipRevenue }>;

export const getMentorshipEarnings = async (q: RangeQuery) =>
  (await client().GET(`${P}/mentorship-earnings`, query(q))) as Result<{
    data: MentorshipEarnings;
  }>;

export const getFinancePayouts = async (q: RangeQuery) =>
  (await client().GET(`${P}/payouts`, query(q))) as Result<{ data: PayoutReport }>;

export interface FailedQuery {
  page: number;
  limit: number;
  kind?: string;
  purpose?: string;
}

export const listFailedPayments = async (q: FailedQuery) =>
  (await client().GET(`${P}/failed-payments`, { params: { query: q } })) as Result<
    List<FailedPayment>
  >;

export const reconcileStatement = async (csv: string, toleranceDays: number) =>
  (await client().POST(`${P}/reconciliation`, { body: { csv, toleranceDays } })) as Result<{
    data: ReconcileReport;
  }>;

/** A finance CSV, fetched with the admin session (the browser never holds the token). Needs a recent re-authentication. */
export async function getFinanceCsv(file: ExportFile, q: RangeQuery): Promise<Response> {
  const url = new URL(`${apiBaseUrl()}${P}/${file}.csv`);
  if (q.from) url.searchParams.set('from', q.from);
  if (q.to) url.searchParams.set('to', q.to);
  const token = await accessToken();
  return fetch(url, {
    headers: { Accept: 'text/csv', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    cache: 'no-store',
  });
}
