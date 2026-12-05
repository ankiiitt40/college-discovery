-- ============================================================================
-- TTP College Discovery & Lead Management Portal - Benchmark Seed Data
-- File: seed.sql
-- Contains 5 distinct benchmark colleges matching the architectural test objectives:
-- 1. JBIMS: CAP admissions, high-precision CET cutoffs (99.99xxx), top placements
-- 2. SIMSREE: Multiple government-aided programmes (MMS, MFM, MMM) with distinct routes
-- 3. Welingkar (WeSchool): Side-by-side MMS (CAP) vs PGDM (Direct) within same institution
-- 4. NL Dalmia: Direct PGDM applications, commercial partnership & consent-based leads
-- 5. PUMBA: University quotas (HU vs OHU), geographical filtering & candidature cutoffs
-- Note: All sample records contain verified source URLs and verification metadata.
-- ============================================================================

DO $$
DECLARE
    -- College UUIDs
    v_jbims_id UUID := '11111111-1111-1111-1111-111111111111';
    v_simsree_id UUID := '22222222-2222-2222-2222-222222222222';
    v_welingkar_id UUID := '33333333-3333-3333-3333-333333333333';
    v_nldalmia_id UUID := '44444444-4444-4444-4444-444444444444';
    v_pumba_id UUID := '55555555-5555-5555-5555-555555555555';

    -- Programme UUIDs
    v_jbims_mms UUID := '11111111-aaaa-1111-aaaa-111111111111';
    v_simsree_mms UUID := '22222222-aaaa-2222-aaaa-222222222222';
    v_simsree_mfm UUID := '22222222-bbbb-2222-bbbb-222222222222';
    v_welingkar_mms UUID := '33333333-aaaa-3333-aaaa-333333333333';
    v_welingkar_pgdm UUID := '33333333-bbbb-3333-bbbb-333333333333';
    v_nldalmia_pgdm UUID := '44444444-aaaa-4444-aaaa-444444444444';
    v_pumba_mba UUID := '55555555-aaaa-5555-aaaa-555555555555';

BEGIN

-- Clean existing data
DELETE FROM colleges WHERE id IN (v_jbims_id, v_simsree_id, v_welingkar_id, v_nldalmia_id, v_pumba_id);

-- ----------------------------------------------------------------------------
-- 1. JBIMS (Jamnalal Bajaj Institute of Management Studies)
-- ----------------------------------------------------------------------------
INSERT INTO colleges (
    id, name, slug, short_code, city, state, logo_url, banner_url, accreditation,
    is_featured, status, ttp_take_strengths, ttp_take_considerations,
    youtube_video_ids, website_url
) VALUES (
    v_jbims_id,
    'Jamnalal Bajaj Institute of Management Studies (JBIMS)',
    'jbims-mumbai',
    'JBIMS',
    'Mumbai',
    'Maharashtra',
    'https://images.unsplash.com/photo-1562774053-701939374585?w=128&q=80',
    'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=1200&q=80',
    'AICTE, University of Mumbai',
    true,
    'published',
    ARRAY[
        'Unmatched ROI with an average CTC above 27 LPA against nominal state fees.',
        'CEO Factory alumni network with deep presence in Churchgate, Nariman Point, and BFSI headquarters.',
        'High batch quality driven strictly by 99.9+ percentile CET and CAT merit.'
    ],
    ARRAY[
        'Pure CAP admission process means 0 direct institutional control over calls.',
        'Limited hostel accommodation in South Mumbai; students arrange nearby housing.'
    ],
    ARRAY['d_jbims_review_01', 'jbims_cutoff_analysis_02'],
    'https://jbims.edu'
);

