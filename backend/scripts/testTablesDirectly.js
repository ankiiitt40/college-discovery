const fs = require('fs');
const path = require('path');
const https = require('https');

const envFile = fs.readFileSync(path.join(__dirname, '../../frontend/.env.local'), 'utf8');
const env = {};
envFile.split('\n').forEach(l => {
  const p = l.split('=');
  if (p.length >= 2) env[p[0].trim()] = p.slice(1).join('=').trim().replace(/^['"]|['"]$/g, '');
});

const { createClient } = require(path.join(__dirname, '../../frontend/node_modules/@supabase/supabase-js'));
const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

async function testTables() {
  console.log('Testing existing tables in Supabase...');
  const tables = [
    'colleges',
    'programmes',
    'admin_user_roles',
    'college_leads',
    'user_profiles',
    'saved_colleges',
    'student_applications',
    'cms_pages',
    'platform_audit_logs'
  ];

  for (const t of tables) {
    const { data, error } = await supabase.from(t).select('*').limit(1);
    if (error) {
      console.log(`❌ Table [${t}] Error: ${error.message} (Code: ${error.code})`);
    } else {
      console.log(`✅ Table [${t}] EXISTS and reachable (rows: ${data?.length})`);
    }
  }
}

testTables();
