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

async function printUsers() {
  const { data, error } = await supabase.auth.admin.listUsers();
  if (error) {
    console.error(error);
    return;
  }
  console.log('--- ALL EXISTING SUPABASE USERS ---');
  data.users.forEach(u => {
    console.log(`Email: ${u.email} | ID: ${u.id}`);
  });
}

printUsers();
