const fs = require('fs');
const path = require('path');
const envFile = fs.readFileSync(path.join(__dirname, '../../frontend/.env.local'), 'utf8');
const env = {};
envFile.split('\n').forEach(l => {
  const p = l.split('=');
  if (p.length >= 2) env[p[0].trim()] = p.slice(1).join('=').trim().replace(/^['"]|['"]$/g, '');
});

const { createClient } = require(path.join(__dirname, '../../frontend/node_modules/@supabase/supabase-js'));
const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

async function syncAllAuthUsersToProfiles() {
  console.log('=== SYNCING ALL AUTH USERS TO USER_PROFILES ===\n');
  const { data: authList, error: authErr } = await supabase.auth.admin.listUsers();
  if (authErr) {
    console.error('Failed to list auth users:', authErr);
    return;
  }

  console.log(`Found ${authList.users.length} auth.users`);
  for (const u of authList.users) {
    // Check if role is in admin_user_roles
    const { data: adminRole } = await supabase
      .from('admin_user_roles')
      .select('role')
      .eq('user_id', u.id)
      .maybeSingle();

    const role = adminRole?.role || u.app_metadata?.role || u.user_metadata?.role || 'student';
    const fullName = u.user_metadata?.full_name || u.email?.split('@')[0] || 'User';

    const { error: upsertErr } = await supabase.from('user_profiles').upsert({
      id: u.id,
      email: u.email,
      full_name: fullName,
      role: role,
      account_status: 'active',
      is_onboarded: true,
      created_at: u.created_at || new Date().toISOString(),
    }, { onConflict: 'id' });

    if (upsertErr) {
      console.error(`Error syncing profile for ${u.email}:`, upsertErr.message);
    } else {
      console.log(`Synced user_profile: ${u.email} -> ${role}`);
    }
  }

  // Verify total user_profiles now
  const { data: profiles, error: pErr } = await supabase.from('user_profiles').select('id, email, full_name, role');
  console.log(`\nTotal verified user_profiles in DB: ${profiles ? profiles.length : 0}`);
  profiles?.forEach(p => console.log(`Profile: ${p.email} | Name: ${p.full_name} | Role: ${p.role}`));
}

syncAllAuthUsersToProfiles();
