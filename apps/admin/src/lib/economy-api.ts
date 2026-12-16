import 'server-only';
import { api } from './api';

export interface AdminOrg {
  id: string;
  name: string;
  type: string;
  typeLabel: string;
  town: string | null;
  verified: boolean;
  county: { id: string; code: string; name: string; number: number } | null;
  description: string | null;
  website: string | null;
  websiteDomain: string | null;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  slug: string;
  publishedAt: string | null;
  importedAt: string | null;
  updatedAt: string;
}

export interface AdminPick {
  id: string;
  handle: string;
  displayName: string;
  county: string | null;
  locationHidden: boolean;
  reason: string;
  active: boolean;
  eligible: boolean;
  createdAt: string;
  endedAt: string | null;
  endedReason: string | null;
}

export interface OrgImportReport {
  totalCount: number;
  validCount: number;
  issues: Array<{ line: number; column?: string | null; message: string }>;
  preview: Array<{
    line: number;
    name: string;
    type: string;
    county?: string | null;
    alreadyExists: boolean;
  }>;
}

export interface OrgImportResult {
  created: number;
  skipped: number;
  issues: Array<{ line: number; column?: string | null; message: string }>;
}

export interface StatsStatus {
  lastComputedAt: string | null;
  countiesWithStats: number;
  countiesTotal: number;
  creatives: number;
}

export interface DataQualityReport {
  generatedAt: string;
  checks: Array<{
    key: string;
    title: string;
    count: number;
    items: Array<{ id: string; label: string; detail: string | null }>;
  }>;
}

export type Result<T> = { data?: T; error?: unknown; response: Response };
type List<T> = { data: T[]; meta?: unknown };

interface Client {
  GET: (path: string, init: unknown) => Promise<Result<unknown>>;
  POST: (path: string, init: unknown) => Promise<Result<unknown>>;
  PATCH: (path: string, init: unknown) => Promise<Result<unknown>>;
  DELETE: (path: string, init: unknown) => Promise<Result<unknown>>;
}

/** The generated schema reuses generic operation ids across modules, so these wrappers pin the right types. */
const client = () => api() as unknown as Client;
const P = '/api/v1/admin/economy';
const path = (params: Record<string, string>) => ({ params: { path: params } });

export interface OrgQuery {
  page: number;
  limit: number;
  q?: string;
  status?: string;
  type?: string;
  countyId?: string;
}

export const listOrganisations = async (query: OrgQuery) =>
  (await client().GET(`${P}/organisations`, { params: { query } })) as Result<List<AdminOrg>>;

type OrgResult = Result<{ data: AdminOrg }>;

export const createOrganisation = async (body: Record<string, unknown>) =>
  (await client().POST(`${P}/organisations`, { body })) as OrgResult;

export const updateOrganisation = async (id: string, body: Record<string, unknown>) =>
  (await client().PATCH(`${P}/organisations/{id}`, { ...path({ id }), body })) as OrgResult;

export type OrgTransition = 'publish' | 'archive';

export const transitionOrganisation = async (id: string, verb: OrgTransition) =>
  (await client().POST(`${P}/organisations/{id}/${verb}`, path({ id }))) as OrgResult;

export const previewOrgImport = async (csv: string) =>
  (await client().POST(`${P}/organisations/import/preview`, { body: { csv } })) as Result<{
    data: OrgImportReport;
  }>;

export const commitOrgImport = async (csv: string) =>
  (await client().POST(`${P}/organisations/import`, { body: { csv } })) as Result<{
    data: OrgImportResult;
  }>;

export const listPicks = async (query: { page: number; limit: number; active?: boolean }) =>
  (await client().GET(`${P}/rising-talent`, { params: { query } })) as Result<List<AdminPick>>;

export const addPick = async (handle: string, reason: string) =>
  (await client().POST(`${P}/rising-talent`, { body: { handle, reason } })) as Result<{
    data: AdminPick;
  }>;

export const endPick = async (id: string, reason: string) =>
  (await client().DELETE(`${P}/rising-talent/{id}`, {
    ...path({ id }),
    body: { reason },
  })) as Result<unknown>;

export const statsStatus = async () =>
  (await client().GET(`${P}/stats`, { params: {} })) as Result<{ data: StatsStatus }>;

export const refreshStats = async () =>
  (await client().POST(`${P}/stats/refresh`, { params: {} })) as Result<unknown>;

export const dataQuality = async () =>
  (await client().GET(`${P}/data-quality`, { params: {} })) as Result<{ data: DataQualityReport }>;

/** Counties for the form's location select (public endpoint; Kenya is the default country). */
export const listCounties = async () =>
  (await client().GET('/api/v1/locations/counties', { params: {} })) as Result<
    List<{ id: string; name: string }>
  >;