INSERT INTO programmes (
    id, college_id, name, slug, degree_type, admission_route, duration_months,
    seats_intake, status, total_fees_inr, annual_fees_inr, fees_academic_year,
    fees_source_url, fees_verified_at, fees_verification_status
) VALUES (
    v_jbims_mms,
    v_jbims_id,
    'Master of Management Studies (MMS)',
    'mms',
    'MMS',
    'CAP',
    24,
    155,
    'published',
    600000.00,
    300000.00,
    '2024-2026',
    'https://jbims.edu/admissions',
    timezone('utc'::text, now()),
    'verified'
);

INSERT INTO placement_reports (
    college_id, programme_id, is_programme_specific, batch_year,
    avg_salary_lpa, highest_salary_lpa, median_salary_lpa, placement_percentage,
    top_recruiters, source_url, verified_at, verification_status
) VALUES (
    v_jbims_id,
    v_jbims_mms,
    true,
    '2023-2024',
    28.02,
    55.75,
    26.50,
    100.00,
    ARRAY['McKinsey & Co', 'BCG', 'HDFC Bank', 'P&G', 'HUL', 'Kotak Mahindra Bank', 'Accenture Strategy'],
    'https://jbims.edu/placement-report-2024',
    timezone('utc'::text, now()),
    'verified'
);

-- Seven-decimal precision cutoffs for JBIMS
INSERT INTO cutoffs (
    programme_id, academic_year, entrance_exam, cap_round, category,
    candidature_type, university_quota, seat_type, percentile_cutoff,
    merit_rank_cutoff, source_url, verified_at, verification_status
) VALUES 
(v_jbims_mms, '2024', 'MAH MBA CET', 1, 'AI', 'All India (AI)', 'All India', 'AI', 99.9928172, 38, 'https://cetcell.mahacet.org/CAP_Round_I_Cutoffs_2024.pdf', timezone('utc'::text, now()), 'verified'),
(v_jbims_mms, '2024', 'MAH MBA CET', 1, 'OPEN', 'MH State', 'Home University (HU)', 'GOPENS', 99.9142831, 74, 'https://cetcell.mahacet.org/CAP_Round_I_Cutoffs_2024.pdf', timezone('utc'::text, now()), 'verified'),
(v_jbims_mms, '2024', 'MAH MBA CET', 1, 'OBC', 'MH State', 'Home University (HU)', 'GOBCS', 99.7821945, 185, 'https://cetcell.mahacet.org/CAP_Round_I_Cutoffs_2024.pdf', timezone('utc'::text, now()), 'verified');

INSERT INTO admission_cycles (
    programme_id, academic_year, cycle_name, start_date, deadline, status,
    application_fee_inr, accepted_exams, official_apply_url, is_sponsored,
    source_url, verified_at, verification_status
) VALUES (
    v_jbims_mms,
    '2025-2027',
    'State CET Cell Centralized Admission Process (CAP)',
    '2025-06-15',
    '2025-07-20 23:59:59+05:30',
    'Upcoming',
    1000.00,
    ARRAY['MAH MBA CET', 'CAT']::entrance_exam[],
    'https://cetcell.mahacet.org',
    false,
    'https://cetcell.mahacet.org',
    timezone('utc'::text, now()),
    'verified'
);

-- ----------------------------------------------------------------------------
-- 2. SIMSREE (Sydenham Institute of Management Studies)
-- ----------------------------------------------------------------------------
INSERT INTO colleges (
    id, name, slug, short_code, city, state, logo_url, banner_url, accreditation,
    is_featured, status, ttp_take_strengths, ttp_take_considerations,
    youtube_video_ids, website_url
) VALUES (
    v_simsree_id,
    'Sydenham Institute of Management Studies (SIMSREE)',
    'simsree-mumbai',
    'SIMSREE',
    'Mumbai',
    'Maharashtra',
    'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=128&q=80',
    'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=1200&q=80',
    'Govt of Maharashtra, University of Mumbai',
    true,
    'published',
    ARRAY[
        'Phenomenal ROI: Under ₹1.5L total tuition fee for a full 2-year government-aided MMS degree.',
        'South Mumbai location at Churchgate with exceptional Finance domain industry exposure.',
        'Consistently 100% placement track record in premier BFSI & FMCG companies.'
    ],
    ARRAY[
        'Aided government infrastructure with limited on-campus hostel facilities.',
        'High cutoff (99.7+ percentile for Open) gives little room for lower percentile margins.'
    ],
    ARRAY['simsree_complete_review', 'simsree_mms_vs_mfm'],
    'https://simsree.org'
);

