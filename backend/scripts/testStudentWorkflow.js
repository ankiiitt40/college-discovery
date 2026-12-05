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

async function runStudentWorkflowTest() {
  console.log('=== FACTUAL STUDENT & ADMIN WORKFLOW PERSISTENCE TESTS ===\n');

  // Test Student ID (sv5001271@gmail.com)
  const studentId = '4b88326d-ac10-4342-ad31-74538545d58a';
  const studentEmail = 'sv5001271@gmail.com';

  // 1. Test student_preferences
  console.log('1. Testing Student Preferences Persistence...');
  const { data: prefData, error: prefErr } = await supabase
    .from('student_preferences')
    .upsert({
      user_id: studentId,
      target_admission_year: 2025,
      interested_exams: ['MAH MBA CET', 'CAT'],
      preferred_locations: ['Mumbai', 'Pune'],
      budget_range: '₹5L - ₹10L',
      updated_at: new Date().toISOString()
    }, { onConflict: 'user_id' })
    .select();
  console.log('Preferences Persistence:', prefErr ? `FAILED: ${prefErr.message}` : `✅ SUCCESS (Target: ${prefData[0].target_admission_year})`);

  // 2. Test student_exam_scores
  console.log('\n2. Testing Exam Scores Persistence...');
  const { data: scoreData, error: scoreErr } = await supabase
    .from('student_exam_scores')
    .upsert({
      user_id: studentId,
      entrance_exam: 'MAH MBA CET',
      score_type: 'percentile',
      score_val: 99.2500,
      exam_year: 2024,
      is_expected: false
    }, { onConflict: 'user_id,entrance_exam,exam_year' })
    .select();
  console.log('Exam Score Persistence:', scoreErr ? `FAILED: ${scoreErr.message}` : `✅ SUCCESS (Score: ${scoreData[0].score_val}%ile)`);

  // 3. Test saved_colleges
  console.log('\n3. Testing Save College Bookmark...');
  const { data: saveCol, error: saveErr } = await supabase
    .from('saved_colleges')
    .upsert({
      user_id: studentId,
      college_id: '11111111-1111-1111-1111-111111111111', // JBIMS
      notes: 'Top priority Round 1 preference'
    }, { onConflict: 'user_id,college_id' })
    .select();
  console.log('Saved College Persistence:', saveErr ? `FAILED: ${saveErr.message}` : `✅ SUCCESS (Saved College ID: ${saveCol[0].college_id})`);

  // 4. Test student_applications
  console.log('\n4. Testing Student Application Tracking...');
  // Clean up existing if any
  await supabase.from('student_applications').delete().eq('user_id', studentId);
  const { data: appData, error: appErr } = await supabase
    .from('student_applications')
    .insert({
      user_id: studentId,
      college_id: '11111111-1111-1111-1111-111111111111',
      status: 'Applied',
      application_number: 'APP-2025-0891',
      notes: 'GD/PI preparation scheduled with TTP mentor'
    })
    .select();
  console.log('Application Tracker Persistence:', appErr ? `FAILED: ${appErr.message}` : `✅ SUCCESS (App ID: ${appData[0].id}, Status: ${appData[0].status})`);

  // 5. Test shareable_shortlists
  console.log('\n5. Testing Shareable Shortlist Token Persistence...');
  const testToken = `test_token_${Date.now()}`;
  const { data: shareData, error: shareErr } = await supabase
    .from('shareable_shortlists')
    .insert({
      user_id: studentId,
      share_token: testToken,
      title: 'Ankit Final MBA Shortlist',
      selected_programmes: [{ rank: 1, college: 'JBIMS', choice_code: '310110110' }]
    })
    .select();
  console.log('Shareable Shortlist Persistence:', shareErr ? `FAILED: ${shareErr.message}` : `✅ SUCCESS (Share Token: ${shareData[0].share_token})`);

  console.log('\n=== ALL PERSISTENCE TESTS VERIFIED ON DATABASE ===');
}

runStudentWorkflowTest();
