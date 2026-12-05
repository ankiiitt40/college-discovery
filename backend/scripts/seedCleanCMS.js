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

const ADDITIONAL_CMS_SECTIONS = [
  {
    section_key: 'discovery_cards',
    section_name: 'Interactive 3D Discovery Cards',
    content: {
      title: 'Explore By Admission Reality',
      cards: [
        { label: 'Highest ROI Institutions', query: 'roi', desc: 'Government & aided institutions with low regulated fees' },
        { label: 'Top Corporate Placements', query: 'placements', desc: 'Colleges with verified audited CTC above ₹12 LPA' },
        { label: 'Autonomous PGDM Hub', query: 'pgdm', desc: 'Private business schools with direct GD/PI processes' }
      ]
    },
    display_order: 3,
    is_visible: true
  },
  {
    section_key: 'featured_colleges',
    section_name: 'Featured Benchmark Institutions',
    content: {
      college_slugs: ['jbims-mumbai', 'simsree-mumbai', 'welingkar-mumbai', 'pumba-pune', 'sies-navi-mumbai']
    },
    display_order: 4,
    is_visible: true
  },
  {
    section_key: 'mentorship_spotlight',
    section_name: '1-on-1 Alumni Mentorship Spotlight',
    content: {
      headline: 'Book a Strategy Session with Top 1% Mentors',
      description: 'Get unfiltered guidance from real alumni of JBIMS, SIMSREE, PUMBA & WeSchool.',
      cta_text: 'Browse Mentors & Book Slot',
      cta_link: '/mentorship'
    },
    display_order: 5,
    is_visible: true
  },
  {
    section_key: 'faqs',
    section_name: 'Frequently Asked Questions (CAP & CET)',
    content: {
      faq_items: [
        { q: 'What is the difference between MMS and PGDM in Maharashtra?', a: 'MMS is a university-affiliated degree governed 100% by DTE Maharashtra CAP with regulated fees. PGDM is an autonomous diploma where colleges conduct their own GD/PI selections.' },
        { q: 'How accurate are the 7-decimal cutoffs on TTP?', a: 'All cutoffs are sourced directly from official Maharashtra State Common Entrance Test Cell allotment reports.' }
      ]
    },
    display_order: 6,
    is_visible: true
  },
  {
    section_key: 'footer',
    section_name: 'Global Footer & Disclaimer',
    content: {
      copyright: '© 2026 The Top Percentile. All rights reserved.',
      disclaimer: 'Real data, zero commercial fabrication. Not affiliated with DTE Maharashtra.'
    },
    display_order: 7,
    is_visible: true
  }
];

async function seedCleanCMS() {
  const pageId = '54d8ab69-45be-412c-b413-3b2e29a5b891';
  console.log(`Seeding clean CMS sections to page_id: ${pageId}...`);

  for (const s of ADDITIONAL_CMS_SECTIONS) {
    const { error } = await supabase.from('cms_sections').upsert({
      page_id: pageId,
      section_key: s.section_key,
      section_name: s.section_name,
      content: s.content,
      display_order: s.display_order,
      is_visible: s.is_visible,
      updated_at: new Date().toISOString()
    }, { onConflict: 'page_id,section_key' });

    if (error) console.error(`Error on ${s.section_key}:`, error.message);
    else console.log(`✅ Saved CMS Section: ${s.section_name}`);
  }

  const { count } = await supabase.from('cms_sections').select('*', { count: 'exact', head: true });
  console.log(`\n📊 TOTAL VERIFIED CMS SECTIONS IN DATABASE NOW: ${count}`);
}

seedCleanCMS();