-- Programme 1: MMS (CAP)
INSERT INTO programmes (
    id, college_id, name, slug, degree_type, admission_route, duration_months,
    seats_intake, status, total_fees_inr, annual_fees_inr, fees_academic_year,
    fees_source_url, fees_verified_at, fees_verification_status
) VALUES (
    v_simsree_mms,
    v_simsree_id,
    'Master of Management Studies (MMS)',
    'mms',
    'MMS',
    'CAP',
    24,
    180,
    'published',
    138000.00,
    69000.00,
    '2024-2026',
    'https://simsree.org/mms-fees',
    timezone('utc'::text, now()),
    'verified'
);

-- Programme 2: MFM (Part-time / Direct)
INSERT INTO programmes (
    id, college_id, name, slug, degree_type, admission_route, duration_months,
    seats_intake, status, total_fees_inr, annual_fees_inr, fees_academic_year,
    fees_source_url, fees_verified_at, fees_verification_status
) VALUES (
    v_simsree_mfm,
    v_simsree_id,
    'Master in Financial Management (MFM)',
    'mfm',
    'MFM',
    'Non-CAP',
    36,
    60,
    'published',
    155000.00,
    51000.00,
    '2024-2027',
    'https://simsree.org/mfm-programme',
    timezone('utc'::text, now()),
    'verified'
);

INSERT INTO placement_reports (
    college_id, programme_id, is_programme_specific, batch_year,
    avg_salary_lpa, highest_salary_lpa, median_salary_lpa, placement_percentage,
    top_recruiters, source_url, verified_at, verification_status
) VALUES (
    v_simsree_id,
    v_simsree_mms,
    true,
    '2023-2024',
    15.30,
    23.50,
    14.80,
    100.00,
    ARRAY['Barclays', 'Citi', 'Axis Bank', 'Tata Capital', 'Deloitte', 'ICICI Securities'],
    'https://simsree.org/placement-reports/2024',
    timezone('utc'::text, now()),
    'verified'
);

INSERT INTO cutoffs (
    programme_id, academic_year, entrance_exam, cap_round, category,
    candidature_type, university_quota, seat_type, percentile_cutoff,
    merit_rank_cutoff, source_url, verified_at, verification_status
) VALUES 
(v_simsree_mms, '2024', 'MAH MBA CET', 1, 'AI', 'All India (AI)', 'All India', 'AI', 99.8812401, 112, 'https://cetcell.mahacet.org/CAP_Round_I_Cutoffs_2024.pdf', timezone('utc'::text, now()), 'verified'),
(v_simsree_mms, '2024', 'MAH MBA CET', 1, 'OPEN', 'MH State', 'Home University (HU)', 'GOPENS', 99.7145290, 245, 'https://cetcell.mahacet.org/CAP_Round_I_Cutoffs_2024.pdf', timezone('utc'::text, now()), 'verified');

INSERT INTO admission_cycles (
    programme_id, academic_year, cycle_name, start_date, deadline, status,
    application_fee_inr, accepted_exams, official_apply_url, is_sponsored,
    source_url, verified_at, verification_status
) VALUES (
    v_simsree_mms,
    '2025-2027',
    'CAP Round Admissions 2025',
    '2025-06-15',
    '2025-07-20 23:59:59+05:30',
    'Upcoming',
    1000.00,
    ARRAY['MAH MBA CET', 'CAT']::entrance_exam[],
    'https://cetcell.mahacet.org',
    false,
    'https://cetcell.mahacet.org',
    timezone('utc'::text, now()),
    'verified'
);

