import { NextRequest, NextResponse } from 'next/server';
import { createRequestAuthClient, isSupabaseConfigured, verifyUserRole, logPlatformAudit } from '@/lib/serverDb';

export async function POST(req: NextRequest) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ error: 'Authentication service is not configured.' }, { status: 503 });
    }

    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required.' },
        { status: 400 }
      );
    }

    const authClient = createRequestAuthClient();
    const { data, error } = await authClient.auth.signInWithPassword({
      email: String(email).trim(),
      password: String(password),
    });

    if (error || !data.session || !data.user) {
      return NextResponse.json(
        { error: error?.message || 'Invalid email or password.' },
        { status: 401 }
      );
    }

    if (!data.user.email_confirmed_at) {
      return NextResponse.json(
        { error: 'Please verify your email address before signing in.' },
        { status: 403 }
      );
    }

    const token = data.session.access_token;
    const profile = await verifyUserRole(token);

    if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) {
      return NextResponse.json(
        { error: 'Forbidden: Active administrator privileges required.' },
        { status: 403 }
      );
    }

    await logPlatformAudit({
      actorId: profile.id,
      actorEmail: profile.email,
      actorRole: profile.role,
      action: 'ADMIN_LOGGED_IN',
      resourceType: 'user',
      resourceId: profile.id,
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id: profile.id,
        email: profile.email,
        fullName: profile.fullName,
        role: profile.role,
      },
    });

    const isProd = process.env.NODE_ENV === 'production';
    const accessMaxAge = data.session.expires_in || 3600;
    const baseCookieOpts = {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax' as const,
      path: '/',
    };

    response.cookies.set('ttp_auth_token', token, { ...baseCookieOpts, maxAge: accessMaxAge });
    response.cookies.set('ttp_admin_session', token, { ...baseCookieOpts, maxAge: accessMaxAge });
    if (data.session.refresh_token) {
      response.cookies.set('ttp_refresh_token', data.session.refresh_token, {
        ...baseCookieOpts,
        maxAge: 60 * 60 * 24 * 7,
      });
    }

    return response;
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Internal authentication error' },
      { status: 500 }
    );
  }
}
