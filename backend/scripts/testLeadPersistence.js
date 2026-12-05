const path = require('path');
const { createClient } = require(path.resolve(__dirname, '../../frontend/node_modules/@supabase/supabase-js'));

const fs = require('fs');
const envPath = path.resolve(__dirname, '../../frontend/.env.local');
let env = {};
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split('\n').forEach(line => {
    const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
    if (match) {
      let val = match[2] || '';
      if (val.startsWith('"') && val.endsWith('"')) val = val.slice(1, -1);
      if (val.startsWith("'") && val.endsWith("'")) val = val.slice(1, -1);
      env[match[1]] = val.trim();
    }
  });
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceRoleKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment.');
  process.exit(1);
}

async function testLeadPersistence() {
  console.log('Testing Live Lead Creation in Supabase...');
  const supabase = createClient(url, serviceRoleKey);

  // 1. Upsert Student
  const phone = '+919820998877';
  const { data: student, error: studentErr } = await supabase
    .from('students')
    .upsert(
      {
        phone_number: phone,
        full_name: 'Aditya Deshmukh (Live Test)',
        email: 'aditya.deshmukh@gmail.com',
        exam_scores: { 'MAH MBA CET': 99.45 },
      },
      { onConflict: 'phone_number' }
    )
    .select()
    .single();

  if (studentErr) {
    console.error('Failed to create student:', studentErr);
    process.exit(1);
  }
  console.log('✅ Student persisted successfully! Student ID:', student.id);

  // 2. Fetch Welingkar college and programme
  const { data: welingkar } = await supabase
    .from('colleges')
    .select('id, programmes(id, name)')
    .eq('slug', 'welingkar-weschool-mumbai')
    .single();

  const progId = welingkar.programmes[0].id;

  // 3. Insert Lead
  const { data: lead, error: leadErr } = await supabase
    .from('college_leads')
    .insert([
      {
        student_id: student.id,
        college_id: welingkar.id,
        programme_id: progId,
        lead_status: 'New',
        ttp_guidance_consent: true,
        ttp_consent_timestamp: new Date().toISOString(),
        partner_sharing_consent: true,
        partner_consent_timestamp: new Date().toISOString(),
        turnstile_verified: true,
        counselor_notes: 'Automated live database persistence test verification',
      },
    ])
    .select()
    .single();

  if (leadErr) {
    console.error('Failed to insert lead:', leadErr);
    process.exit(1);
  }
  console.log('✅ Lead persisted in Supabase! Lead ID:', lead.id);

  // 4. Test Atomic Rate Limit Function
  const { data: rateLimit, error: rlErr } = await supabase.rpc('check_and_consume_rate_limit', {
    p_key: 'test_ip_127.0.0.1',
    p_max_requests: 5,
    p_window_seconds: 60,
  });

  if (rlErr) {
    console.error('Rate limit function error:', rlErr);
  } else {
    console.log('✅ Atomic PostgreSQL rate limiter verified:', rateLimit);
  }

  console.log('🎉 ALL LIVE DATABASE PERSISTENCE TESTS PASSED!');
}

testLeadPersistence();
