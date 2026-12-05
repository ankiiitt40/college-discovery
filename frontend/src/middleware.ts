import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

function unauthorizedResponse(request: NextRequest, pathname: string, status: 401 | 403) {
  if (pathname.startsWith('/api/admin')) {
    return NextResponse.json(
      {
        error:
          status === 401
            ? 'Unauthorized: Valid Supabase Auth session is required.'
            : 'Forbidden: Active verified administrator privileges are required.',
      },
      { status }
    );
  }

  const loginUrl = new URL('/admin/login', request.url);
  loginUrl.searchParams.set('redirect', pathname);
  if (status === 403) {
    loginUrl.searchParams.set('error', 'forbidden');
  }
  return NextResponse.redirect(loginUrl);
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === '/admin/login') {
    return NextResponse.next();
  }

  // Protect Admin Dashboard pages and Admin APIs
  if (pathname.startsWith('/admin') || pathname.startsWith('/api/admin')) {
    const adminSessionCookie = request.cookies.get('ttp_admin_session')?.value;
    const authTokenCookie = request.cookies.get('ttp_auth_token')?.value;
    const authHeader = request.headers.get('authorization');

    const bearerToken =
      authHeader && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : '';

    const refreshTokenCookie = request.cookies.get('ttp_refresh_token')?.value?.trim() || '';
    let token = (authTokenCookie || adminSessionCookie || bearerToken).trim();

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !anonKey) {
      return unauthorizedResponse(request, pathname, 401);
    }

    let refreshedSession: { access_token: string; refresh_token?: string; expires_in?: number } | null = null;

    const attemptRefresh = async () => {
      if (!refreshTokenCookie || pathname.startsWith('/api/admin')) return null;
      try {
        const refreshRes = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=refresh_token`, {
          method: 'POST',
          headers: {
            apikey: anonKey,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ refresh_token: refreshTokenCookie }),
          cache: 'no-store',
          signal: AbortSignal.timeout(5000),
        });
        if (!refreshRes.ok) return null;
        const json = await refreshRes.json();
        if (json?.access_token) return json;
      } catch {
        return null;
      }
      return null;
    };

    if (!token) {
      refreshedSession = await attemptRefresh();
      if (!refreshedSession) {
        return unauthorizedResponse(request, pathname, 401);
      }
      token = refreshedSession.access_token;
    }

    try {
      // 1. Validate JWT directly with Supabase Auth (never trust cookie presence/length)
      let userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${token}`,
        },
        cache: 'no-store',
        signal: AbortSignal.timeout(5000),
      });

      if (!userRes.ok && !refreshedSession) {
        refreshedSession = await attemptRefresh();
        if (refreshedSession) {
          token = refreshedSession.access_token;
          userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
            headers: {
              apikey: anonKey,
              Authorization: `Bearer ${token}`,
            },
            cache: 'no-store',
            signal: AbortSignal.timeout(5000),
          });
        }
      }

      if (!userRes.ok) {
        return unauthorizedResponse(request, pathname, 401);
      }

      const user = await userRes.json();
      if (!user?.id || !user?.email_confirmed_at) {
        return unauthorizedResponse(request, pathname, 403);
      }

      // 2. Verify active admin role & non-suspended status
      if (!serviceRoleKey) {
        if (process.env.NODE_ENV === 'production') {
          return unauthorizedResponse(request, pathname, 403);
        }
      } else {
        const [roleRes, profileRes] = await Promise.all([
          fetch(
            `${supabaseUrl}/rest/v1/admin_user_roles?user_id=eq.${encodeURIComponent(user.id)}&is_active=eq.true&select=role`,
            {
              headers: {
                apikey: serviceRoleKey,
                Authorization: `Bearer ${serviceRoleKey}`,
              },
              cache: 'no-store',
              signal: AbortSignal.timeout(5000),
            }
          ),
          fetch(
            `${supabaseUrl}/rest/v1/user_profiles?id=eq.${encodeURIComponent(user.id)}&select=account_status`,
            {
              headers: {
                apikey: serviceRoleKey,
                Authorization: `Bearer ${serviceRoleKey}`,
              },
              cache: 'no-store',
              signal: AbortSignal.timeout(5000),
            }
          ),
        ]);

        if (!roleRes.ok || !profileRes.ok) {
          return unauthorizedResponse(request, pathname, 403);
        }

        const roles = await roleRes.json();
        const profiles = await profileRes.json();

        const hasActiveAdminRole =
          Array.isArray(roles) &&
          roles.some((r: any) => ['admin', 'super_admin', 'counselor'].includes(r.role));

        const isSuspended =
          Array.isArray(profiles) && profiles[0]?.account_status === 'suspended';

        if (!hasActiveAdminRole || isSuspended) {
          return unauthorizedResponse(request, pathname, 403);
        }
      }
      if (refreshedSession) {
        const requestHeaders = new Headers(request.headers);
        requestHeaders.set('Authorization', `Bearer ${refreshedSession.access_token}`);
        const res = NextResponse.next({ request: { headers: requestHeaders } });
        const isProd = process.env.NODE_ENV === 'production';
        const accessMaxAge = refreshedSession.expires_in || 3600;
        const baseCookieOpts = {
          httpOnly: true,
          secure: isProd,
          sameSite: 'lax' as const,
          path: '/',
        };
        res.cookies.set('ttp_auth_token', refreshedSession.access_token, {
          ...baseCookieOpts,
          maxAge: accessMaxAge,
        });
        res.cookies.set('ttp_admin_session', refreshedSession.access_token, {
          ...baseCookieOpts,
          maxAge: accessMaxAge,
        });
        if (refreshedSession.refresh_token) {
          res.cookies.set('ttp_refresh_token', refreshedSession.refresh_token, {
            ...baseCookieOpts,
            maxAge: 60 * 60 * 24 * 7,
          });
        }
        return res;
      }
    } catch {
      return unauthorizedResponse(request, pathname, 401);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*'],
};
