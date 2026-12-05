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

const FULL_CMS_SECTIONS = [
  {
    page_slug: 'home',
    section_key: 'hero',
    section_title: 'Hero Banner & Core Value Prop',
    content: {
      headline: 'Find your college. Shape your future.',
      subheadline: 'Explore Maharashtra’s top MBA colleges, compare placements and fees, discover verified 7-decimal cutoffs, and never miss an application deadline.',
      cta_text: 'Explore Colleges',
      cta_link: '/colleges',
      accent_badge: 'For Maharashtra MBA & MMS Aspirants'
    },
    display_order: 1,
    is_visible: true
  },
  {
    page_slug: 'home',
    section_key: 'ticker',
    section_title: 'Rolling Admissions Wire Ticker',
    content: {
      items: [
        'CAP 2024-25: DTE Maharashtra CAP admissions Round 1 cutoff analysis is now live',
        'PGDM DEADLINE: WeSchool Welingkar Phase 2 applications close on 31 January',
        'AUDITED CTC: JBIMS Mumbai 2024 placement verified at ₹28.02 LPA average'
      ]
    },
    display_order: 2,
    is_visible: true
  },
  {
    page_slug: 'home',
    section_key: 'discovery_cards',
    section_title: 'Interactive 3D Discovery Cards',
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
    page_slug: 'home',
    section_key: 'featured_colleges',
    section_title: 'Featured Benchmark Institutions',
    content: {
      college_slugs: ['jbims-mumbai', 'simsree-mumbai', 'welingkar-mumbai', 'pumba-pune', 'sies-navi-mumbai']
    },
    display_order: 4,
    is_visible: true
  },
  {
    page_slug: 'home',
    section_key: 'mentorship_teaser',
    section_title: '1-on-1 Alumni Mentorship Spotlight',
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
    page_slug: 'home',
    section_key: 'faqs',
    section_title: 'Frequently Asked Questions (CAP & CET)',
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
    page_slug: 'home',
    section_key: 'footer',
    section_title: 'Global Footer & Disclaimer',
    content: {
      copyright: '© 2026 The Top Percentile. All rights reserved.',
      disclaimer: 'Real data, zero commercial fabrication. Not affiliated with DTE Maharashtra.'
    },
    display_order: 7,
    is_visible: true
  }
];

async function seedCompleteCMS() {
  console.log('--- Seeding Full Spectrum CMS Sections into Supabase ---');
  
  // Ensure home page exists in cms_pages
  await supabase.from('cms_pages').upsert({
    page_slug: 'home',
    title: 'Homepage',
    status: 'published',
    updated_at: new Date().toISOString()
  }, { onConflict: 'page_slug' });

  let inserted = 0;
  for (const sec of FULL_CMS_SECTIONS) {
    const { error } = await supabase.from('cms_sections').upsert({
      page_slug: sec.page_slug,
      section_key: sec.section_key,
      section_title: sec.section_title,
      content: sec.content,
      display_order: sec.display_order,
      is_visible: sec.is_visible,
      updated_at: new Date().toISOString()
    }, { onConflict: 'page_slug,section_key' });

    if (error) console.error(`Error on section ${sec.section_key}:`, error.message);
    else inserted++;
  }

  console.log(`✅ Total CMS Sections Live in Database: ${inserted}`);
  const { count } = await supabase.from('cms_sections').select('*', { count: 'exact', head: true });
  console.log(`📊 LIVE CMS SECTIONS IN DATABASE NOW: ${count}`);
}

seedCompleteCMS();
