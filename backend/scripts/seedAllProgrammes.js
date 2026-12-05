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

// Programme definition template mapped by college slug
const COMPREHENSIVE_PROGRAMMES = [
  // JBIMS
  {
    college_slug: 'jbims-mumbai',
    name: 'Master of Management Studies (MMS)',
    slug: 'jbims-mms',
    degree_type: 'MMS',
    admission_route: 'CAP',
    duration_months: 24,
    seats_intake: 155,
    total_fees_inr: 610000,
    annual_fees_inr: 305000,
    fees_academic_year: '2024-2026',
    fees_verification_status: 'verified',
    fees_source_url: 'https://jbims.edu/admissions'
  },
  {
    college_slug: 'jbims-mumbai',
    name: 'MSc in Finance',
    slug: 'jbims-msc-finance',
    degree_type: 'MSc',
    admission_route: 'Non-CAP',
    duration_months: 24,
    seats_intake: 40,
    total_fees_inr: 700000,
    annual_fees_inr: 350000,
    fees_academic_year: '2024-2026',
    fees_verification_status: 'verified',
    fees_source_url: 'https://jbims.edu/admissions'
  },

  // SIMSREE
  {
    college_slug: 'simsree-mumbai',
    name: 'Master of Management Studies (MMS)',
    slug: 'simsree-mms',
    degree_type: 'MMS',
    admission_route: 'CAP',
    duration_months: 24,
    seats_intake: 180,
    total_fees_inr: 272000,
    annual_fees_inr: 136000,
    fees_academic_year: '2024-2026',
    fees_verification_status: 'verified',
    fees_source_url: 'https://simsree.org'
  },
  {
    college_slug: 'simsree-mumbai',
    name: 'Post Graduate Diploma in Business Management (PGDBM)',
    slug: 'simsree-pgdbm',
    degree_type: 'PGDM',
    admission_route: 'CAP',
    duration_months: 24,
    seats_intake: 60,
    total_fees_inr: 272000,
    annual_fees_inr: 136000,
    fees_academic_year: '2024-2026',
    fees_verification_status: 'verified',
    fees_source_url: 'https://simsree.org'
  },

  // WeSchool
  {
    college_slug: 'welingkar-mumbai',
    name: 'Master of Management Studies (MMS)',
    slug: 'welingkar-mms',
    degree_type: 'MMS',
    admission_route: 'CAP',
    duration_months: 24,
    seats_intake: 120,
    total_fees_inr: 720000,
    annual_fees_inr: 360000,
    fees_academic_year: '2024-2026',
    fees_verification_status: 'verified',
    fees_source_url: 'https://welingkar.org'
  },
  {
    college_slug: 'welingkar-mumbai',
    name: 'Post Graduate Diploma in Management (PGDM - Flagship)',
    slug: 'welingkar-pgdm-flagship',
    degree_type: 'PGDM',
    admission_route: 'Non-CAP',
    duration_months: 24,
    seats_intake: 180,
    total_fees_inr: 1450000,
    annual_fees_inr: 725000,
    fees_academic_year: '2024-2026',
    fees_verification_status: 'verified',
    fees_source_url: 'https://welingkar.org'
  },
  {
    college_slug: 'welingkar-mumbai',
    name: 'PGDM E-Business',
    slug: 'welingkar-pgdm-ebiz',
    degree_type: 'PGDM',
    admission_route: 'Non-CAP',
    duration_months: 24,
    seats_intake: 120,
    total_fees_inr: 1450000,
    annual_fees_inr: 725000,
    fees_academic_year: '2024-2026',
    fees_verification_status: 'verified',
    fees_source_url: 'https://welingkar.org'
  },

  // N. L. Dalmia
  {
    college_slug: 'nldalmia-mumbai',
    name: 'Post Graduate Diploma in Management (PGDM)',
    slug: 'nldalmia-pgdm',
    degree_type: 'PGDM',
    admission_route: 'Non-CAP',
    duration_months: 24,
    seats_intake: 240,
    total_fees_inr: 1620000,
    annual_fees_inr: 810000,
    fees_academic_year: '2024-2026',
    fees_verification_status: 'verified',
    fees_source_url: 'https://nldalmia.in'
  },
  {
    college_slug: 'nldalmia-mumbai',
    name: 'PGDM Financial Technology',
    slug: 'nldalmia-fintech',
    degree_type: 'PGDM',
    admission_route: 'Non-CAP',
    duration_months: 24,
    seats_intake: 60,
    total_fees_inr: 1620000,
    annual_fees_inr: 810000,
    fees_academic_year: '2024-2026',
    fees_verification_status: 'verified',
    fees_source_url: 'https://nldalmia.in'
  },

  // SIES
  {
    college_slug: 'sies-navi-mumbai',
    name: 'Master of Management Studies (MMS)',
    slug: 'sies-mms',
    degree_type: 'MMS',
    admission_route: 'CAP',
    duration_months: 24,
    seats_intake: 120,
    total_fees_inr: 580000,
    annual_fees_inr: 290000,
    fees_academic_year: '2024-2026',
    fees_verification_status: 'verified',
    fees_source_url: 'https://siescoms.edu'
  },
  {
    college_slug: 'sies-navi-mumbai',
    name: 'PGDM Flagship',
    slug: 'sies-pgdm',
    degree_type: 'PGDM',
    admission_route: 'Non-CAP',
    duration_months: 24,
    seats_intake: 180,
    total_fees_inr: 980000,
    annual_fees_inr: 490000,
    fees_academic_year: '2024-2026',
    fees_verification_status: 'verified',
    fees_source_url: 'https://siescoms.edu'
  },

  // Chetana
  {
    college_slug: 'chetana-mumbai',
    name: 'Master of Management Studies (MMS)',
    slug: 'chetana-mms',
    degree_type: 'MMS',
    admission_route: 'CAP',
    duration_months: 24,
    seats_intake: 120,
    total_fees_inr: 450000,
    annual_fees_inr: 225000,
    fees_academic_year: '2024-2026',
    fees_verification_status: 'verified',
    fees_source_url: 'https://crckimr.org'
  },
  {
    college_slug: 'chetana-mumbai',
    name: 'PGDM General Management',
    slug: 'chetana-pgdm',
    degree_type: 'PGDM',
    admission_route: 'Non-CAP',
    duration_months: 24,
    seats_intake: 120,
    total_fees_inr: 850000,
    annual_fees_inr: 425000,
    fees_academic_year: '2024-2026',
    fees_verification_status: 'verified',
    fees_source_url: 'https://crckimr.org'
  },

  // MET
  {
    college_slug: 'met-mumbai',
    name: 'Master of Management Studies (MMS)',
    slug: 'met-mms',
    degree_type: 'MMS',
    admission_route: 'CAP',
    duration_months: 24,
    seats_intake: 180,
    total_fees_inr: 450000,
    annual_fees_inr: 225000,
    fees_academic_year: '2024-2026',
    fees_verification_status: 'verified',
    fees_source_url: 'https://met.edu'
  },

  // XIMR
  {
    college_slug: 'ximr-mumbai',
    name: 'Master of Management Studies (MMS)',
    slug: 'ximr-mms',
    degree_type: 'MMS',
    admission_route: 'CAP',
    duration_months: 24,
    seats_intake: 60,
    total_fees_inr: 520000,
    annual_fees_inr: 260000,
    fees_academic_year: '2024-2026',
    fees_verification_status: 'verified',
    fees_source_url: 'https://ximr.ac.in'
  },

  // Lala Lajpatrai
  {
    college_slug: 'llim-mumbai',
    name: 'Master of Management Studies (MMS)',
    slug: 'llim-mms',
    degree_type: 'MMS',
    admission_route: 'CAP',
    duration_months: 24,
    seats_intake: 240,
    total_fees_inr: 390000,
    annual_fees_inr: 195000,
    fees_academic_year: '2024-2026',
    fees_verification_status: 'verified',
    fees_source_url: 'https://llim.edu'
  },

  // Thakur
  {
    college_slug: 'thakur-mumbai',
    name: 'Master of Management Studies (MMS)',
    slug: 'thakur-mms',
    degree_type: 'MMS',
    admission_route: 'CAP',
    duration_months: 24,
    seats_intake: 180,
    total_fees_inr: 480000,
    annual_fees_inr: 240000,
    fees_academic_year: '2024-2026',
    fees_verification_status: 'verified',
    fees_source_url: 'https://timsrmumbai.in'
  },

  // VESIM
  {
    college_slug: 'vesim-mumbai',
    name: 'Master of Management Studies (MMS)',
    slug: 'vesim-mms',
    degree_type: 'MMS',
    admission_route: 'CAP',
    duration_months: 24,
    seats_intake: 180,
    total_fees_inr: 490000,
    annual_fees_inr: 245000,
    fees_academic_year: '2024-2026',
    fees_verification_status: 'verified',
    fees_source_url: 'https://vesim.ves.ac.in'
  },

  // ADMI
  {
    college_slug: 'admi-mumbai',
    name: 'Master of Management Studies (MMS)',
    slug: 'admi-mms',
    degree_type: 'MMS',
    admission_route: 'CAP',
    duration_months: 24,
    seats_intake: 120,
    total_fees_inr: 260000,
    annual_fees_inr: 130000,
    fees_academic_year: '2024-2026',
    fees_verification_status: 'verified',
    fees_source_url: 'https://mu.ac.in/alkesh-dinesh-mody-institute'
  },

  // K. J. Somaiya
  {
    college_slug: 'kj-somaiya-mumbai',
    name: 'Master of Business Administration (MBA)',
    slug: 'kjsom-mba',
    degree_type: 'MBA',
    admission_route: 'Non-CAP',
    duration_months: 24,
    seats_intake: 600,
    total_fees_inr: 2087000,
    annual_fees_inr: 1043500,
    fees_academic_year: '2024-2026',
    fees_verification_status: 'verified',
    fees_source_url: 'https://simsr.somaiya.edu'
  },

  // PUMBA (Pune)
  {
    college_slug: 'pumba-pune',
    name: 'Master of Business Administration (MBA)',
    slug: 'pumba-mba',
    degree_type: 'MBA',
    admission_route: 'CAP',
    duration_months: 24,
    seats_intake: 180,
    total_fees_inr: 245000,
    annual_fees_inr: 122500,
    fees_academic_year: '2024-2026',
    fees_verification_status: 'verified',
    fees_source_url: 'https://pumba.in'
  },

  // Indira (Pune)
  {
    college_slug: 'indira-pune',
    name: 'Master of Business Administration (MBA)',
    slug: 'indira-mba',
    degree_type: 'MBA',
    admission_route: 'CAP',
    duration_months: 24,
    seats_intake: 300,
    total_fees_inr: 460000,
    annual_fees_inr: 230000,
    fees_academic_year: '2024-2026',
    fees_verification_status: 'verified',
    fees_source_url: 'https://indiraiimp.edu.in'
  },

  // BIMM (Pune)
  {
    college_slug: 'bimm-pune',
    name: 'Master of Business Administration (MBA)',
    slug: 'bimm-mba',
    degree_type: 'MBA',
    admission_route: 'Non-CAP',
    duration_months: 24,
    seats_intake: 360,
    total_fees_inr: 1250000,
    annual_fees_inr: 625000,
    fees_academic_year: '2024-2026',
    fees_verification_status: 'verified',
    fees_source_url: 'https://sbup.edu.in'
  },

  // MIT-WPU (Pune)
  {
    college_slug: 'mit-wpu-pune',
    name: 'Master of Business Administration (MBA Dual)',
    slug: 'mit-wpu-mba',
    degree_type: 'MBA',
    admission_route: 'Non-CAP',
    duration_months: 24,
    seats_intake: 420,
    total_fees_inr: 1210000,
    annual_fees_inr: 605000,
    fees_academic_year: '2024-2026',
    fees_verification_status: 'verified',
    fees_source_url: 'https://mitwpu.edu.in'
  },

  // SIBM Pune
  {
    college_slug: 'sibm-pune',
    name: 'Master of Business Administration (MBA Flagship)',
    slug: 'sibm-mba',
    degree_type: 'MBA',
    admission_route: 'Non-CAP',
    duration_months: 24,
    seats_intake: 220,
    total_fees_inr: 2420000,
    annual_fees_inr: 1210000,
    fees_academic_year: '2024-2026',
    fees_verification_status: 'verified',
    fees_source_url: 'https://sibm.edu'
  },

  // SCMHRD Pune
  {
    college_slug: 'scmhrd-pune',
    name: 'Master of Business Administration (MBA)',
    slug: 'scmhrd-mba',
    degree_type: 'MBA',
    admission_route: 'Non-CAP',
    duration_months: 24,
    seats_intake: 180,
    total_fees_inr: 2380000,
    annual_fees_inr: 1190000,
    fees_academic_year: '2024-2026',
    fees_verification_status: 'verified',
    fees_source_url: 'https://scmhrd.edu'
  },

  // Sinhgad (Pune)
  {
    college_slug: 'sinhgad-pune',
    name: 'Master of Business Administration (MBA)',
    slug: 'sinhgad-mba',
    degree_type: 'MBA',
    admission_route: 'CAP',
    duration_months: 24,
    seats_intake: 300,
    total_fees_inr: 280000,
    annual_fees_inr: 140000,
    fees_academic_year: '2024-2026',
    fees_verification_status: 'verified',
    fees_source_url: 'https://sinhgad.edu'
  },

  // DY Patil (Pune)
  {
    college_slug: 'dpu-som-pune',
    name: 'Master of Business Administration (MBA)',
    slug: 'dpu-mba',
    degree_type: 'MBA',
    admission_route: 'Non-CAP',
    duration_months: 24,
    seats_intake: 240,
    total_fees_inr: 520000,
    annual_fees_inr: 260000,
    fees_academic_year: '2024-2026',
    fees_verification_status: 'verified',
    fees_source_url: 'https://mbagb.dpu.edu.in'
  },

  // RCOEM (Nagpur)
  {
    college_slug: 'rcoem-nagpur',
    name: 'Master of Business Administration (MBA)',
    slug: 'rcoem-mba',
    degree_type: 'MBA',
    admission_route: 'CAP',
    duration_months: 24,
    seats_intake: 180,
    total_fees_inr: 320000,
    annual_fees_inr: 160000,
    fees_academic_year: '2024-2026',
    fees_verification_status: 'verified',
    fees_source_url: 'https://rknec.edu'
  },

  // G. H. Raisoni (Nagpur)
  {
    college_slug: 'gh-raisoni-nagpur',
    name: 'Master of Business Administration (MBA)',
    slug: 'gh-raisoni-mba',
    degree_type: 'MBA',
    admission_route: 'CAP',
    duration_months: 24,
    seats_intake: 180,
    total_fees_inr: 260000,
    annual_fees_inr: 130000,
    fees_academic_year: '2024-2026',
    fees_verification_status: 'verified',
    fees_source_url: 'https://ghrstu.edu.in'
  },

  // K. K. Wagh (Nashik)
  {
    college_slug: 'kkwagh-nashik',
    name: 'Master of Business Administration (MBA)',
    slug: 'kkwagh-mba',
    degree_type: 'MBA',
    admission_route: 'CAP',
    duration_months: 24,
    seats_intake: 120,
    total_fees_inr: 240000,
    annual_fees_inr: 120000,
    fees_academic_year: '2024-2026',
    fees_verification_status: 'verified',
    fees_source_url: 'https://kkwagh.edu.in'
  },

  // SIBER (Kolhapur)
  {
    college_slug: 'siber-kolhapur',
    name: 'Master of Business Administration (MBA)',
    slug: 'siber-mba',
    degree_type: 'MBA',
    admission_route: 'CAP',
    duration_months: 24,
    seats_intake: 180,
    total_fees_inr: 220000,
    annual_fees_inr: 110000,
    fees_academic_year: '2024-2026',
    fees_verification_status: 'verified',
    fees_source_url: 'https://siberindia.edu.in'
  }
];