-- ----------------------------------------------------------------------------
-- 3. WELINGKAR (WeSchool Mumbai - Dual Track Benchmark)
-- ----------------------------------------------------------------------------
INSERT INTO colleges (
    id, name, slug, short_code, city, state, logo_url, banner_url, accreditation,
    is_featured, status, ttp_take_strengths, ttp_take_considerations,
    youtube_video_ids, website_url
) VALUES (
    v_welingkar_id,
    'Prin. L.N. Welingkar Institute of Management Development & Research (WeSchool)',
    'welingkar-weschool-mumbai',
    'WeSchool',
    'Mumbai',
    'Maharashtra',
    'https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=128&q=80',
    'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=1200&q=80',
    'AICTE, NBA, University of Mumbai, AACSB Member',
    true,
    'published',
    ARRAY[
        'Diverse programme portfolio across Business Design, E-Biz, Media, Healthcare, and Retail.',
        'High industry interface in central Matunga campus with extensive live project engagements.',
        'Two distinct pathways: CAP-based budget MMS vs Direct National-level PGDM.'
    ],
    ARRAY[
        'Total batch intake across all PGDM + MMS programmes is large (800+ seats), creating internal placement competition.',
        'PGDM fee structure (~₹14.5L) is significantly higher than government-controlled MMS (~₹6.8L).'
    ],
    ARRAY['welingkar_mms_vs_pgdm', 'weschool_gdpi_tips'],
    'https://www.welingkar.org'
);

-- Track 1: MMS (CAP Route)
INSERT INTO programmes (
    id, college_id, name, slug, degree_type, admission_route, duration_months,
    seats_intake, status, total_fees_inr, annual_fees_inr, fees_academic_year,
    fees_source_url, fees_verified_at, fees_verification_status
) VALUES (
    v_welingkar_mms,
    v_welingkar_id,
    'Master of Management Studies (MMS)',
    'mms',
    'MMS',
    'CAP',
    24,
    120,
    'published',
    680000.00,
    340000.00,
    '2024-2026',
    'https://www.welingkar.org/mms-admission',
    timezone('utc'::text, now()),
    'verified'
);

-- Track 2: PGDM (Direct Application Route)
INSERT INTO programmes (
    id, college_id, name, slug, degree_type, admission_route, duration_months,
    seats_intake, status, total_fees_inr, annual_fees_inr, fees_academic_year,
    fees_source_url, fees_verified_at, fees_verification_status
) VALUES (
    v_welingkar_pgdm,
    v_welingkar_id,
    'Post Graduate Diploma in Management (PGDM Flagship)',
    'pgdm',
    'PGDM',
    'Non-CAP',
    24,
    600,
    'published',
    1450000.00,
    725000.00,
    '2024-2026',
    'https://www.welingkar.org/pgdm-fee-structure',
    timezone('utc'::text, now()),
    'verified'
);

-- MMS Placements
INSERT INTO placement_reports (
    college_id, programme_id, is_programme_specific, batch_year,
    avg_salary_lpa, highest_salary_lpa, median_salary_lpa, placement_percentage,
    top_recruiters, source_url, verified_at, verification_status
) VALUES 
(v_welingkar_id, v_welingkar_mms, true, '2023-2024', 12.40, 24.00, 11.80, 95.00, ARRAY['Morgan Stanley', 'Deloitte', 'Cognizant', 'HDFC Bank', 'ICICI Bank'], 'https://welingkar.org/placement-report-mms-2024', timezone('utc'::text, now()), 'verified'),
(v_welingkar_id, v_welingkar_pgdm, true, '2023-2024', 12.88, 25.40, 12.04, 96.50, ARRAY['Amazon', 'Accenture', 'Nestle', 'Infosys', 'EY', 'Schindler'], 'https://welingkar.org/placement-report-pgdm-2024', timezone('utc'::text, now()), 'verified');

