import { createServerClient } from '@supabase/ssr';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { unauthenticatedLoginPath } from '@/lib/auth/safe-return-path';
import { MEMBER_REF_COOKIE, normalizeRefSlug } from '@/lib/member-referrals/logic';
import { coordinatorRedirect } from '@/lib/coordinator/access';
import { SUPABASE_PUBLIC_KEY, SUPABASE_URL } from '@/lib/supabase-env';
import { resolveSupabasePublicEnv } from '@/lib/supabase-runtime-env';

export async function middleware(req: NextRequest) {
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set('x-pathname', req.nextUrl.pathname);
  requestHeaders.set('x-search', req.nextUrl.search);
  const res = NextResponse.next({ request: { headers: requestHeaders } });

  const publicEnv = resolveSupabasePublicEnv(process.env, SUPABASE_URL, SUPABASE_PUBLIC_KEY);
  if (!publicEnv) {
    const path = req.nextUrl.pathname;
    const applying = path === '/doctor/apply' || path.startsWith('/doctor/apply/');
    const careInvite = path === '/portal/care/from-doctor' || path.startsWith('/portal/care/from-doctor/');
    const open = path === '/get-started' || path === '/student/verify' || applying || careInvite;
    if (!open && (path.startsWith('/portal') || path.startsWith('/doctor') || path.startsWith('/student') || path.startsWith('/admin'))) {
      return NextResponse.redirect(new URL(unauthenticatedLoginPath({ path, search: req.nextUrl.search }), req.url));
    }
    return res;
  }

  const supabase = createServerClient(
    publicEnv.url,
    publicEnv.key,
    {
      cookies: {
        getAll() {
          return req.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            req.cookies.set(name, value);
            res.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  const { data: { session } } = await supabase.auth.getSession();

  const path = req.nextUrl.pathname
  const referralSlug = normalizeRefSlug(req.nextUrl.searchParams.get('ref'));
  const remembersReferral = path === '/get-started' || path === '/doctor/apply' || path.startsWith('/doctor/apply/');
  const referralCookie = {
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: 60 * 60 * 24 * 90,
    secure: process.env.NODE_ENV === 'production',
  };
  const schoolVerify = path === '/student/verify'
  if (!session && !schoolVerify && (
    path.startsWith('/portal') ||
    path.startsWith('/doctor') ||
    path.startsWith('/student') ||
    path.startsWith('/admin')
  )) {
    const hadAuthCookie = req.cookies.getAll().some((cookie) => cookie.name.includes('-auth-token'));
    const dest = unauthenticatedLoginPath({
      path,
      search: req.nextUrl.search,
      hadAuthCookie,
    });
    const redirect = NextResponse.redirect(new URL(dest, req.url));
    if (referralSlug && remembersReferral) redirect.cookies.set(MEMBER_REF_COOKIE, referralSlug, referralCookie);
    return redirect;
  }

  if (referralSlug && remembersReferral) {
    res.cookies.set(MEMBER_REF_COOKIE, referralSlug, referralCookie);
  }

  // Coordinators may open only the Instagram board in admin. The flag lives in
  // app_metadata (service role only) and is read from the verified token, so
  // it cannot be added or stripped by editing the cookie. This runs on every
  // admin request, including client navigation, so the shared admin layout
  // cannot be used to reach other admin pages.
  if (session && path.startsWith('/admin')) {
    const { data: claimData } = await supabase.auth.getClaims();
    const target = coordinatorRedirect(path, claimData?.claims?.app_metadata);
    if (target) {
      return NextResponse.redirect(new URL(target, req.url));
    }
  }

  // Role-based access control: only enforce authentication in middleware.
  // The authoritative role lives in the `profiles` table, not user_metadata.
  // Checking user_metadata here caused redirect loops for doctors whose
  // metadata was out of sync (claimed profiles, seeded data, role changes).
  // Actual role verification is handled by server actions and page components.

  return res;
}

export const config = {
  matcher: ['/portal/:path*', '/doctor/:path*', '/student/:path*', '/admin/:path*', '/get-started'],
};
