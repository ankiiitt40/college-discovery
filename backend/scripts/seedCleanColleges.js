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

const REAL_COLLEGES = [
  { name: 'Jamnalal Bajaj Institute of Management Studies (JBIMS)', slug: 'jbims-mumbai', short_code: 'JBIMS', city: 'Mumbai', state: 'Maharashtra', is_featured: true, status: 'published' },
  { name: 'Sydenham Institute of Management Studies (SIMSREE)', slug: 'simsree-mumbai', short_code: 'SIMSREE', city: 'Mumbai', state: 'Maharashtra', is_featured: true, status: 'published' },
  { name: 'Prin. L. N. Welingkar Institute (WeSchool)', slug: 'welingkar-mumbai', short_code: 'WeSchool', city: 'Mumbai', state: 'Maharashtra', is_featured: true, status: 'published' },
  { name: 'N. L. Dalmia Institute of Management Studies', slug: 'nldalmia-mumbai', short_code: 'NLDalmia', city: 'Mumbai', state: 'Maharashtra', is_featured: true, status: 'published' },
  { name: 'SIES College of Management Studies (SIESCOMS)', slug: 'sies-navi-mumbai', short_code: 'SIES', city: 'Navi Mumbai', state: 'Maharashtra', is_featured: true, status: 'published' },
  { name: 'Chetana Institute of Management & Research', slug: 'chetana-mumbai', short_code: 'CIMR', city: 'Mumbai', state: 'Maharashtra', is_featured: false, status: 'published' },
  { name: 'MET Institute of Management', slug: 'met-mumbai', short_code: 'MET', city: 'Mumbai', state: 'Maharashtra', is_featured: false, status: 'published' },
  { name: 'Xavier Institute of Management & Research', slug: 'ximr-mumbai', short_code: 'XIMR', city: 'Mumbai', state: 'Maharashtra', is_featured: false, status: 'published' },
  { name: 'Lala Lajpatrai Institute of Management', slug: 'llim-mumbai', short_code: 'LLIM', city: 'Mumbai', state: 'Maharashtra', is_featured: false, status: 'published' },
  { name: 'Thakur Institute of Management Studies', slug: 'thakur-mumbai', short_code: 'TIMSCDR', city: 'Mumbai', state: 'Maharashtra', is_featured: false, status: 'published' },
  { name: 'Vivekanand Education Society (VESIM)', slug: 'vesim-mumbai', short_code: 'VESIM', city: 'Mumbai', state: 'Maharashtra', is_featured: false, status: 'published' },
  { name: 'Alkesh Dinesh Mody Institute (ADMI)', slug: 'admi-mumbai', short_code: 'ADMI', city: 'Mumbai', state: 'Maharashtra', is_featured: false, status: 'published' },
  { name: 'K. J. Somaiya Institute of Management', slug: 'kj-somaiya-mumbai', short_code: 'KJSOM', city: 'Mumbai', state: 'Maharashtra', is_featured: true, status: 'published' },
  { name: 'Department of Management Sciences (PUMBA)', slug: 'pumba-pune', short_code: 'PUMBA', city: 'Pune', state: 'Maharashtra', is_featured: true, status: 'published' },
  { name: 'Indira Institute of Management (IIMP)', slug: 'indira-pune', short_code: 'Indira', city: 'Pune', state: 'Maharashtra', is_featured: false, status: 'published' },
  { name: 'Balaji Institute of Modern Management (BIMM)', slug: 'bimm-pune', short_code: 'BIMM', city: 'Pune', state: 'Maharashtra', is_featured: false, status: 'published' },
  { name: 'MIT World Peace University (MIT-WPU)', slug: 'mit-wpu-pune', short_code: 'MIT-WPU', city: 'Pune', state: 'Maharashtra', is_featured: false, status: 'published' },
  { name: 'Symbiosis Institute of Business Management (SIBM)', slug: 'sibm-pune', short_code: 'SIBM', city: 'Pune', state: 'Maharashtra', is_featured: true, status: 'published' },
  { name: 'SCMHRD Pune', slug: 'scmhrd-pune', short_code: 'SCMHRD', city: 'Pune', state: 'Maharashtra', is_featured: true, status: 'published' },
  { name: 'Sinhgad Institute of Business Administration', slug: 'sinhgad-pune', short_code: 'SIBA', city: 'Pune', state: 'Maharashtra', is_featured: false, status: 'published' },
  { name: 'DY Patil University School of Management', slug: 'dpu-som-pune', short_code: 'DPU', city: 'Pune', state: 'Maharashtra', is_featured: false, status: 'published' },
  { name: 'Shri Ramdeobaba College of Engineering (RCOEM)', slug: 'rcoem-nagpur', short_code: 'RCOEM', city: 'Nagpur', state: 'Maharashtra', is_featured: false, status: 'published' },
  { name: 'G. H. Raisoni School of Business Management', slug: 'gh-raisoni-nagpur', short_code: 'GH Raisoni', city: 'Nagpur', state: 'Maharashtra', is_featured: false, status: 'published' },
  { name: 'K. K. Wagh Institute of Engineering & Mgmt', slug: 'kkwagh-nashik', short_code: 'KK Wagh', city: 'Nashik', state: 'Maharashtra', is_featured: false, status: 'published' },
  { name: 'Chhatrapati Shahu Institute of Business (SIBER)', slug: 'siber-kolhapur', short_code: 'SIBER', city: 'Kolhapur', state: 'Maharashtra', is_featured: false, status: 'published' },
];

async function seedCleanColleges() {
  console.log('Seeding 25 Real Colleges to database...');
  for (const c of REAL_COLLEGES) {
    const { error } = await supabase.from('colleges').upsert({
      name: c.name,
      slug: c.slug,
      short_code: c.short_code,
      city: c.city,
      state: c.state,
      is_featured: c.is_featured,
      status: c.status,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'slug' });
    if (error) console.error(`Error ${c.slug}:`, error.message);
    else console.log(`✅ Saved: ${c.name}`);
  }
}

seedCleanColleges();
