import 'server-only';
import type { Schemas } from '@atarah/api-contracts';
import { api, apiBaseUrl } from './api';
import { accessToken } from './session';

export type AdminApplication = Schemas['AdminApplicationDto'];
export type AdminMentor = Schemas['AdminMentorDto'];
export type AdminSessionType = Schemas['AdminSessionTypeDto'];

export type Result<T> = { data?: T; error?: unknown; response: Response };
type List<T> = { data: T[]; meta?: unknown };

interface Client {
  GET: (path: string, init: unknown) => Promise<Result<unknown>>;
  POST: (path: string, init: unknown) => Promise<Result<unknown>>;
  PATCH: (path: string, init: unknown) => Promise<Result<unknown>>;
}

/** The generated schema reuses generic operation ids across modules, so these wrappers pin the right types. */
const client = () => api() as unknown as Client;
const P = '/api/v1/admin';
const path = (params: Record<string, string>) => ({ params: { path: params } });

export interface PageQuery {
  page: number;
  limit: number;
}

export const listApplications = async (query: PageQuery & { status?: string }) =>
  (await client().GET(`${P}/mentor-applications`, { params: { query } })) as Result<
    List<AdminApplication>
  >;

export const approveApplication = async (id: string, reason?: string) =>
  (await client().POST(`${P}/mentor-applications/{id}/approve`, {
    ...path({ id }),
    body: { reason },
  })) as Result<{ data: AdminApplication }>;

export const rejectApplication = async (id: string, reason: string) =>
  (await client().POST(`${P}/mentor-applications/{id}/reject`, {
    ...path({ id }),
    body: { reason },
  })) as Result<{ data: AdminApplication }>;

export const listMentors = async (
  query: PageQuery & { status?: string; q?: string; featured?: boolean },
) => (await client().GET(`${P}/mentors`, { params: { query } })) as Result<List<AdminMentor>>;

export type MentorVerb = 'pause' | 'resume' | 'remove';

export const changeMentorStatus = async (id: string, verb: MentorVerb, reason: string) =>
  (await client().POST(`${P}/mentors/{id}/${verb}`, {
    ...path({ id }),
    body: { reason },
  })) as Result<{ data: AdminMentor }>;

export const featureMentor = async (id: string, featured: boolean) =>
  (await client().PATCH(`${P}/mentors/{id}/featured`, {
    ...path({ id }),
    body: { featured },
  })) as Result<{ data: AdminMentor }>;

export const listSessionTypes = async (
  query: PageQuery & { mentorId?: string; disabledByStaff?: boolean },
) =>
  (await client().GET(`${P}/mentor-session-types`, { params: { query } })) as Result<
    List<AdminSessionType>
  >;

export const setSessionTypeDisabled = async (id: string, disabled: boolean, note?: string) =>
  (await client().PATCH(`${P}/mentor-session-types/{id}`, {
    ...path({ id }),
    body: { disabled, note },
  })) as Result<{ data: AdminSessionType }>;

export type AdminBooking = Schemas['AdminBookingDto'];
export type AdminBookingDetail = Schemas['AdminBookingDetailDto'];
export type AdminFeedback = Schemas['AdminFeedbackDto'];
export type PayoutReport = Schemas['PayoutReportDto'];

export interface BookingsQuery extends PageQuery {
  status?: string;
  cancellations?: boolean;
  mentorId?: string;
  menteeId?: string;
  from?: string;
  to?: string;
}

export const listBookings = async (query: BookingsQuery) =>
  (await client().GET(`${P}/mentorship/bookings`, { params: { query } })) as Result<
    List<AdminBooking>
  >;

type BookingResult = Result<{ data: AdminBookingDetail }>;

export const getBooking = async (id: string) =>
  (await client().GET(`${P}/mentorship/bookings/{id}`, path({ id }))) as BookingResult;

export const cancelBooking = async (id: string, reason: string) =>
  (await client().POST(`${P}/mentorship/bookings/{id}/cancel`, {
    ...path({ id }),
    body: { reason },
  })) as BookingResult;

export const recordNoShow = async (id: string, party: 'MENTEE' | 'MENTOR', reason: string) =>
  (await client().POST(`${P}/mentorship/bookings/{id}/no-show`, {
    ...path({ id }),
    body: { party, reason },
  })) as BookingResult;

export const refundBooking = async (id: string, body: { amountMinor?: number; reason: string }) =>
  (await client().POST(`${P}/mentorship/bookings/{id}/refund`, {
    ...path({ id }),
    body,
  })) as BookingResult;

export const getPayoutReport = async (query: { from?: string; to?: string }) =>
  (await client().GET(`${P}/mentorship/payouts/report`, { params: { query } })) as Result<{
    data: PayoutReport;
  }>;

export const listFeedback = async (query: PageQuery & { visibility?: string }) =>
  (await client().GET(`${P}/mentorship/feedback`, { params: { query } })) as Result<
    List<AdminFeedback>
  >;

export const moderateFeedback = async (id: string, verb: 'hide' | 'restore', reason: string) =>
  (await client().POST(`${P}/mentorship/feedback/{id}/${verb}`, {
    ...path({ id }),
    body: { reason },
  })) as Result<{ data: AdminFeedback }>;

/** The payout report as CSV, fetched with the admin session (the browser never holds the token). */
export async function getPayoutCsv(query: { from?: string; to?: string }): Promise<Response> {
  const url = new URL(`${apiBaseUrl()}${P}/mentorship/payouts/report.csv`);
  if (query.from) url.searchParams.set('from', query.from);
  if (query.to) url.searchParams.set('to', query.to);
  const token = await accessToken();
  return fetch(url, {
    headers: { Accept: 'text/csv', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    cache: 'no-store',
  });
}
