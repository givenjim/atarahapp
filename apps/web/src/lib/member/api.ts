import { createApiClient, toApiError, type ApiErrorBody } from '@atarah/api-contracts';
import { supabaseServer } from '@/lib/supabase/server';
import { apiBaseUrl } from '@/lib/site';

/** The member's access token, from the httpOnly session cookie (refreshed by the proxy). */
export async function accessToken(): Promise<string | undefined> {
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token;
}

/** Server-side API client that sends the member's token. The token never reaches the browser. */
export const memberApi = () =>
  createApiClient({ baseUrl: apiBaseUrl(), getAccessToken: () => accessToken() });

export type ActionError = ApiErrorBody & { status?: number };

export const errorOf = (error: unknown, response?: Response): ActionError => ({
  ...toApiError(error, response?.status),
  status: response?.status,
});

