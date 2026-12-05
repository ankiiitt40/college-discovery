import { NextRequest, NextResponse } from 'next/server';
import { createRequestAuthClient, verifyUserRole } from '@/lib/serverDb';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get('ttp_auth_token')?.value || request.cookies.get('ttp_admin_session')?.value;
    const refreshToken = request.cookies.get('ttp_refresh_token')?.value;

    let user = token ? await verifyUserRole(token) : null;

    if (!user && refreshToken) {
      const authClient = createRequestAuthClient();
      const { data: refreshed, error: refreshErr } = await authClient.auth.refreshSession({
        refresh_token: refreshToken,
      });
      if (!refreshErr && refreshed?.session?.access_token) {
        user = await verifyUserRole(refreshed.session.access_token);
        if (user) {
          const isProd = process.env.NODE_ENV === 'production';
          const res = NextResponse.json({ authenticated: true, user });
          res.cookies.set('ttp_auth_token', refreshed.session.access_token, {
            httpOnly: true,
            secure: isProd,
            sameSite: 'lax',
            path: '/',
            maxAge: refreshed.session.expires_in || 3600,
          });
          if (refreshed.session.refresh_token) {
            res.cookies.set('ttp_refresh_token', refreshed.session.refresh_token, {
              httpOnly: true,
              secure: isProd,
              sameSite: 'lax',
              path: '/',
              maxAge: 60 * 60 * 24 * 30,
            });
          }
          return res;
        }
      }
    }

    if (!user) {
      return NextResponse.json({ authenticated: false, user: null });
    }

    return NextResponse.json({
      authenticated: true,
      user,
    });
  } catch (err: any) {
    return NextResponse.json({ authenticated: false, user: null, error: err.message }, { status: 500 });
  }
}
