const fs = require('fs');
const path = require('path');

const envFile = fs.readFileSync(path.join(__dirname, '../../frontend/.env.local'), 'utf8');
const env = {};
envFile.split('\n').forEach(line => {
  const parts = line.split('=');
  if (parts.length >= 2) {
    const key = parts[0].trim();
    const val = parts.slice(1).join('=').trim().replace(/^['"]|['"]$/g, '');
    env[key] = val;
  }
});

const { createClient } = require(path.join(__dirname, '../../frontend/node_modules/@supabase/supabase-js'));
const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

async function assignRoles() {
  console.log('--- ASSIGNING ROLES IN SUPABASE ---');

  // 1. Fetch all users from Supabase Auth
  const { data: userList, error: listErr } = await supabase.auth.admin.listUsers();
  if (listErr) {
    console.error('Error fetching users:', listErr);
    return;
  }

  console.log(`Found ${userList.users.length} registered users.`);

  // Find or create the two admin accounts
  const superAdminEmail = 'thetoppercentileofficial@gmail.com';
  const adminEmail = 'ankitvishwakarma11072004@gmail.com';

  let superAdminUser = userList.users.find(u => u.email === superAdminEmail);
  let adminUser = userList.users.find(u => u.email === adminEmail);

  // If adminUser does not exist yet, create it via admin API with email confirmed
  if (!adminUser) {
    console.log(`User ${adminEmail} not found. Creating user in Supabase Auth...`);
    const { data: newAdmin, error: createErr } = await supabase.auth.admin.createUser({
      email: adminEmail,
      email_confirm: true,
      user_metadata: { full_name: 'Ankit Vishwakarma' },
      app_metadata: { role: 'admin' },
    });
    if (createErr) {
      console.error('Failed to create admin user:', createErr);
    } else {
      adminUser = newAdmin.user;
      console.log(`User ${adminEmail} created with ID: ${adminUser.id}`);
    }
  }

  // 1. Assign Super Admin to thetoppercentileofficial@gmail.com
  if (superAdminUser) {
    console.log(`Setting SUPER_ADMIN for ${superAdminEmail} (${superAdminUser.id})...`);
    await supabase.auth.admin.updateUserById(superAdminUser.id, {
      app_metadata: { role: 'super_admin' },
    });

    const { error: saErr } = await supabase.from('admin_user_roles').upsert({
      user_id: superAdminUser.id,
      role: 'super_admin',
      is_active: true,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id' });
    console.log('Super Admin role upsert result:', saErr ? saErr.message : 'SUCCESS');

    // Also update user_profiles if table exists
    try {
      await supabase.from('user_profiles').upsert({
        id: superAdminUser.id,
        email: superAdminEmail,
        full_name: 'The Top Percentile Official',
        role: 'super_admin',
        account_status: 'active',
      });
    } catch {}
  } else {
    console.log(`Notice: ${superAdminEmail} not yet in auth.users.`);
  }

  // 2. Assign Admin to ankitvishwakarma11072004@gmail.com
  if (adminUser) {
    console.log(`Setting ADMIN for ${adminEmail} (${adminUser.id})...`);
    await supabase.auth.admin.updateUserById(adminUser.id, {
      app_metadata: { role: 'admin' },
    });

    const { error: aErr } = await supabase.from('admin_user_roles').upsert({
      user_id: adminUser.id,
      role: 'admin',
      assigned_by: superAdminUser ? superAdminUser.id : null,
      is_active: true,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id' });
    console.log('Admin role upsert result:', aErr ? aErr.message : 'SUCCESS');

    // Also update user_profiles if table exists
    try {
      await supabase.from('user_profiles').upsert({
        id: adminUser.id,
        email: adminEmail,
        full_name: 'Ankit Vishwakarma',
        role: 'admin',
        account_status: 'active',
      });
    } catch {}
  }

  // Verify roles in admin_user_roles
  const { data: finalRoles } = await supabase.from('admin_user_roles').select('*');
  console.log('--- FINAL ADMIN ROLES IN DATABASE ---');
  console.log(finalRoles);
}

assignRoles();
