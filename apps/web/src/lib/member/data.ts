import { redirect } from 'next/navigation';
import { memberApi } from './api';

/**
 * Fetch helper for member pages. The API wraps every success as `{ data }`. A 401 sends the member to sign in;
 * any other failure surfaces Next's error page.
 */
export async function must<T>(
  p: Promise<{ data?: unknown; error?: unknown; response: Response }>,
  next: string,
): Promise<{ data: T; meta?: Record<string, unknown> }> {
  const { data, error, response } = await p;
  if (response.status === 401) redirect(`/sign-in?next=${next}`);
  if (error || data === undefined) throw new Error(`API ${response.status}`);
  return data as { data: T; meta?: Record<string, unknown> };
}

export { memberApi };
