import 'server-only';
import { api } from './api';
import type { AiFlag, AiSettings, AiUsage, LimitsPayload } from './ai';

export type Result<T> = { data?: T; error?: unknown; response: Response };

interface Client {
  GET: (path: string, init?: unknown) => Promise<Result<unknown>>;
  PATCH: (path: string, init?: unknown) => Promise<Result<unknown>>;
  PUT: (path: string, init?: unknown) => Promise<Result<unknown>>;
}

/** Same typing escape hatch as the other admin API wrappers (the generated schema is refreshed with the API export). */
const client = () => api() as unknown as Client;
const P = '/api/v1/admin/ai';

export const getAiSettings = async () =>
  (await client().GET(`${P}/settings`)) as Result<{ data: AiSettings }>;

export const getAiUsage = async (query: { from?: string; to?: string }) =>
  (await client().GET(`${P}/usage`, { params: { query } })) as Result<{ data: AiUsage }>;

export const setAiFlag = async (key: string, enabled: boolean) =>
  (await client().PATCH(`${P}/flags/{key}`, {
    params: { path: { key } },
    body: { enabled },
  })) as Result<{ data: AiFlag }>;

export const setAiLimits = async (body: LimitsPayload) =>
  (await client().PUT(`${P}/limits`, { body })) as Result<{ data: AiSettings }>;
