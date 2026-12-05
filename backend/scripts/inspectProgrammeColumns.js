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

async function inspectTables() {
  const { data: pData } = await supabase.from('programmes').select('*').limit(1);
  console.log('Programmes sample keys:', Object.keys(pData?.[0] || {}));
  console.log('Sample programme row:', pData?.[0]);

  const { data: colData } = await supabase.from('colleges').select('id, name, slug').limit(5);
  console.log('\nSample Colleges:', colData);
}

inspectTables();
