import { NextRequest, NextResponse } from 'next/server';
import { getPrivilegedServerSupabase, logPlatformAudit } from '@/lib/serverDb';
import { requireAdmin } from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';

const ALLOWED_PROMOTE_ROLES = new Set(['admin', 'super_admin']);
const ALLOWED_ACCOUNT_STATUSES = new Set(['active', 'suspended']);

async function getTargetEffectiveRole(supabase: ReturnType<typeof getPrivilegedServerSupabase>, userId: string) {
  const { data: roleRow, error } = await supabase
    .from('admin_user_roles')
    .select('role, is_active')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to verify target role: ${error.message}`);
  }
  if (roleRow && roleRow.is_active === true) {
    return roleRow.role as 'admin' | 'super_admin' | 'counselor';
  }
  return 'student';
}

async function countActiveSuperAdmins(supabase: ReturnType<typeof getPrivilegedServerSupabase>): Promise<number> {
  const { data: superRows, error: roleErr } = await supabase
    .from('admin_user_roles')
    .select('user_id')
    .eq('role', 'super_admin')
    .eq('is_active', true);

  if (roleErr) {
    throw new Error(`Failed to count active Super Admins: ${roleErr.message}`);
  }
  if (!superRows || superRows.length === 0) return 0;

  const ids = superRows.map((r) => r.user_id);
  const { data: activeProfiles, error: profErr } = await supabase
    .from('user_profiles')
    .select('id, account_status')
    .in('id', ids);

  if (profErr) {
    throw new Error(`Failed to verify active Super Admin profiles: ${profErr.message}`);
  }

  return (activeProfiles || []).filter((p) => p.account_status !== 'suspended').length;
}

export async function GET(request: NextRequest) {
  try {
    const auth = await requireAdmin(request);
    if (auth.error) return auth.error;

    const supabase = getPrivilegedServerSupabase();

    // 1. Fetch user_profiles
    const { data: profiles, error: profileErr } = await supabase
      .from('user_profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (profileErr) {
      console.error('[AdminUsers] user_profiles error:', profileErr.message);
      return NextResponse.json({ error: 'Failed to retrieve user profiles.' }, { status: 500 });
    }

    // 2. Fetch admin_user_roles to join permissions by user_id
    const { data: adminRoles, error: roleErr } = await supabase
      .from('admin_user_roles')
      .select('*');

    if (roleErr) {
      console.error('[AdminUsers] admin_user_roles error:', roleErr.message);
    }

    const rolesByUserId = new Map<string, any>();
    (adminRoles || []).forEach((r) => {
      rolesByUserId.set(r.user_id, r);
    });

    // 3. Assemble joined user payload
    const users = (profiles || []).map((p) => {
      const adminRole = rolesByUserId.get(p.id);
      return {
        ...p,
        admin_user_roles: adminRole ? [adminRole] : [],
        effectiveRole: adminRole?.is_active ? adminRole.role : (p.role || 'student'),
      };
    });

    return NextResponse.json({ users });
  } catch (err: any) {
    console.error('[AdminUsers] Unexpected error:', err);
    return NextResponse.json({ error: 'An unexpected error occurred while loading users.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireAdmin(request, {
      requireRecentAuthMinutes: 120,
    });
    if (auth.error) return auth.error;
    const admin = auth.admin;

    const body = await request.json();
    const { action, targetUserId, newRole } = body;

    const supabase = getPrivilegedServerSupabase();

    // Action 1: Promote verified eligible student to admin (or super_admin by super_admin)
    if (action === 'promote_to_admin') {
      if (!targetUserId || typeof targetUserId !== 'string') {
        return NextResponse.json({ error: 'targetUserId is required.' }, { status: 400 });
      }

      const requestedRole = newRole || 'admin';
      if (!ALLOWED_PROMOTE_ROLES.has(requestedRole)) {
        return NextResponse.json({ error: 'Invalid target role.' }, { status: 400 });
      }

      if (requestedRole === 'super_admin' && admin.role !== 'super_admin') {
        return NextResponse.json({ error: 'Only Super Admin can assign Super Admin privileges.' }, { status: 403 });
      }

      // Verify target user exists, has verified email, and check existing role
      const { data: targetAuth, error: targetAuthErr } = await supabase.auth.admin.getUserById(targetUserId);
      if (targetAuthErr || !targetAuth?.user) {
        return NextResponse.json({ error: 'Target user not found.' }, { status: 404 });
      }
      if (!targetAuth.user.email_confirmed_at) {
        return NextResponse.json(
          { error: 'Forbidden: Only accounts with verified email ownership can be promoted.' },
          { status: 403 }
        );
      }

      const { data: targetProfile, error: profErr } = await supabase
        .from('user_profiles')
        .select('account_status')
        .eq('id', targetUserId)
        .maybeSingle();

      if (profErr) {
        return NextResponse.json({ error: profErr.message }, { status: 500 });
      }
      if (targetProfile?.account_status === 'suspended') {
        return NextResponse.json({ error: 'Cannot promote a suspended account.' }, { status: 400 });
      }

      const targetExistingRole = await getTargetEffectiveRole(supabase, targetUserId);
      if (targetExistingRole === 'super_admin' && admin.role !== 'super_admin') {
        return NextResponse.json(
          { error: 'Forbidden: Normal Admin cannot modify a protected Super Admin account.' },
          { status: 403 }
        );
      }
      if (admin.role !== 'super_admin' && targetExistingRole !== 'student') {
        return NextResponse.json(
          { error: 'Forbidden: Normal Admin may only promote eligible student accounts.' },
          { status: 403 }
        );
      }

      const { error: roleUpsertErr } = await supabase.from('admin_user_roles').upsert(
        {
          user_id: targetUserId,
          role: requestedRole,
          assigned_by: admin.id,
          is_active: true,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      );
      if (roleUpsertErr) {
        return NextResponse.json({ error: roleUpsertErr.message }, { status: 500 });
      }

      const { error: profUpdateErr } = await supabase
        .from('user_profiles')
        .update({
          role: requestedRole,
          updated_at: new Date().toISOString(),
        })
        .eq('id', targetUserId);
      if (profUpdateErr) {
        return NextResponse.json({ error: profUpdateErr.message }, { status: 500 });
      }

      const { error: authUpdateErr } = await supabase.auth.admin.updateUserById(targetUserId, {
        app_metadata: { role: requestedRole },
      });
      if (authUpdateErr) {
        return NextResponse.json({ error: authUpdateErr.message }, { status: 500 });
      }

      await logPlatformAudit({
        actorId: admin.id,
        actorEmail: admin.email,
        actorRole: admin.role,
        action: 'PROMOTED_ADMIN',
        resourceType: 'user',
        resourceId: targetUserId,
        details: { newRole: requestedRole, previousRole: targetExistingRole, assignedBy: admin.email },
      });

      return NextResponse.json({ success: true, message: `User promoted to ${requestedRole}` });
    }

    // Action 2: Revoke Admin Privileges (SUPER ADMIN ONLY)
    if (action === 'revoke_admin') {
      if (admin.role !== 'super_admin') {
        return NextResponse.json({ error: 'Only Super Admin can revoke administrative access.' }, { status: 403 });
      }
      if (!targetUserId || typeof targetUserId !== 'string') {
        return NextResponse.json({ error: 'targetUserId is required.' }, { status: 400 });
      }
      if (targetUserId === admin.id) {
        return NextResponse.json({ error: 'Cannot revoke your own Super Admin access.' }, { status: 400 });
      }

      const targetExistingRole = await getTargetEffectiveRole(supabase, targetUserId);
      if (targetExistingRole === 'super_admin') {
        const activeSupers = await countActiveSuperAdmins(supabase);
        if (activeSupers <= 1) {
          return NextResponse.json(
            { error: 'Cannot revoke the final active Super Admin account.' },
            { status: 400 }
          );
        }
      }

      const { error: roleErr } = await supabase
        .from('admin_user_roles')
        .update({
          is_active: false,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', targetUserId);
      if (roleErr) {
        return NextResponse.json({ error: roleErr.message }, { status: 500 });
      }

      const { error: profErr } = await supabase
        .from('user_profiles')
        .update({
          role: 'student',
          updated_at: new Date().toISOString(),
        })
        .eq('id', targetUserId);
      if (profErr) {
        return NextResponse.json({ error: profErr.message }, { status: 500 });
      }

      const { error: authErr } = await supabase.auth.admin.updateUserById(targetUserId, {
        app_metadata: { role: 'student' },
      });
      if (authErr) {
        return NextResponse.json({ error: authErr.message }, { status: 500 });
      }

      await logPlatformAudit({
        actorId: admin.id,
        actorEmail: admin.email,
        actorRole: admin.role,
        action: 'REVOKED_ADMIN',
        resourceType: 'user',
        resourceId: targetUserId,
      });

      return NextResponse.json({ success: true, message: 'Admin privileges revoked.' });
    }

    // Action 3: Suspend or Reactivate Account
    if (action === 'toggle_status') {
      const { status } = body;
      if (!targetUserId || typeof targetUserId !== 'string') {
        return NextResponse.json({ error: 'targetUserId is required.' }, { status: 400 });
      }
      if (!status || !ALLOWED_ACCOUNT_STATUSES.has(status)) {
        return NextResponse.json({ error: 'Invalid status. Allowed values: active, suspended.' }, { status: 400 });
      }
      if (targetUserId === admin.id && status === 'suspended') {
        return NextResponse.json({ error: 'Cannot suspend your own account.' }, { status: 400 });
      }

      const targetExistingRole = await getTargetEffectiveRole(supabase, targetUserId);
      if (
        (targetExistingRole === 'admin' || targetExistingRole === 'super_admin' || targetExistingRole === 'counselor') &&
        admin.role !== 'super_admin'
      ) {
        return NextResponse.json(
          { error: 'Forbidden: Only Super Admin can suspend or reactivate administrator accounts.' },
          { status: 403 }
        );
      }

      if (status === 'suspended' && targetExistingRole === 'super_admin') {
        const activeSupers = await countActiveSuperAdmins(supabase);
        if (activeSupers <= 1) {
          return NextResponse.json(
            { error: 'Cannot suspend the final active Super Admin account.' },
            { status: 400 }
          );
        }
      }

      const { data: updatedProfile, error: updateErr } = await supabase
        .from('user_profiles')
        .update({
          account_status: status,
          updated_at: new Date().toISOString(),
        })
        .eq('id', targetUserId)
        .select('id, account_status')
        .maybeSingle();

      if (updateErr) {
        return NextResponse.json({ error: updateErr.message }, { status: 500 });
      }
      if (!updatedProfile) {
        return NextResponse.json({ error: 'Target user profile not found.' }, { status: 404 });
      }

      await logPlatformAudit({
        actorId: admin.id,
        actorEmail: admin.email,
        actorRole: admin.role,
        action: `ACCOUNT_${status.toUpperCase()}`,
        resourceType: 'user',
        resourceId: targetUserId,
      });

      return NextResponse.json({ success: true, status: updatedProfile.account_status });
    }

    // Action 4: Invite new student account (Direct admin creation is prohibited)
    if (action === 'create_user') {
      const { email, fullName, initialRole } = body;

      if (!email || !fullName) {
        return NextResponse.json({ error: 'Email and fullName are required.' }, { status: 400 });
      }

      if (initialRole && initialRole !== 'student') {
        return NextResponse.json(
          { error: 'Forbidden: Direct administrative account creation is disabled. Invite as student and promote after verification.' },
          { status: 403 }
        );
      }

      const redirectTo = `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/auth/callback`;
      const { data: invited, error: inviteErr } = await supabase.auth.admin.inviteUserByEmail(email, {
        data: { full_name: fullName },
        redirectTo,
      });

      if (inviteErr || !invited?.user) {
        return NextResponse.json({ error: inviteErr?.message || 'Failed to invite user.' }, { status: 400 });
      }

      const { error: profErr } = await supabase.from('user_profiles').upsert({
        id: invited.user.id,
        email,
        full_name: fullName,
        role: 'student',
        account_status: 'active',
        auth_provider: 'email',
      });

      if (profErr) {
        return NextResponse.json({ error: profErr.message }, { status: 500 });
      }

      await logPlatformAudit({
        actorId: admin.id,
        actorEmail: admin.email,
        actorRole: admin.role,
        action: 'INVITED_STUDENT_USER',
        resourceType: 'user',
        resourceId: invited.user.id,
        details: { email },
      });

      return NextResponse.json({
        success: true,
        user: invited.user,
        role: 'student',
        message: 'Invitation email sent. User must verify email before login or promotion.',
      });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
