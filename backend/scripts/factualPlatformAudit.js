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

async function runFactualAudit() {
  console.log('=== TTP PLATFORM FACTUAL DATABASE & PERSISTENCE AUDIT ===\n');
  
  // 1. Check all expected tables
  const tables = [
    'colleges',
    'programmes',
    'admin_user_roles',
    'college_leads',
    'user_profiles',
    'student_preferences',
    'student_exam_scores',
    'saved_colleges',
    'student_applications',
    'cms_pages',
    'cms_sections',
    'cms_versions',
    'platform_audit_logs',
    'historical_cutoffs',
    'data_import_logs',
    'mentorship_appointments',
    'shareable_shortlists'
  ];

  const results = {};
  for (const t of tables) {
    const { count, error } = await supabase.from(t).select('*', { count: 'exact', head: true });
    if (error) {
      results[t] = { exists: false, error: error.message };
      console.log(`❌ Table [${t}]: NOT ACCESSIBLE (${error.message})`);
    } else {
      results[t] = { exists: true, rowCount: count };
      console.log(`✅ Table [${t}]: EXISTS (Live Rows: ${count})`);
    }
  }

  // 2. Test actual write/read persistence
  console.log('\n--- Testing End-to-End Persistence Write/Read ---');
  
  // Test User Profiles
  const testUserId = '7a6a73f8-7880-4038-858d-31c1d0750e4a'; // Super admin user
  const { data: profileData, error: profileErr } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', testUserId);
  console.log('User Profile Query:', profileErr ? profileErr.message : `Found: ${profileData?.length} rows`);

  // Test Audit Log Insert
  const { data: auditData, error: auditErr } = await supabase
    .from('platform_audit_logs')
    .insert({
      actor_id: testUserId,
      actor_email: 'thetoppercentileofficial@gmail.com',
      actor_role: 'super_admin',
      action: 'SYSTEM_AUDIT_VERIFICATION',
      resource_type: 'system',
      resource_id: 'audit-001',
      details: { timestamp: new Date().toISOString(), verification: 'passed' }
    })
    .select();
  console.log('Audit Log Write Persistence:', auditErr ? auditErr.message : `SUCCESS: Inserted Log ID ${auditData?.[0]?.id}`);

  // Test Mentorship Appointment Insert
  const { data: mentorData, error: mentorErr } = await supabase
    .from('mentorship_appointments')
    .insert({
      mentor_id: 'm1',
      mentor_name: 'Rohan Deshmukh (JBIMS)',
      student_name: 'Audit Test Aspirant',
      student_email: 'test@thetoppercentile.com',
      student_phone: '+919876543210',
      discussion_topic: 'CAP Option Form Strategy',
      appointment_slot: 'Tomorrow, 8:00 PM',
      status: 'confirmed'
    })
    .select();
  console.log('Mentorship Booking Write Persistence:', mentorErr ? mentorErr.message : `SUCCESS: Inserted Booking ID ${mentorData?.[0]?.id}`);

  console.log('\n=== AUDIT RUN COMPLETED ===');
}

runFactualAudit();
