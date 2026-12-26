/**
 * TEMPLATE FOR ELANGO (frontend/) — Next.js session-refresh middleware helper.
 * Copy into frontend/utils/supabase/middleware.ts and invoke from frontend/middleware.ts.
 *
 * FIX vs raw quickstart snippet: calls `await supabase.auth.getUser()` so expired
 * session cookies are actually refreshed on every request.
 */
import { createServerClient } from '@supabase/ssr';
import { type NextRequest, NextResponse } from 'next/server';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const updateSession = async (request: NextRequest) => {
  let supabaseResponse = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  if (!supabaseUrl || !supabaseKey) {
    return supabaseResponse;
  }

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options),
        );
      },
    },
  });

  // Important: triggers token refresh and writes updated cookies to supabaseResponse.
  await supabase.auth.getUser();

  return supabaseResponse;
};
