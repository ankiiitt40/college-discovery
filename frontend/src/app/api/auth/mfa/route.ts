import { NextRequest, NextResponse } from 'next/server';
import { createRequestAuthClient, getPrivilegedServerSupabase, verifyUserRole, logPlatformAudit } from '@/lib/serverDb';
import { extractAuthToken } from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';

/**
 * Endpoint for administrator MFA enrollment and verification challenge.
 * Uses standard Supabase Auth MFA factors (TOTP).
 */
export async function GET(request: NextRequest) {
  try {
    const token = extractAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const user = await verifyUserRole(token);
    if (!user || (user.role !== 'admin' && user.role !== 'super_admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const authClient = createRequestAuthClient(token);
    const { data: factors, error: factorsErr } = await authClient.auth.mfa.listFactors();
    if (factorsErr) return NextResponse.json({ error: factorsErr.message }, { status: 500 });

    const { data: aalData } = await authClient.auth.mfa.getAuthenticatorAssuranceLevel();

    return NextResponse.json({
      mfaVerified: aalData?.currentLevel === 'aal2',
      nextLevel: aalData?.nextLevel || 'aal1',
      totpFactors: factors?.totp || [],
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const token = extractAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const user = await verifyUserRole(token);
    if (!user || (user.role !== 'admin' && user.role !== 'super_admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { action, factorId, code } = body;
    const authClient = createRequestAuthClient(token);

    if (action === 'enroll') {
      const { data, error } = await authClient.auth.mfa.enroll({
        factorType: 'totp',
        issuer: 'TheTopPercentile',
        friendlyName: user.email,
      });

      if (error) return NextResponse.json({ error: error.message }, { status: 400 });

      return NextResponse.json({
        success: true,
        factorId: data.id,
        qrCode: data.totp.qr_code,
        secret: data.totp.secret,
        uri: data.totp.uri,
      });
    }

    if (action === 'challenge_and_verify') {
      if (!factorId || !code) {
        return NextResponse.json({ error: 'factorId and 6-digit code are required.' }, { status: 400 });
      }

      const { data: challengeData, error: challengeErr } = await authClient.auth.mfa.challenge({ factorId });
      if (challengeErr) return NextResponse.json({ error: challengeErr.message }, { status: 400 });

      const { data: verifyData, error: verifyErr } = await authClient.auth.mfa.verify({
        factorId,
        challengeId: challengeData.id,
        code: String(code).trim(),
      });

      if (verifyErr) return NextResponse.json({ error: verifyErr.message }, { status: 400 });

      await logPlatformAudit({
        actorId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        action: 'MFA_CHALLENGE_VERIFIED',
        resourceType: 'auth_mfa',
        resourceId: factorId,
      });

      const response = NextResponse.json({
        success: true,
        mfaVerified: true,
        message: 'MFA successfully verified! Elevated to AAL2.',
      });

      if (verifyData.access_token) {
        const cookieOpts = {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax' as const,
          path: '/',
          maxAge: 60 * 60 * 24 * 7,
        };
        response.cookies.set('ttp_auth_token', verifyData.access_token, cookieOpts);
        response.cookies.set('ttp_admin_session', verifyData.access_token, cookieOpts);

        // Synchronize and persist returned refresh token
        if (verifyData.refresh_token) {
          response.cookies.set('ttp_refresh_token', verifyData.refresh_token, {
            ...cookieOpts,
            maxAge: 60 * 60 * 24 * 30, // 30 days
          });
        }
      }

      return response;
    }

    return NextResponse.json({ error: 'Invalid MFA action' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
