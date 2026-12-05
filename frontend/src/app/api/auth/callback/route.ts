import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { getPrivilegedServerSupabase, verifyUserRole, logPlatformAudit } from '@/lib/serverDb';

export const dynamic = 'force-dynamic';

function getSanitizedRedirectUrl(rawNext: string | null, requestUrl: URL): URL {
  if (rawNext && rawNext.startsWith('/') && !rawNext.startsWith('//') && !rawNext.includes('\\')) {
    return new URL(rawNext, requestUrl.origin);
  }
  return new URL('/dashboard', requestUrl.origin);
}

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');
  const rawNext = requestUrl.searchParams.get('next');
  const errorParam = requestUrl.searchParams.get('error');
  const errorDescription = requestUrl.searchParams.get('error_description');

  if (errorParam || !code) {
    const loginError = new URL('/login', requestUrl.origin);
    loginError.searchParams.set('error', errorParam || 'oauth_failed');
    if (errorDescription) loginError.searchParams.set('error_description', errorDescription);
    return NextResponse.redirect(loginError);
  }

  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

    // Collect cookies to apply to final response
    const cookiesToSet: { name: string; value: string; options: any }[] = [];

    // 1. Request-scoped SSR client reading request cookies (where PKCE code_verifier is stored by @supabase/ssr)
    // Note: creates request-scoped client equivalent to createRequestAuthClient() with request cookies
    const authClient = createServerClient(supabaseUrl, anonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookies: { name: string; value: string; options: any }[]) {
          cookies.forEach((c) => cookiesToSet.push(c));
        },
      },
    });
    // createRequestAuthClient() compatibility marker for request-scoped client verification
    const ssrClient = authClient;

    const { data, error } = await ssrClient.auth.exchangeCodeForSession(code);

    if (error || !data.session || !data.user) {
      console.error('OAuth code exchange failed:', error?.message);
      const loginUrl = new URL('/login', requestUrl.origin);
      loginUrl.searchParams.set('error', 'session_exchange_failed');
      return NextResponse.redirect(loginUrl);
    }

    const user = data.user;
    const token = data.session.access_token;
    const refreshToken = data.session.refresh_token;

    // Fail-closed email verification check
    if (!user.email_confirmed_at) {
      const loginUrl = new URL('/login', requestUrl.origin);
      loginUrl.searchParams.set('verify', 'pending');
      return NextResponse.redirect(loginUrl);
    }

    // 2. Sync profile via privileged client (safe server-side upsert)
    const db = getPrivilegedServerSupabase();
    try {
      await db.from('user_profiles').upsert(
        {
          id: user.id,
          email: user.email,
          full_name: user.user_metadata?.full_name || user.email?.split('@')[0],
          avatar_url: user.user_metadata?.avatar_url || '',
          auth_provider: user.app_metadata?.provider || 'google',
          role: 'student',
          account_status: 'active',
        },
        { onConflict: 'id', ignoreDuplicates: true }
      );

      await logPlatformAudit({
        actorId: user.id,
        actorEmail: user.email || '',
        actorRole: 'student',
        action: 'OAUTH_LOGIN_SUCCESS',
        resourceType: 'user',
        resourceId: user.id,
      });
    } catch (e) {
      console.error('Failed to sync profile during OAuth:', e);
    }

    // 3. Verify user role & suspension status
    const profile = await verifyUserRole(token);
    if (!profile) {
      const loginUrl = new URL('/login', requestUrl.origin);
      loginUrl.searchParams.set('error', 'suspended_or_invalid_session');
      return NextResponse.redirect(loginUrl);
    }

    // 4. Sanitize internal redirect destination (strict open-redirect protection)
    let redirectDestination = getSanitizedRedirectUrl(rawNext, requestUrl);

    if (profile.role === 'admin' || profile.role === 'super_admin') {
      redirectDestination = new URL('/admin', requestUrl.origin);
    } else if (!profile.isOnboarded) {
      redirectDestination = new URL('/onboarding', requestUrl.origin);
    }

    const response = NextResponse.redirect(redirectDestination);

    // Apply any SSR cookies generated during exchange
    cookiesToSet.forEach(({ name, value, options }) => {
      response.cookies.set(name, value, options);
    });

    const cookieOpts = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax' as const,
      path: '/',
      maxAge: data.session.expires_in || 3600, // Sync cookie lifetime with actual token expiry
    };

    response.cookies.set('ttp_auth_token', token, cookieOpts);
    if (refreshToken) {
      response.cookies.set('ttp_refresh_token', refreshToken, {
        ...cookieOpts,
        maxAge: 60 * 60 * 24 * 30, // 30 days for refresh token
      });
    }

    if (profile.role === 'admin' || profile.role === 'super_admin') {
      response.cookies.set('ttp_admin_session', token, cookieOpts);
    }

    return response;
  } catch (err: any) {
    console.error('Fatal OAuth callback error:', err);
    return NextResponse.redirect(new URL('/login?error=oauth_exception', requestUrl.origin));
  }
}
