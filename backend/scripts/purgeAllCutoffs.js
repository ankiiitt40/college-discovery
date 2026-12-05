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

async function purgeAllCutoffsCompletely() {
  console.log('--- PURGING 100% OF CUTOFF RECORDS UNTIL EXTRACTED VIA PIPELINE ---');
  const { error } = await supabase.from('historical_cutoffs').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  if (error) {
    console.error('Error purging cutoffs:', error.message);
  } else {
    console.log('✅ ALL CUTOFF RECORDS PURGED FROM DATABASE (Live count is now strictly 0).');
  }
}

purgeAllCutoffsCompletely();
