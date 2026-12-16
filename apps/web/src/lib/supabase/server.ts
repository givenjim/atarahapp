import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { supabaseConfig } from './config';

/** Session cookies are httpOnly: the browser never runs Supabase code. */
export const hardenCookie = <T extends object>(options: T) => ({
  ...options,
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
});

/**
 * Supabase client for Server Components and Server Actions. Used for Auth only: every data request goes through
 * the NestJS API (Master Prompt 5.7 rule 1). In a Server Component cookies cannot be written; the proxy has
 * already refreshed the session for the request.
 */
export async function supabaseServer() {
  const jar = await cookies();
  const { url, publishableKey } = supabaseConfig();
  return createServerClient(url, publishableKey, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) jar.set(name, value, hardenCookie(options));
        } catch {
          // Called from a Server Component: the proxy refreshes the session.
        }
      },
    },
  });
}
