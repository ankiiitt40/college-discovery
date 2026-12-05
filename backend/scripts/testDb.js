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

async function testConnection() {
  console.log('Testing connection to:', url);
  const supabase = createClient(url, serviceRoleKey);
  
  const { data: colleges, error } = await supabase.from('colleges').select('id, name, slug, status');
  if (error) {
    console.error('Supabase query error:', error);
    process.exit(1);
  }
  
  console.log('SUCCESS! Retrieved colleges from live Supabase:', colleges.length, 'records found.');
  colleges.forEach(c => console.log(` - [${c.status}] ${c.name} (${c.slug})`));
  
  const { data: progs, error: progErr } = await supabase.from('programmes').select('id, name, degree_type');
  if (progErr) {
    console.error('Programmes query error:', progErr);
  } else {
    console.log(`SUCCESS! Retrieved ${progs.length} programmes.`);
  }

  const { data: cutoffs, error: cutoffErr } = await supabase.from('cutoffs').select('id, category, percentile_cutoff');
  if (cutoffErr) {
    console.error('Cutoffs query error:', cutoffErr);
  } else {
    console.log(`SUCCESS! Retrieved ${cutoffs.length} cutoffs.`);
  }
}

testConnection();
