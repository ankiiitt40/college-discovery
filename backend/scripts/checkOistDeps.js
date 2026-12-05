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

const OIST_IDS = [
  '9b744bf9-7409-4237-97d4-567f17810b5b',
  '75620132-54d7-4e0f-9168-57f22e60dd56',
  '4af50535-af73-4bc0-a064-2cb8bec7e269'
];

async function checkOistDependencies() {
  console.log('=== CHECKING DEPENDENCIES FOR THE 3 OIST DUPLICATES ===\n');
  for (const id of OIST_IDS) {
    const { data: progs } = await supabase.from('programmes').select('id, name').eq('college_id', id);
    const { data: leads } = await supabase.from('leads').select('id').eq('college_id', id);
    const { data: saved } = await supabase.from('saved_colleges').select('id').eq('college_id', id);
    console.log(`College ID: ${id}`);
    console.log(`  - Associated Programmes: ${progs ? progs.length : 0}`);
    console.log(`  - Associated Leads: ${leads ? leads.length : 0}`);
    console.log(`  - Associated Saved Colleges: ${saved ? saved.length : 0}`);
  }
}

checkOistDependencies();