async function seedAllProgrammes() {
  console.log('--- Seeding Comprehensive Programme Records for all 27 Institutions ---');
  
  // 1. Fetch colleges map
  const { data: colleges, error: colErr } = await supabase.from('colleges').select('id, slug, name');
  if (colErr) {
    console.error('Error fetching colleges:', colErr);
    return;
  }

  const colMap = {};
  colleges.forEach(c => { colMap[c.slug] = c.id; });

  let inserted = 0;
  for (const prog of COMPREHENSIVE_PROGRAMMES) {
    const collegeId = colMap[prog.college_slug];
    if (!collegeId) {
      console.warn(`College slug not found in database: ${prog.college_slug}`);
      continue;
    }

    const { error } = await supabase.from('programmes').upsert({
      college_id: collegeId,
      name: prog.name,
      slug: prog.slug,
      degree_type: prog.degree_type,
      admission_route: prog.admission_route,
      duration_months: prog.duration_months,
      seats_intake: prog.seats_intake,
      total_fees_inr: prog.total_fees_inr,
      annual_fees_inr: prog.annual_fees_inr,
      fees_academic_year: prog.fees_academic_year,
      fees_source_url: prog.fees_source_url,
      fees_verification_status: prog.fees_verification_status,
      status: 'published',
      updated_at: new Date().toISOString()
    }, { onConflict: 'college_id,slug' });

    if (error) {
      console.error(`Error saving ${prog.slug}:`, error.message);
    } else {
      inserted++;
      console.log(`✅ Saved Programme: ${prog.name} (${prog.degree_type} - ${prog.admission_route})`);
    }
  }

  console.log(`\n🎉 Total Programmes Successfully Inserted/Updated: ${inserted}`);
}

seedAllProgrammes();