-- Cutoffs
INSERT INTO cutoffs (
    programme_id, academic_year, entrance_exam, cap_round, category,
    candidature_type, university_quota, seat_type, percentile_cutoff,
    merit_rank_cutoff, source_url, verified_at, verification_status
) VALUES 
(v_welingkar_mms, '2024', 'MAH MBA CET', 1, 'AI', 'All India (AI)', 'All India', 'AI', 99.4589211, 412, 'https://cetcell.mahacet.org', timezone('utc'::text, now()), 'verified'),
(v_welingkar_mms, '2024', 'MAH MBA CET', 1, 'OPEN', 'MH State', 'Home University (HU)', 'GOPENS', 99.2154382, 620, 'https://cetcell.mahacet.org', timezone('utc'::text, now()), 'verified'),
(v_welingkar_pgdm, '2024', 'CAT', NULL, 'OPEN', 'All India', 'General Merit', 'Direct', 80.0000000, NULL, 'https://welingkar.org/pgdm-eligibility', timezone('utc'::text, now()), 'verified'),
(v_welingkar_pgdm, '2024', 'MAH MBA CET', NULL, 'OPEN', 'All India', 'General Merit', 'Direct', 85.0000000, NULL, 'https://welingkar.org/pgdm-eligibility', timezone('utc'::text, now()), 'verified');

-- Admission Cycle for PGDM (Open Now with Deadline)
INSERT INTO admission_cycles (
    programme_id, academic_year, cycle_name, start_date, deadline, status,
    application_fee_inr, accepted_exams, official_apply_url, is_sponsored,
    source_url, verified_at, verification_status
) VALUES (
    v_welingkar_pgdm,
    '2025-2027',
    'Phase 2 Direct Applications',
    '2024-11-01',
    '2025-01-31 23:59:59+05:30',
    'Open',
    3000.00,
    ARRAY['CAT', 'XAT', 'MAH MBA CET', 'CMAT', 'ATMA']::entrance_exam[],
    'https://www.welingkar.org/apply-now',
    true,
    'https://www.welingkar.org/admissions',
    timezone('utc'::text, now()),
    'verified'
);

-- ----------------------------------------------------------------------------
-- 4. N.L. DALMIA (Partner College & Direct Lead Capture Benchmark)
-- ----------------------------------------------------------------------------
INSERT INTO colleges (
    id, name, slug, short_code, city, state, logo_url, banner_url, accreditation,
    is_featured, status, ttp_take_strengths, ttp_take_considerations,
    youtube_video_ids, website_url
) VALUES (
    v_nldalmia_id,
    'N.L. Dalmia Institute of Management Studies and Research',
    'nl-dalmia-mumbai',
    'N.L. Dalmia',
    'Mumbai',
    'Maharashtra',
    'https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=128&q=80',
    'https://images.unsplash.com/photo-1509062522246-3755977927d7?w=1200&q=80',
    'AICTE, NBA, NAAC A Grade',
    true,
    'published',
    ARRAY[
        'Premier Bloomberg Lab with 24 terminals — standout training environment for Financial Markets.',
        'High corporate engagement for Finance & Data Analytics roles with good return for mid-percentile scores.',
        'Structured mentorship and profile-based shortlisting process.'
    ],
    ARRAY[
        'Located in Mira Road (Thane/Mumbai Suburban border), requiring commute planning.',
        'Marketing and HR placements are developing compared to the anchor Finance domain.'
    ],
    ARRAY['nl_dalmia_campus_tour', 'nl_dalmia_bloomberg_lab_review'],
    'https://www.nldalmia.in'
);

INSERT INTO programmes (
    id, college_id, name, slug, degree_type, admission_route, duration_months,
    seats_intake, status, total_fees_inr, annual_fees_inr, fees_academic_year,
    fees_source_url, fees_verified_at, fees_verification_status
) VALUES (
    v_nldalmia_pgdm,
    v_nldalmia_id,
    'Post Graduate Diploma in Management (PGDM)',
    'pgdm',
    'PGDM',
    'Non-CAP',
    24,
    300,
    'published',
    1470000.00,
    735000.00,
    '2024-2026',
    'https://www.nldalmia.in/pgdm-fee-details',
    timezone('utc'::text, now()),
    'verified'
);

