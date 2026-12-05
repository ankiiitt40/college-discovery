const fs = require('fs');
const path = require('path');
const envFile = fs.readFileSync(path.join(__dirname, '../../frontend/.env.local'), 'utf8');

const env = {};
envFile.split('\n').forEach(line => {
  const parts = line.split('=');
  if (parts.length >= 2) {
    const key = parts[0].trim();
    const val = parts.slice(1).join('=').trim().replace(/^["']|["']$/g, '');
    env[key] = val;
  }
});

const { createClient } = require(path.join(__dirname, '../../frontend/node_modules/@supabase/supabase-js'));

const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

async function check() {
  const { data, error } = await supabase.from('cms_pages').select('id').limit(1);
  console.log('cms_pages table status:', { hasData: Boolean(data), error: error ? error.message : null });
  
  const { data: profilesData, error: profilesError } = await supabase.from('user_profiles').select('id').limit(1);
  console.log('user_profiles table status:', { hasData: Boolean(profilesData), error: profilesError ? profilesError.message : null });
}

check();
