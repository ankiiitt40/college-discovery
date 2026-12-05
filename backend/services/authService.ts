import 'server-only';
import { createRequestAuthClient, getPrivilegedServerSupabase, isSupabaseConfigured } from '../lib/supabase/serverClient';

export type UserRole = 'student' | 'admin' | 'super_admin';

export interface AuthUserProfile {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  isOnboarded?: boolean;
  avatarUrl?: string;
  accountStatus?: string;
  emailVerified: boolean;
  mfaVerified: boolean;
  lastSignInAt?: string;
}

/**
 * Validates a user token with Supabase Auth using an isolated request-scoped ANON client.
 * CRITICAL SECURITY RULES:
 * 1. Never uses a shared service-role singleton for user authentication.
 * 2. Authorisation roles are strictly verified from `admin_user_roles` (`is_active === true`).
 * 3. Unverified email accounts cannot hold administrative privileges.
 * 4. Fails closed if `user_profiles` or `admin_user_roles` queries fail.
 */
export async function verifyUserRole(accessToken: string): Promise<AuthUserProfile | null> {
  if (!accessToken || !isSupabaseConfigured()) {
    return null;
  }

  try {
    const authClient = createRequestAuthClient(accessToken);
    const { data: { user }, error } = await authClient.auth.getUser(accessToken);

    if (error || !user) {
      return null;
    }

    const emailVerified = Boolean(user.email_confirmed_at);

    // Inspect MFA assurance level from the verified session factors/claims
    let mfaVerified = false;
    try {
      const { data: aalData } = await authClient.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aalData && aalData.currentLevel === 'aal2') {
        mfaVerified = true;
      }
    } catch {
      mfaVerified = false;
    }

    const db = getPrivilegedServerSupabase();

    // 1. Fail-closed check on `user_profiles` for account suspension status
    const { data: profileRow, error: profileError } = await db
      .from('user_profiles')
      .select('full_name, is_onboarded, avatar_url, role, account_status')
      .eq('id', user.id)
      .maybeSingle();

    if (profileError) {
      console.error('Security fail-closed: user_profiles lookup failed:', profileError.message);
      return null;
    }

    if (profileRow && profileRow.account_status === 'suspended') {
      return null; // Deny access to suspended accounts
    }

    // 2. Check protected database table `admin_user_roles` (Authoritative single store for staff)
    let role: UserRole = 'student';
    const { data: adminRow, error: adminError } = await db
      .from('admin_user_roles')
      .select('role, is_active')
      .eq('user_id', user.id)
      .maybeSingle();

    if (adminError) {
      console.error('Security fail-closed: admin_user_roles lookup failed:', adminError.message);
      return null;
    }

    if (adminRow && adminRow.is_active === true && emailVerified) {
      if (adminRow.role === 'super_admin') role = 'super_admin';
      else if (adminRow.role === 'admin' || adminRow.role === 'counselor') role = 'admin';
    }

    const fullName = profileRow?.full_name || user.user_metadata?.full_name || user.email?.split('@')[0] || 'User';
    const isOnboarded = Boolean(profileRow?.is_onboarded);
    const avatarUrl = profileRow?.avatar_url || user.user_metadata?.avatar_url || '';

    return {
      id: user.id,
      email: user.email || '',
      fullName,
      role,
      isOnboarded,
      avatarUrl,
      accountStatus: profileRow?.account_status || 'active',
      emailVerified,
      mfaVerified,
      lastSignInAt: user.last_sign_in_at,
    };
  } catch (err) {
    console.error('Error verifying user role:', err);
    return null;
  }
}

/**
 * Logs a platform security or operational event to platform_audit_logs.
 * Reliably checks and inspects returned errors so failed audit writes do not go unnoticed.
 */
export async function logPlatformAudit(params: {
  actorId?: string;
  actorEmail?: string;
  actorRole: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  details?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
}): Promise<boolean> {
  try {
    const supabase = getPrivilegedServerSupabase();
    const { error } = await supabase.from('platform_audit_logs').insert({
      actor_id: params.actorId || null,
      actor_email: params.actorEmail || null,
      actor_role: params.actorRole,
      action: params.action,
      resource_type: params.resourceType,
      resource_id: params.resourceId || null,
      details: params.details || {},
      ip_address: params.ipAddress || null,
      user_agent: params.userAgent || null,
    });

    if (error) {
      console.error(`FATAL_AUDIT_LOG_FAILURE: [${params.action}] on ${params.resourceType}:`, error.message);
      return false;
    }
    return true;
  } catch (err: any) {
    console.error(`FATAL_AUDIT_LOG_EXCEPTION: [${params.action}]:`, err?.message || err);
    return false;
  }
}

/**
 * Role-Based Access Control matrix
 */
export function canAccessAdmin(role: UserRole): boolean {
  return role === 'admin' || role === 'super_admin';
}

export function canManageAdministrators(role: UserRole): boolean {
  return role === 'super_admin';
}

export function canRevokeAdmin(role: UserRole): boolean {
  return role === 'super_admin';
}

export function canPromoteToAdmin(role: UserRole): boolean {
  return role === 'super_admin' || role === 'admin';
}

export function canExportPartnerLeads(role: UserRole): boolean {
  return role === 'super_admin' || role === 'admin';
}