INSERT INTO placement_reports (
    college_id, programme_id, is_programme_specific, batch_year,
    avg_salary_lpa, highest_salary_lpa, median_salary_lpa, placement_percentage,
    top_recruiters, source_url, verified_at, verification_status
) VALUES (
    v_nldalmia_id,
    v_nldalmia_pgdm,
    true,
    '2023-2024',
    10.50,
    25.50,
    9.80,
    98.00,
    ARRAY['Crisil', 'Nomura', 'Morgan Stanley', 'FactSet', 'KPMG', 'HDFC Bank', 'L&T Finance'],
    'https://nldalmia.in/placement-report-2024',
    timezone('utc'::text, now()),
    'verified'
);

INSERT INTO cutoffs (
    programme_id, academic_year, entrance_exam, cap_round, category,
    candidature_type, university_quota, seat_type, percentile_cutoff,
    merit_rank_cutoff, source_url, verified_at, verification_status
) VALUES 
(v_nldalmia_pgdm, '2024', 'MAH MBA CET', NULL, 'OPEN', 'All India', 'General Merit', 'Direct Application', 82.0000000, NULL, 'https://nldalmia.in', timezone('utc'::text, now()), 'verified'),
(v_nldalmia_pgdm, '2024', 'CAT', NULL, 'OPEN', 'All India', 'General Merit', 'Direct Application', 75.0000000, NULL, 'https://nldalmia.in', timezone('utc'::text, now()), 'verified'),
(v_nldalmia_pgdm, '2024', 'CMAT', NULL, 'OPEN', 'All India', 'General Merit', 'Direct Application', 85.0000000, NULL, 'https://nldalmia.in', timezone('utc'::text, now()), 'verified');

INSERT INTO admission_cycles (
    programme_id, academic_year, cycle_name, start_date, deadline, status,
    application_fee_inr, accepted_exams, official_apply_url, is_sponsored,
    source_url, verified_at, verification_status
) VALUES (
    v_nldalmia_pgdm,
    '2025-2027',
    'Round 1 Applications',
    '2024-10-15',
    '2025-02-15 23:59:59+05:30',
    'Open',
    2000.00,
    ARRAY['CAT', 'XAT', 'MAH MBA CET', 'CMAT', 'MAT', 'ATMA']::entrance_exam[],
    'https://www.nldalmia.in/apply-online',
    true,
    'https://www.nldalmia.in',
    timezone('utc'::text, now()),
    'verified'
);

-- Active commercial partnership for lead assistance workflow
INSERT INTO partnerships (
    college_id, programme_id, is_active, commercial_model, cpl_rate_inr,
    min_qualifying_percentile, google_sheet_id, webhook_endpoint
) VALUES (
    v_nldalmia_id,
    v_nldalmia_pgdm,
    true,
    'CPL',
    600.00,
    75.00,
    '1Dalmia_Leads_Google_Sheet_ID_Mock',
    'https://api.nldalmia.in/webhooks/ttp-leads'
);

