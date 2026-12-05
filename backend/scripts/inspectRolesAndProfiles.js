const fs = require('fs');
const path = require('path');
const envFile = fs.readFileSync(path.join(__dirname, '../../frontend/.env.local'), 'utf8');
const env = {};
envFile.split('\n').forEach(line => {
  const parts = line.split('=');
  if (parts.length >= 2) env[parts[0].trim()] = parts.slice(1).join('=').trim().replace(/^['"]|['"]$/g, '');
});

const { createClient } = require(path.join(__dirname, '../../node_modules/@supabase/supabase-js'));
const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

async function inspectRolesAndProfiles() {
  console.log('--- ADMIN_USER_ROLES ---');
  const { data: adminRoles, error: e1 } = await supabase.from('admin_user_roles').select('*');
  console.log(adminRoles, e1);

  console.log('--- USER_PROFILES ---');
  const { data: userProfiles, error: e2 } = await supabase.from('user_profiles').select('*');
  console.log(userProfiles, e2);
}

inspectRolesAndProfiles();
