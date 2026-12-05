import { NextRequest, NextResponse } from 'next/server';
import { createRequestAuthClient, getPrivilegedServerSupabase, isSupabaseConfigured, verifyUserRole, logPlatformAudit } from '@/lib/serverDb';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { error: 'Authentication service is not configured.' },
        { status: 503 }
      );
    }

    const body = await request.json();
    const { action, email, password, fullName, returnUrl } = body;

    const authClient = createRequestAuthClient();
    const db = getPrivilegedServerSupabase();

    if (action === 'signup') {
      if (!email || !password || !fullName) {
        return NextResponse.json({ error: 'Full name, email, and password are required.' }, { status: 400 });
      }

      const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
      const { data: signUpData, error: signUpError } = await authClient.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: `${siteUrl}/api/auth/callback`,
        },
      });

      if (signUpError) {
        return NextResponse.json({ error: signUpError.message }, { status: 400 });
      }

      const user = signUpData.user;
      const session = signUpData.session;

      if (user) {
        try {
          await db.from('user_profiles').upsert({
            id: user.id,
            email: user.email,
            full_name: fullName,
            auth_provider: 'email',
            role: 'student',
            account_status: 'active',
            is_onboarded: false,
          });

          await logPlatformAudit({
            actorId: user.id,
            actorEmail: user.email || '',
            actorRole: 'student',
            action: 'USER_REGISTERED',
            resourceType: 'user',
            resourceId: user.id,
            details: { email, auth_provider: 'email', email_confirmed: Boolean(user.email_confirmed_at) },
          });
        } catch (e) {
          console.error('Failed to upsert user_profile:', e);
        }
      }

      const requiresEmailVerification = !session || !user?.email_confirmed_at;

      const response = NextResponse.json({
        success: true,
        requiresEmailVerification,
        message: requiresEmailVerification
          ? 'Registration successful! Please verify your email address via the confirmation link sent to your inbox before signing in.'
          : 'Registration successful!',
        redirectTo: requiresEmailVerification ? '/login?verify=pending' : '/onboarding',
      });

      if (session && user?.email_confirmed_at) {
        const isProd = process.env.NODE_ENV === 'production';
        response.cookies.set('ttp_auth_token', session.access_token, {
          httpOnly: true,
          secure: isProd,
          sameSite: 'lax',
          path: '/',
          maxAge: session.expires_in || 3600,
        });
        if (session.refresh_token) {
          response.cookies.set('ttp_refresh_token', session.refresh_token, {
            httpOnly: true,
            secure: isProd,
            sameSite: 'lax',
            path: '/',
            maxAge: 60 * 60 * 24 * 30,
          });
        }
      }

      return response;
    }

    if (action === 'login') {
      if (!email || !password) {
        return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
      }

      const { data, error } = await authClient.auth.signInWithPassword({
        email,
        password,
      });

      if (error || !data.session || !data.user) {
        return NextResponse.json({ error: error?.message || 'Invalid credentials.' }, { status: 401 });
      }

      if (!data.user.email_confirmed_at) {
        return NextResponse.json(
          { error: 'Please verify your email address before signing in.' },
          { status: 403 }
        );
      }

      const token = data.session.access_token;
      const profile = await verifyUserRole(token);

      if (!profile) {
        return NextResponse.json({ error: 'Account suspended or invalid access.' }, { status: 403 });
      }

      // Determine automatic role-based redirect
      let redirectTo = '/dashboard';
      const isAdminRole = profile.role === 'admin' || profile.role === 'super_admin';
      if (isAdminRole) {
        redirectTo = process.env.NODE_ENV === 'production' ? '/admin/login?mfa=required' : '/admin';
      } else if (!profile.isOnboarded) {
        redirectTo = '/onboarding';
      } else if (returnUrl && returnUrl.startsWith('/') && !returnUrl.startsWith('//')) {
        redirectTo = returnUrl;
      }

      await logPlatformAudit({
        actorId: profile.id,
        actorEmail: profile.email,
        actorRole: profile.role,
        action: 'USER_LOGGED_IN',
        resourceType: 'user',
        resourceId: profile.id,
      });

      const response = NextResponse.json({
        success: true,
        user: profile,
        redirectTo,
      });

      const isProd = process.env.NODE_ENV === 'production';
      const accessMaxAge = data.session.expires_in || 3600;
      const refreshMaxAge = isAdminRole ? 60 * 60 * 24 * 7 : 60 * 60 * 24 * 30;
      const baseCookieOpts = {
        httpOnly: true,
        secure: isProd,
        sameSite: 'lax' as const,
        path: '/',
      };

      // Set access & refresh cookies with synchronized lifetimes
      response.cookies.set('ttp_auth_token', token, { ...baseCookieOpts, maxAge: accessMaxAge });
      if (data.session.refresh_token) {
        response.cookies.set('ttp_refresh_token', data.session.refresh_token, {
          ...baseCookieOpts,
          maxAge: refreshMaxAge,
        });
      }

      // If admin, also set ttp_admin_session for backward compatibility with existing middleware
      if (isAdminRole) {
        response.cookies.set('ttp_admin_session', token, {
          ...baseCookieOpts,
          maxAge: accessMaxAge,
        });
      }

      return response;
    }

    if (action === 'forgot_password') {
      if (!email) {
        return NextResponse.json({ error: 'Email is required' }, { status: 400 });
      }

      const redirectUri = `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/reset-password`;
      const { error } = await authClient.auth.resetPasswordForEmail(email, {
        redirectTo: redirectUri,
      });

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      await logPlatformAudit({
        actorEmail: email,
        actorRole: 'anonymous',
        action: 'REQUESTED_PASSWORD_RESET',
        resourceType: 'user',
      });

      return NextResponse.json({ success: true, message: 'Recovery email sent' });
    }

    if (action === 'reset_password') {
      const token = request.cookies.get('ttp_auth_token')?.value;
      if (!token) {
        return NextResponse.json({ error: 'Valid recovery session is required' }, { status: 401 });
      }

      const user = await verifyUserRole(token);
      if (!user) {
        return NextResponse.json({ error: 'Invalid or expired session' }, { status: 401 });
      }

      const { password } = body;
      const scopedAuth = createRequestAuthClient(token);
      const { error } = await scopedAuth.auth.updateUser({
        password,
      });

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      await logPlatformAudit({
        actorId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        action: 'PASSWORD_RESET_COMPLETED',
        resourceType: 'user',
        resourceId: user.id,
      });

      return NextResponse.json({ success: true, message: 'Password updated successfully' });
    }

    if (action === 'logout') {
      const token = request.cookies.get('ttp_auth_token')?.value || request.cookies.get('ttp_admin_session')?.value;
      if (token) {
        try {
          const scopedAuth = createRequestAuthClient(token);
          await scopedAuth.auth.signOut();
        } catch {
          // Proceed with cookie deletion even if upstream signOut fails
        }
      }
      const response = NextResponse.json({ success: true, redirectTo: '/' });
      response.cookies.delete('ttp_auth_token');
      response.cookies.delete('ttp_admin_session');
      response.cookies.delete('ttp_refresh_token');
      return response;
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (err: any) {
    console.error('Unified auth error:', err);
    return NextResponse.json({ error: err.message || 'Internal authentication error' }, { status: 500 });
  }
}
