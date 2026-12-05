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

const requiredPasswords = {
  super_admin: process.env.SUPER_ADMIN_PASSWORD,
  admin: process.env.ADMIN_PASSWORD,
  student: process.env.STUDENT_PASSWORD,
};

if (!requiredPasswords.super_admin || !requiredPasswords.admin || !requiredPasswords.student) {
  console.error('FATAL: SUPER_ADMIN_PASSWORD, ADMIN_PASSWORD, and STUDENT_PASSWORD environment variables are required.');
  process.exit(1);
}

const ACCOUNTS = [
  {
    role: 'super_admin',
    email: process.env.SUPER_ADMIN_EMAIL || 'thetoppercentileofficial@gmail.com',
    password: requiredPasswords.super_admin,
    fullName: 'TTP Super Admin',
  },
  {
    role: 'admin',
    email: process.env.ADMIN_EMAIL || 'ankitvishwakarma11072004@gmail.com',
    password: requiredPasswords.admin,
    fullName: 'Ankit Vishwakarma',
  },
  {
    role: 'student',
    email: process.env.STUDENT_EMAIL || 'student@thetoppercentile.com',
    password: requiredPasswords.student,
    fullName: 'Aakash Verma (Demo Student)',
  }
];

async function ensureAccounts() {
  console.log('--- Setting Up All 3 Access Accounts ---');
  const { data: userList, error: listErr } = await supabase.auth.admin.listUsers();
  if (listErr) {
    console.error('List users error:', listErr);
    return;
  }

  for (const acc of ACCOUNTS) {
    let existing = userList.users.find(u => u.email.toLowerCase() === acc.email.toLowerCase());
    let userId = null;

    if (!existing) {
      console.log(`Creating user: ${acc.email} (${acc.role})...`);
      const { data: createData, error: createErr } = await supabase.auth.admin.createUser({
        email: acc.email,
        password: acc.password,
        email_confirm: true,
        user_metadata: { full_name: acc.fullName },
      });
      if (createErr) {
        console.error(`Failed to create ${acc.email}:`, createErr.message);
        continue;
      }
      userId = createData.user.id;
      console.log(`Created user ${acc.email} with ID: ${userId}`);
    } else {
      userId = existing.id;
      console.log(`Updating password for ${acc.email} (${acc.role})...`);
      const { error: updateErr } = await supabase.auth.admin.updateUserById(userId, {
        password: acc.password,
        email_confirm: true,
        user_metadata: { full_name: acc.fullName },
      });
      if (updateErr) {
        console.error(`Update password failed for ${acc.email}:`, updateErr.message);
      } else {
        console.log(`Password set for ${acc.email}`);
      }
    }

    // Role table injection
    if (acc.role === 'admin' || acc.role === 'super_admin') {
      const { error: roleErr } = await supabase.from('admin_user_roles').upsert({
        user_id: userId,
        role: acc.role,
        granted_at: new Date().toISOString(),
      }, { onConflict: 'user_id' });
      if (roleErr) console.error(`Failed to insert into admin_user_roles:`, roleErr.message);
      else console.log(`Injected role '${acc.role}' into admin_user_roles for ${acc.email}`);
    }

    // Also update user_profiles if table exists
    try {
      await supabase.from('user_profiles').upsert({
        id: userId,
        email: acc.email,
        full_name: acc.fullName,
        role: acc.role,
        account_status: 'active',
        is_onboarded: true,
      }, { onConflict: 'id' });
      console.log(`Updated user_profiles for ${acc.email}`);
    } catch (e) {
      // Table might not exist yet if migration 0003 isn't run, which is okay
    }
  }

  console.log('\n--- ALL 3 ACCOUNTS READY ---');
}

ensureAccounts();
