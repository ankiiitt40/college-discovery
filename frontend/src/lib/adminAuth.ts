import { NextRequest, NextResponse } from 'next/server';
import { verifyUserRole, type AuthUserProfile } from '@/lib/serverDb';

export interface AdminAuthOptions {
  superAdminOnly?: boolean;
  requireRecentAuthMinutes?: number;
  requireMfa?: boolean;
}

export type AdminAuthResult =
  | { admin: AuthUserProfile; token: string; error?: never }
  | { admin?: never; token?: never; error: NextResponse };

export function extractAuthToken(request: NextRequest): string | null {
  const cookieToken =
    request.cookies.get('ttp_auth_token')?.value ||
    request.cookies.get('ttp_admin_session')?.value;
  if (cookieToken && cookieToken.trim().length > 0) {
    return cookieToken.trim();
  }

  const authHeader = request.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer.length > 0) return bearer;
  }

  return null;
}

/**
 * Centralized server-side administrator authorization guard.
 * Authenticates the Supabase session token, enforces verified email,
 * checks active role in `admin_user_roles`, and optionally enforces
 * Super Admin, MFA (aal2), and recent authentication checks.
 */
export async function requireAdmin(
  request: NextRequest,
  options: AdminAuthOptions = {}
): Promise<AdminAuthResult> {
  const token = extractAuthToken(request);
  if (!token) {
    return {
      error: NextResponse.json(
        { error: 'Unauthorized: Authentication token is required.' },
        { status: 401 }
      ),
    };
  }

  const user = await verifyUserRole(token);
  if (!user) {
    return {
      error: NextResponse.json(
        { error: 'Unauthorized: Invalid, expired, or suspended session.' },
        { status: 401 }
      ),
    };
  }

  if (!user.emailVerified) {
    return {
      error: NextResponse.json(
        { error: 'Forbidden: Verified email address is required for administrative access.' },
        { status: 403 }
      ),
    };
  }

  if (user.role !== 'admin' && user.role !== 'super_admin') {
    return {
      error: NextResponse.json(
        { error: 'Forbidden: Administrative privileges required.' },
        { status: 403 }
      ),
    };
  }

  if (options.superAdminOnly && user.role !== 'super_admin') {
    return {
      error: NextResponse.json(
        { error: 'Forbidden: Super Admin privileges required.' },
        { status: 403 }
      ),
    };
  }

  // Strict Mandatory MFA in production: Cannot be overridden to false in production
  const isProd = process.env.NODE_ENV === 'production';
  const enforceMfa = isProd ? true : (options.requireMfa ?? (process.env.REQUIRE_ADMIN_MFA === 'true'));
  if (enforceMfa && !user.mfaVerified) {
    return {
      error: NextResponse.json(
        {
          error: 'Forbidden: Multi-Factor Authentication (AAL2) is strictly mandatory for administrator access. Please complete MFA enrollment and verification.',
          mfaRequired: true,
        },
        { status: 403 }
      ),
    };
  }

  // Strict recent authentication check: if timestamp is missing or stale, fail closed
  if (options.requireRecentAuthMinutes) {
    if (!user.lastSignInAt) {
      return {
        error: NextResponse.json(
          { error: 'Forbidden: Missing recent authentication record. Please sign in again with MFA.' },
          { status: 403 }
        ),
      };
    }
    const lastSignInMs = new Date(user.lastSignInAt).getTime();
    const ageMinutes = (Date.now() - lastSignInMs) / (1000 * 60);
    if (!Number.isFinite(lastSignInMs) || ageMinutes > options.requireRecentAuthMinutes) {
      return {
        error: NextResponse.json(
          { error: 'Forbidden: Recent authentication is required for this sensitive operation. Please sign in again.' },
          { status: 403 }
        ),
      };
    }
  }

  return { admin: user, token };
}
