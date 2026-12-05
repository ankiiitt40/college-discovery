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

async function testTables() {
  const tables = [
    'colleges',
    'programmes',
    'admin_user_roles',
    'lead_consents',
    'leads',
    'user_profiles',
    'cms_pages',
    'cms_sections',
    'saved_colleges',
    'student_applications',
    'platform_audit_logs',
  ];

  console.log('--- SUPABASE TABLE AUDIT ---');
  for (const t of tables) {
    const { data, error } = await supabase.from(t).select('id').limit(1);
    if (error) {
      console.log(`[MISSING/ERROR] ${t}: ${error.message} (code: ${error.code})`);
    } else {
      console.log(`[OK] ${t}: Table exists in database.`);
    }
  }

  // Check admin account
  console.log('--- CHECKING SUPER ADMIN ACCOUNT ---');
  const { data: adminRows, error: adminErr } = await supabase
    .from('admin_user_roles')
    .select('*');
  console.log('admin_user_roles count:', adminRows ? adminRows.length : 0, adminRows);
}

testTables();
