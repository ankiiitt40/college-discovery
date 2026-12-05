import { NextRequest, NextResponse } from 'next/server';
import { createRequestAuthClient } from '@/lib/serverDb';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const refreshToken = request.cookies.get('ttp_refresh_token')?.value;
    if (!refreshToken) {
      return NextResponse.json({ error: 'No refresh token provided.' }, { status: 401 });
    }

    const authClient = createRequestAuthClient();
    const { data, error } = await authClient.auth.refreshSession({ refresh_token: refreshToken });

    if (error || !data.session || !data.user) {
      const response = NextResponse.json({ error: 'Session expired. Please sign in again.' }, { status: 401 });
      response.cookies.delete('ttp_auth_token');
      response.cookies.delete('ttp_admin_session');
      response.cookies.delete('ttp_refresh_token');
      return response;
    }

    const newAccessToken = data.session.access_token;
    const newRefreshToken = data.session.refresh_token;

    const response = NextResponse.json({
      success: true,
      user: {
        id: data.user.id,
        email: data.user.email,
      },
    });

    const cookieOpts = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax' as const,
      path: '/',
      maxAge: data.session.expires_in || 3600,
    };

    response.cookies.set('ttp_auth_token', newAccessToken, cookieOpts);
    if (newRefreshToken) {
      response.cookies.set('ttp_refresh_token', newRefreshToken, {
        ...cookieOpts,
        maxAge: 60 * 60 * 24 * 30,
      });
    }

    return response;
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
