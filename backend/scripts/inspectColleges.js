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

async function inspectColleges() {
  console.log('--- ALL COLLEGES IN DB ---');
  const { data: colleges, error } = await supabase
    .from('colleges')
    .select('id, name, slug, short_code, created_at, status')
    .order('created_at', { ascending: true });

  if (error) {
    console.error('Error fetching colleges:', error);
    return;
  }

  console.log(`Total colleges: ${colleges.length}`);
  colleges.forEach(c => {
    console.log(`ID: ${c.id} | Slug: ${c.slug} | Name: ${c.name} | CreatedAt: ${c.created_at} | Status: ${c.status}`);
  });
}

inspectColleges();
