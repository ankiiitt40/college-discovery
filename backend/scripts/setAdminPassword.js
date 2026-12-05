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

async function setPassword() {
  const adminEmail = process.env.ADMIN_EMAIL || process.argv[2];
  const defaultPassword = process.env.ADMIN_PASSWORD;
  
  if (!adminEmail || !defaultPassword) {
    console.error('Usage: ADMIN_PASSWORD=<secret> node setAdminPassword.js <email> (or set ADMIN_EMAIL and ADMIN_PASSWORD env vars)');
    process.exit(1);
  }

  const { data: userList, error: listErr } = await supabase.auth.admin.listUsers();
  if (listErr) {
    console.error('Error fetching users:', listErr);
    return;
  }

  const user = userList.users.find(u => u.email === adminEmail);
  if (!user) {
    console.error('User not found:', adminEmail);
    return;
  }

  console.log(`Setting password for ${adminEmail} (ID: ${user.id})...`);
  const { data, error } = await supabase.auth.admin.updateUserById(user.id, {
    password: defaultPassword,
    email_confirm: true,
  });

  if (error) {
    console.error('Failed to set password:', error.message);
  } else {
    console.log(`Password updated successfully for ${adminEmail}.`);
  }
}

setPassword();
