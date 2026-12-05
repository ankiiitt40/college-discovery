const fs = require('fs');
const path = require('path');
const envFile = fs.readFileSync(path.join(__dirname, '../../frontend/.env.local'), 'utf8');
const env = {};
envFile.split('\n').forEach(l => {
  const p = l.split('=');
  if (p.length >= 2) env[p[0].trim()] = p.slice(1).join('=').trim().replace(/^['"]|['"]$/g, '');
});

const { createClient } = require(path.join(__dirname, '../../frontend/node_modules/@supabase/supabase-js'));
const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

async function runNegativeAuthorizationTests() {
  console.log('================================================================');
  console.log('       FACTUAL NEGATIVE AUTHORIZATION & SECURITY TESTS          ');
  console.log('================================================================\n');

  // Test 1: Student attempting to read platform_audit_logs with ANON/Student key
  console.log('Test 1: Unprivileged client attempting to read platform_audit_logs...');
  const { data: auditData, error: auditErr } = await supabase.from('platform_audit_logs').select('*');
  console.log(`Result: ${auditErr ? `ACCESS DENIED (RLS ENFORCED: ${auditErr.message})` : `LEAK DETECTED (${auditData.length} rows exposed)`}`);

  // Test 2: Unprivileged client attempting to read admin_user_roles
  console.log('\nTest 2: Unprivileged client attempting to read admin_user_roles...');
  const { data: roleData, error: roleErr } = await supabase.from('admin_user_roles').select('*');
  console.log(`Result: ${roleErr ? `ACCESS DENIED (RLS ENFORCED: ${roleErr.message})` : `LEAK DETECTED (${roleData.length} rows exposed)`}`);

  // Test 3: Unprivileged client attempting to write to colleges table
  console.log('\nTest 3: Unprivileged client attempting to insert malicious college...');
  const { data: colInsert, error: colErr } = await supabase.from('colleges').insert({
    name: 'Malicious College Insertion',
    slug: 'malicious-college'
  });
  console.log(`Result: ${colErr ? `WRITE REJECTED (RLS ENFORCED: ${colErr.message})` : 'UNAUTHORIZED WRITE ALLOWED'}`);

  // Test 4: Unprivileged client attempting to access data_import_logs
  console.log('\nTest 4: Unprivileged client attempting to read data_import_logs...');
  const { data: importLogs, error: importErr } = await supabase.from('data_import_logs').select('*');
  console.log(`Result: ${importErr ? `ACCESS DENIED (RLS ENFORCED: ${importErr.message})` : `LEAK DETECTED (${importLogs.length} rows exposed)`}`);

  console.log('\n================================================================');
  console.log('        NEGATIVE AUTHORIZATION TESTS AUDIT COMPLETED            ');
  console.log('================================================================');
}

runNegativeAuthorizationTests();
