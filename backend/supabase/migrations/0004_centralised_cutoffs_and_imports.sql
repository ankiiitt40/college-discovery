-- ============================================================================
-- Migration: 0004_centralised_cutoffs_and_imports.sql
-- Description:
-- 1. Centralised Historical Cutoffs Table (7-decimal precision, rounds, categories, seat types)
-- 2. Bulk Data Import Logs & Audit Table
-- 3. Mentorship Appointments Table (persistence & scheduling)
-- 4. Shareable Shortlists (public tokenized access)
-- ============================================================================

-- 1. CENTRALISED HISTORICAL CUTOFFS TABLE
CREATE TABLE IF NOT EXISTS historical_cutoffs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    college_id UUID REFERENCES colleges(id) ON DELETE CASCADE,
    programme_id UUID REFERENCES programmes(id) ON DELETE CASCADE,
    admission_year INT NOT NULL, -- e.g. 2023, 2024, 2025, 2026
    cap_round VARCHAR(20) NOT NULL, -- 'Round 1', 'Round 2', 'Round 3'
    choice_code VARCHAR(50) NOT NULL, -- DTE Official Choice Code (e.g. '310110110')
    entrance_exam VARCHAR(50) NOT NULL DEFAULT 'MAH-MBA-CET', -- 'MAH-MBA-CET', 'CAT', 'CMAT'
    merit_type VARCHAR(50) NOT NULL DEFAULT 'Maharashtra State', -- 'Maharashtra State', 'All India'
    candidature_type VARCHAR(100) DEFAULT 'Type A',
    home_university VARCHAR(150), -- e.g. 'Mumbai University', 'Savitribai Phule Pune University'
    category VARCHAR(50) NOT NULL, -- 'OPEN', 'OBC', 'SC', 'ST', 'EWS', 'TFWS', etc.
    seat_type VARCHAR(50) NOT NULL, -- 'GOPENS', 'LOPENH', 'GSCS', etc.
    closing_percentile NUMERIC(10, 7) NOT NULL, -- Seven-decimal precision
    closing_merit_rank INT,
    source_document TEXT, -- Official DTE PDF or link
    is_verified BOOLEAN NOT NULL DEFAULT true,
    verified_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(choice_code, admission_year, cap_round, seat_type)
);

CREATE INDEX IF NOT EXISTS idx_cutoffs_lookup ON historical_cutoffs(admission_year, cap_round, category, seat_type);
CREATE INDEX IF NOT EXISTS idx_cutoffs_percentile ON historical_cutoffs(closing_percentile DESC);
CREATE INDEX IF NOT EXISTS idx_cutoffs_choice_code ON historical_cutoffs(choice_code);

ALTER TABLE historical_cutoffs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read historical cutoffs" ON historical_cutoffs FOR SELECT USING (true);
CREATE POLICY "Admin write historical cutoffs" ON historical_cutoffs FOR ALL TO service_role USING (true);

-- 2. BULK DATA IMPORT RUNS
CREATE TABLE IF NOT EXISTS data_import_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    imported_by UUID REFERENCES auth.users(id),
    import_category VARCHAR(100) NOT NULL, -- 'colleges', 'programmes', 'historical_cutoffs', etc.
    file_name VARCHAR(255) NOT NULL,
    total_rows INT NOT NULL DEFAULT 0,
    inserted_rows INT NOT NULL DEFAULT 0,
    updated_rows INT NOT NULL DEFAULT 0,
    failed_rows INT NOT NULL DEFAULT 0,
    status VARCHAR(50) NOT NULL DEFAULT 'completed', -- 'completed', 'partial', 'failed'
    error_summary JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE data_import_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin full access to data_import_logs" ON data_import_logs FOR ALL TO service_role USING (true);

-- 3. MENTORSHIP APPOINTMENTS TABLE
CREATE TABLE IF NOT EXISTS mentorship_appointments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    mentor_id VARCHAR(50) NOT NULL,
    mentor_name VARCHAR(255) NOT NULL,
    student_name VARCHAR(255) NOT NULL,
    student_email VARCHAR(255) NOT NULL,
    student_phone VARCHAR(30) NOT NULL,
    student_score VARCHAR(50),
    discussion_topic VARCHAR(100) NOT NULL,
    appointment_slot VARCHAR(100) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'confirmed', -- 'confirmed', 'completed', 'cancelled'
    meeting_link TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE mentorship_appointments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own appointments" ON mentorship_appointments FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Service role full access to mentorship" ON mentorship_appointments FOR ALL TO service_role USING (true);

-- 4. SHAREABLE SHORTLISTS TABLE
CREATE TABLE IF NOT EXISTS shareable_shortlists (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    share_token VARCHAR(64) UNIQUE NOT NULL,
    title VARCHAR(255) NOT NULL DEFAULT 'My MBA Shortlist',
    selected_programmes JSONB NOT NULL DEFAULT '[]'::jsonb,
    preferences_summary JSONB DEFAULT '{}'::jsonb,
    is_revoked BOOLEAN NOT NULL DEFAULT false,
    views_count INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE shareable_shortlists ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read valid shareable shortlists" ON shareable_shortlists FOR SELECT USING (is_revoked = false);
CREATE POLICY "Users manage own shareable shortlists" ON shareable_shortlists FOR ALL TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Service role full access to shareable shortlists" ON shareable_shortlists FOR ALL TO service_role USING (true);
