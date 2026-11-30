import 'server-only';
import type { Schemas } from '@atarah/api-contracts';
import { api } from './api';

export type CaseRow = Schemas['AdminCaseRowDto'];
export type CaseDetail = Schemas['AdminCaseDetailDto'];
export type CaseSummary = Schemas['AdminSummaryDto'];
export type EvidenceAccess = Schemas['EvidenceAccessDto'];
export type VerificationSla = Schemas['AdminSlaDto'];

export type Result<T> = { data?: T; error?: unknown; response: Response };
type List<T> = { data: T[]; meta?: unknown };

interface Client {
  GET: (path: string, init: unknown) => Promise<Result<unknown>>;
  POST: (path: string, init: unknown) => Promise<Result<unknown>>;
}

/** The generated schema reuses generic operation ids across modules, so these wrappers pin the right types. */
const client = () => api() as unknown as Client;
const P = '/api/v1/admin/verification';
const path = (params: Record<string, string>) => ({ params: { path: params } });

export interface CaseQuery {
  page: number;
  limit: number;
  type?: string;
  status?: string;
  assigned?: string;
  overdue?: boolean;
}

export const caseSummary = async () =>
  (await client().GET(`${P}/summary`, {})) as Result<{ data: CaseSummary }>;

export const slaReport = async () =>
  (await client().GET(`${P}/sla`, {})) as Result<{ data: VerificationSla }>;

export const listCases = async (query: CaseQuery) =>
  (await client().GET(`${P}/cases`, { params: { query } })) as Result<List<CaseRow>>;

export const getCase = async (id: string) =>
  (await client().GET(`${P}/cases/{id}`, path({ id }))) as Result<{ data: CaseDetail }>;

export const claimCase = async (id: string) =>
  (await client().POST(`${P}/cases/{id}/claim`, path({ id }))) as Result<{ data: CaseDetail }>;

export const releaseCase = async (id: string) =>
  (await client().POST(`${P}/cases/{id}/release`, path({ id }))) as Result<{ data: CaseDetail }>;

export const evidenceAccess = async (id: string, evidenceId: string) =>
  (await client().POST(`${P}/cases/{id}/evidence/{evidenceId}/access`, {
    ...path({ id, evidenceId }),
  })) as Result<{ data: EvidenceAccess }>;

export const approveCase = async (id: string, notes?: string, expiresAt?: string) =>
  (await client().POST(`${P}/cases/{id}/approve`, {
    ...path({ id }),
    body: { notes, expiresAt },
  })) as Result<{ data: CaseDetail }>;

export const rejectCase = async (id: string, feedback: string, notes?: string) =>
  (await client().POST(`${P}/cases/{id}/reject`, {
    ...path({ id }),
    body: { feedback, notes },
  })) as Result<{ data: CaseDetail }>;

export const requestInfo = async (id: string, message: string) =>
  (await client().POST(`${P}/cases/{id}/request-info`, {
    ...path({ id }),
    body: { message },
  })) as Result<{ data: CaseDetail }>;

export const revokeCase = async (id: string, reason: string) =>
  (await client().POST(`${P}/cases/{id}/revoke`, {
    ...path({ id }),
    body: { reason },
  })) as Result<{ data: CaseDetail }>;