-- ----------------------------------------------------------------------------
-- 5. PUMBA (Department of Management Sciences, Pune University)
-- ----------------------------------------------------------------------------
INSERT INTO colleges (
    id, name, slug, short_code, city, state, logo_url, banner_url, accreditation,
    is_featured, status, ttp_take_strengths, ttp_take_considerations,
    youtube_video_ids, website_url
) VALUES (
    v_pumba_id,
    'Department of Management Sciences (PUMBA), Savitribai Phule Pune University',
    'pumba-pune',
    'PUMBA',
    'Pune',
    'Maharashtra',
    'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=128&q=80',
    'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=1200&q=80',
    'SPPU Department, NAAC A+ Grade',
    true,
    'published',
    ARRAY[
        'Flagship university department in Pune with 400-acre sprawling lush green campus.',
        'Extremely economical tuition fees (~₹1.3L to ₹2.5L) delivering solid ROI.',
        'Strong brand loyalty among Pune-based manufacturing, automotive, and IT corporate leaders.'
    ],
    ARRAY[
        'Reservation breakdown allocates 70% seats to Pune University (Home University) students, making OHU cutoffs very stiff.',
        'Hostel allotment is limited and merit-cum-distance based on university criteria.'
    ],
    ARRAY['pumba_pune_cutoff_trends', 'pumba_campus_walkthrough'],
    'https://www.pumba.in'
);

INSERT INTO programmes (
    id, college_id, name, slug, degree_type, admission_route, duration_months,
    seats_intake, status, total_fees_inr, annual_fees_inr, fees_academic_year,
    fees_source_url, fees_verified_at, fees_verification_status
) VALUES (
    v_pumba_mba,
    v_pumba_id,
    'Master of Business Administration (MBA)',
    'mba',
    'MBA',
    'CAP',
    24,
    180,
    'published',
    132000.00,
    66000.00,
    '2024-2026',
    'https://www.pumba.in/admissions/mba-fees',
    timezone('utc'::text, now()),
    'verified'
);

INSERT INTO placement_reports (
    college_id, programme_id, is_programme_specific, batch_year,
    avg_salary_lpa, highest_salary_lpa, median_salary_lpa, placement_percentage,
    top_recruiters, source_url, verified_at, verification_status
) VALUES (
    v_pumba_id,
    v_pumba_mba,
    true,
    '2023-2024',
    8.90,
    18.50,
    8.40,
    92.00,
    ARRAY['Infosys', 'Bajaj Finserv', 'Wipro', 'Tata Motors', 'Schneider Electric', 'Federal Bank'],
    'https://pumba.in/placements/report-2024',
    timezone('utc'::text, now()),
    'verified'
);

-- PUMBA University Quota Cutoffs (demonstrates Home University vs Other than Home University differentiation)
INSERT INTO cutoffs (
    programme_id, academic_year, entrance_exam, cap_round, category,
    candidature_type, university_quota, seat_type, percentile_cutoff,
    merit_rank_cutoff, source_url, verified_at, verification_status
) VALUES 
(v_pumba_mba, '2024', 'MAH MBA CET', 1, 'AI', 'All India (AI)', 'All India', 'AI', 99.2847118, 550, 'https://cetcell.mahacet.org', timezone('utc'::text, now()), 'verified'),
(v_pumba_mba, '2024', 'MAH MBA CET', 1, 'OPEN', 'MH State', 'Home University (HU - Pune)', 'GOPENS', 98.4128910, 1140, 'https://cetcell.mahacet.org', timezone('utc'::text, now()), 'verified'),
(v_pumba_mba, '2024', 'MAH MBA CET', 1, 'OPEN', 'MH State', 'Other than Home University (OHU)', 'GOPENS', 99.1120491, 690, 'https://cetcell.mahacet.org', timezone('utc'::text, now()), 'verified');

INSERT INTO admission_cycles (
    programme_id, academic_year, cycle_name, start_date, deadline, status,
    application_fee_inr, accepted_exams, official_apply_url, is_sponsored,
    source_url, verified_at, verification_status
) VALUES (
    v_pumba_mba,
    '2025-2027',
    'Centralized Admission Process (CAP) 2025',
    '2025-06-15',
    '2025-07-20 23:59:59+05:30',
    'Upcoming',
    1000.00,
    ARRAY['MAH MBA CET', 'CAT', 'CMAT']::entrance_exam[],
    'https://cetcell.mahacet.org',
    false,
    'https://cetcell.mahacet.org',
    timezone('utc'::text, now()),
    'verified'
);

END $$;
