import 'server-only';
import type { Schemas } from '@atarah/api-contracts';
import { api } from './api';

export type AdminMembership = Schemas['AdminMembershipDto'];
export type AdminMembershipDetail = Schemas['AdminMembershipDetailDto'];
export type AdminScholarship = Schemas['AdminScholarshipDto'];
export type MembershipReport = Schemas['MembershipReportDto'];
export type MembershipPlan = Schemas['MembershipPlanSettingDto'];
export type EvidenceUrl = Schemas['ScholarshipEvidenceUrlDto'];

export type Result<T> = { data?: T; error?: unknown; response: Response };
type List<T> = { data: T[]; meta?: unknown };

interface Client {
  GET: (path: string, init: unknown) => Promise<Result<unknown>>;
  POST: (path: string, init: unknown) => Promise<Result<unknown>>;
  PUT: (path: string, init: unknown) => Promise<Result<unknown>>;
}

/** Same typing escape hatch as the other admin API wrappers: the calls are unchanged. */
const client = () => api() as unknown as Client;
const P = '/api/v1/admin';
const path = (params: Record<string, string>) => ({ params: { path: params } });

export interface MembershipsQuery {
  page: number;
  limit: number;
  q?: string;
  status?: string;
  source?: string;
}

export const listMemberships = async (query: MembershipsQuery) =>
  (await client().GET(`${P}/memberships`, { params: { query } })) as Result<List<AdminMembership>>;

export const getMembershipReport = async () =>
  (await client().GET(`${P}/memberships/report`, {})) as Result<{ data: MembershipReport }>;

export const getMembership = async (id: string) =>
  (await client().GET(`${P}/memberships/{id}`, path({ id }))) as Result<{
    data: AdminMembershipDetail;
  }>;

type One = Result<{ data: AdminMembership }>;

export const grantMembership = async (body: { userId: string; months: number; reason: string }) =>
  (await client().POST(`${P}/memberships/grant`, { body })) as One;

export const extendMembership = async (id: string, body: { days: number; reason: string }) =>
  (await client().POST(`${P}/memberships/{id}/extend`, { ...path({ id }), body })) as One;

export const revokeMembership = async (id: string, body: { reason: string }) =>
  (await client().POST(`${P}/memberships/{id}/revoke`, { ...path({ id }), body })) as One;

export const getPlan = async () =>
  (await client().GET(`${P}/membership-plan`, {})) as Result<{ data: MembershipPlan }>;

export const setPlanPrice = async (body: { priceMinor: number; reason: string }) =>
  (await client().PUT(`${P}/membership-plan/price`, { body })) as Result<{ data: MembershipPlan }>;

export const listScholarships = async (query: { page: number; limit: number; status?: string }) =>
  (await client().GET(`${P}/scholarships`, { params: { query } })) as Result<
    List<AdminScholarship>
  >;

export const getScholarship = async (id: string) =>
  (await client().GET(`${P}/scholarships/{id}`, path({ id }))) as Result<{
    data: AdminScholarship;
  }>;

type Decision = Result<{ data: AdminScholarship }>;

export const approveScholarship = async (id: string, body: { note: string; months?: number }) =>
  (await client().POST(`${P}/scholarships/{id}/approve`, { ...path({ id }), body })) as Decision;

export const rejectScholarship = async (id: string, body: { note: string }) =>
  (await client().POST(`${P}/scholarships/{id}/reject`, { ...path({ id }), body })) as Decision;

export const scholarshipEvidence = async (id: string) =>
  (await client().GET(`${P}/scholarships/{id}/evidence`, path({ id }))) as Result<{
    data: EvidenceUrl;
  }>;
