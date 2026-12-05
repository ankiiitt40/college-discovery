-- ============================================================================
-- Migration: 0003_unified_platform_management.sql
-- Description:
-- 1. Extend user roles to support 'student', 'admin', 'super_admin'
-- 2. User profiles table (synced with auth.users)
-- 3. Student onboarding, preferences, exam scores, saved colleges, comparisons, and applications
-- 4. Complete Website CMS tables (pages, sections, CMS blocks, versioning)
-- 5. Full Audit Logs and Content Reviews
-- ============================================================================

-- 1. Extend app_role_type if needed or add student role support
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'platform_role_type') THEN
        CREATE TYPE platform_role_type AS ENUM ('student', 'admin', 'super_admin');
    END IF;
END $$;

-- 2. PROFILES TABLE (for all authenticated users: students and staff)
CREATE TABLE IF NOT EXISTS user_profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,
    full_name VARCHAR(255),
    phone VARCHAR(30),
    avatar_url TEXT,
    auth_provider VARCHAR(50) DEFAULT 'email', -- 'google', 'email'
    role VARCHAR(50) NOT NULL DEFAULT 'student', -- 'student', 'admin', 'super_admin'
    account_status VARCHAR(50) NOT NULL DEFAULT 'active', -- 'active', 'suspended'
    is_onboarded BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own profile" ON user_profiles
    FOR SELECT TO authenticated USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON user_profiles
    FOR UPDATE TO authenticated USING (auth.uid() = id);

CREATE POLICY "Service role full access to user_profiles" ON user_profiles
    FOR ALL TO service_role USING (true);

