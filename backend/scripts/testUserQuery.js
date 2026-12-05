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

async function testUserQuery() {
  console.log('--- TESTING user_profiles WITH admin_user_roles ---');
  const { data: users, error } = await supabase
    .from('user_profiles')
    .select('*, admin_user_roles(role, is_active, assigned_by, created_at)')
    .order('created_at', { ascending: false });

  console.log('Error:', error);
  console.log('Count:', users ? users.length : 0);
  if (users) {
    users.forEach(u => {
      console.log(`User: ${u.email} | Name: ${u.full_name} | Role: ${u.role} | AdminRole:`, u.admin_user_roles);
    });
  }

  console.log('\n--- TESTING auth.admin.listUsers() ---');
  const { data: authData, error: authErr } = await supabase.auth.admin.listUsers();
  console.log('Auth Error:', authErr);
  console.log('Auth User Count:', authData?.users ? authData.users.length : 0);
  authData?.users?.forEach(u => {
    console.log(`Auth User: ${u.email} | ID: ${u.id} | Confirmed: ${u.email_confirmed_at}`);
  });
}

testUserQuery();
