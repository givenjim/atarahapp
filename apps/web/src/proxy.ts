import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { hardenCookie } from '@/lib/supabase/server';
import { supabaseConfig } from '@/lib/supabase/config';

/**
 * Keeps the member's Supabase session fresh (rotating its httpOnly cookies) and sends signed-out visitors who
 * ask for `/account/*` to sign in. Public pages never touch Supabase.
 */
export async function proxy(request: NextRequest): Promise<NextResponse> {
  let response = NextResponse.next({ request });
  const { url, publishableKey } = supabaseConfig();
  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) {
          response.cookies.set(name, value, hardenCookie(options));
        }
      },
    },
  });

  // getClaims verifies the token's signature and refreshes it when it has expired.
  const { data } = await supabase.auth.getClaims();
  if (data?.claims?.sub) return response;

  const redirect = NextResponse.redirect(new URL('/sign-in?next=/account', request.url));
  for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
  return redirect;
}

export const config = { matcher: ['/account/:path*'] };