-- 3. STUDENT PREFERENCES & ONBOARDING
CREATE TABLE IF NOT EXISTS student_preferences (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
    target_admission_year INT DEFAULT 2025,
    interested_exams TEXT[] DEFAULT '{}', -- ['MAH MBA CET', 'CAT', 'CMAT']
    preferred_locations TEXT[] DEFAULT '{}', -- ['Mumbai', 'Pune']
    preferred_programmes TEXT[] DEFAULT '{}', -- ['MMS', 'PGDM']
    budget_range VARCHAR(100), -- 'Under ₹2L', '₹2L-₹5L', etc.
    marketing_consent BOOLEAN NOT NULL DEFAULT false,
    partner_sharing_consent BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE student_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students manage own preferences" ON student_preferences
    FOR ALL TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Service role full access to student_preferences" ON student_preferences
    FOR ALL TO service_role USING (true);

-- 4. STUDENT EXAM SCORES
CREATE TABLE IF NOT EXISTS student_exam_scores (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    entrance_exam VARCHAR(100) NOT NULL,
    score_type VARCHAR(50) DEFAULT 'percentile', -- 'percentile', 'score'
    score_val NUMERIC(10, 4) NOT NULL,
    exam_year INT NOT NULL DEFAULT 2025,
    is_expected BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(user_id, entrance_exam, exam_year)
);

ALTER TABLE student_exam_scores ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students manage own scores" ON student_exam_scores
    FOR ALL TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Service role full access to student_exam_scores" ON student_exam_scores
    FOR ALL TO service_role USING (true);

-- 5. SAVED COLLEGES (BOOKMARKS)
CREATE TABLE IF NOT EXISTS saved_colleges (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    college_id UUID NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
    programme_id UUID REFERENCES programmes(id) ON DELETE SET NULL,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(user_id, college_id)
);

ALTER TABLE saved_colleges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students manage own saved colleges" ON saved_colleges
    FOR ALL TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Service role full access to saved_colleges" ON saved_colleges
    FOR ALL TO service_role USING (true);

-- 6. SAVED COMPARISONS
CREATE TABLE IF NOT EXISTS saved_comparisons (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    comparison_name VARCHAR(255) NOT NULL DEFAULT 'My College Comparison',
    college_ids UUID[] NOT NULL,
    programme_ids UUID[] DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE saved_comparisons ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students manage own comparisons" ON saved_comparisons
    FOR ALL TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Service role full access to saved_comparisons" ON saved_comparisons
    FOR ALL TO service_role USING (true);

-- 7. STUDENT APPLICATIONS TRACKER
-- Application statuses: Interested, Planning to Apply, Applied, Interview Scheduled, Selected, Admitted, Not Proceeding
CREATE TABLE IF NOT EXISTS student_applications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    college_id UUID NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
    programme_id UUID REFERENCES programmes(id) ON DELETE CASCADE,
    status VARCHAR(50) NOT NULL DEFAULT 'Interested',
    application_number VARCHAR(100),
    applied_date DATE,
    interview_date DATE,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(user_id, college_id, programme_id)
);

ALTER TABLE student_applications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students manage own applications" ON student_applications
    FOR ALL TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Service role full access to student_applications" ON student_applications
    FOR ALL TO service_role USING (true);

-- 8. WEBSITE CMS (Pages, Sections, Content Blocks)
CREATE TABLE IF NOT EXISTS cms_pages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug VARCHAR(100) NOT NULL UNIQUE, -- 'home', 'colleges', 'cap-hub', 'footer'
    title VARCHAR(255) NOT NULL,
    seo_title VARCHAR(255),
    seo_description TEXT,
    seo_image_url TEXT,
    is_published BOOLEAN NOT NULL DEFAULT true,
    published_version INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS cms_sections (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    page_id UUID NOT NULL REFERENCES cms_pages(id) ON DELETE CASCADE,
    section_key VARCHAR(100) NOT NULL, -- 'hero', 'ticker', 'discover', 'featured_colleges', etc.
    section_name VARCHAR(255) NOT NULL,
    content JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_visible BOOLEAN NOT NULL DEFAULT true,
    display_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(page_id, section_key)
);

CREATE TABLE IF NOT EXISTS cms_versions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    page_id UUID NOT NULL REFERENCES cms_pages(id) ON DELETE CASCADE,
    version_number INT NOT NULL,
    snapshot_data JSONB NOT NULL,
    created_by UUID REFERENCES auth.users(id),
    change_summary TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE cms_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE cms_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE cms_versions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read published cms_pages" ON cms_pages
    FOR SELECT TO public USING (is_published = true);

CREATE POLICY "Public read visible cms_sections" ON cms_sections
    FOR SELECT TO public USING (is_visible = true);

CREATE POLICY "Service role full access to cms" ON cms_pages FOR ALL TO service_role USING (true);
CREATE POLICY "Service role full access to cms_sections" ON cms_sections FOR ALL TO service_role USING (true);
CREATE POLICY "Service role full access to cms_versions" ON cms_versions FOR ALL TO service_role USING (true);

-- 9. AUDIT LOGS (Security & Platform Operations)
CREATE TABLE IF NOT EXISTS platform_audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    actor_email VARCHAR(255),
    actor_role VARCHAR(50) NOT NULL,
    action VARCHAR(100) NOT NULL, -- 'PROMOTED_ADMIN', 'REVOKED_ADMIN', 'UPDATED_COLLEGE', 'PUBLISHED_CMS', etc.
    resource_type VARCHAR(100) NOT NULL, -- 'user', 'college', 'programme', 'cms', 'lead'
    resource_id VARCHAR(255),
    details JSONB DEFAULT '{}'::jsonb,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE platform_audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role full access to platform_audit_logs" ON platform_audit_logs
    FOR ALL TO service_role USING (true);

-- Seed Initial Homepage CMS data so that the admin CMS is instantly functional
INSERT INTO cms_pages (slug, title, seo_title, seo_description)
VALUES ('home', 'Homepage', 'The Top Percentile | Maharashtra MBA Admissions & CAP Cutoffs', 'Explore Maharashtra top MBA colleges, compare verified cutoffs, placements, and fees.')
ON CONFLICT (slug) DO NOTHING;

DO $$
DECLARE
    v_home_id UUID;
BEGIN
    SELECT id INTO v_home_id FROM cms_pages WHERE slug = 'home';
    IF v_home_id IS NOT NULL THEN
        INSERT INTO cms_sections (page_id, section_key, section_name, content, is_visible, display_order)
        VALUES 
        (v_home_id, 'hero', 'Hero Section', '{
            "badge": "For Maharashtra MBA & MMS Aspirants",
            "headline_primary": "Find your college.",
            "headline_italic": "Shape your future.",
            "supporting_text": "Explore Maharashtra top MBA colleges, compare placements and fees, discover verified 7-decimal cutoffs, and never miss an application deadline.",
            "search_placeholder": "Search JBIMS, SIMSREE, Welingkar...",
            "cta_button_text": "Explore Colleges",
            "popular_colleges": ["JBIMS", "SIMSREE", "Welingkar", "PUMBA", "N. L. Dalmia"]
        }'::jsonb, true, 1),
        (v_home_id, 'ticker', 'Admissions Ticker Strip', '{
            "badge": "Admissions Wire",
            "enabled": true
        }'::jsonb, true, 2),
        (v_home_id, 'featured_colleges', 'Featured 3D Gallery', '{
            "title": "Benchmark MBA Institutes",
            "subtitle": "Discover top Maharashtra colleges with audited placement CTCs and official CAP cutoffs."
        }'::jsonb, true, 3),
        (v_home_id, 'mentorship', 'Talk to a Mentor Section', '{
            "title": "Need 1-on-1 Guidance for CAP Rounds?",
            "subtitle": "Connect with top 99.9%ile CET alumni for realistic college targeting and preference form filling.",
            "button_text": "Schedule Free Mentorship Session"
        }'::jsonb, true, 4)
        ON CONFLICT (page_id, section_key) DO NOTHING;
    END IF;
END $$;
