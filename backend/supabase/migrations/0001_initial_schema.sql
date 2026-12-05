-- ============================================================================
-- TTP College Discovery & Lead Management Portal - Database Schema Migration
-- Migration: 0001_initial_schema.sql
-- ============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "citext";

-- ----------------------------------------------------------------------------
-- ENUMS & DOMAINS
-- ----------------------------------------------------------------------------
CREATE TYPE publishing_status AS ENUM ('draft', 'published', 'archived');
CREATE TYPE verification_status_type AS ENUM ('unverified', 'verified', 'disputed');
CREATE TYPE degree_type AS ENUM ('MMS', 'PGDM', 'MBA', 'MFM', 'MMM', 'Executive');
CREATE TYPE admission_route AS ENUM ('CAP', 'Non-CAP', 'Both');
CREATE TYPE cycle_status AS ENUM ('Upcoming', 'Open', 'Extended', 'Closed');
CREATE TYPE entrance_exam AS ENUM ('MAH MBA CET', 'CAT', 'XAT', 'CMAT', 'ATMA', 'MAT', 'GMAT');
CREATE TYPE commercial_model AS ENUM ('CPL', 'CPA', 'Fixed');
CREATE TYPE lead_status AS ENUM ('New', 'Contacted', 'Interested', 'Applied', 'Admitted', 'Junk');

-- ----------------------------------------------------------------------------
-- 1. COLLEGES TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE colleges (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(120) NOT NULL UNIQUE,
    short_code VARCHAR(50),
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL DEFAULT 'Maharashtra',
    logo_url TEXT,
    banner_url TEXT,
    accreditation VARCHAR(255),
    is_featured BOOLEAN NOT NULL DEFAULT false,
    status publishing_status NOT NULL DEFAULT 'draft',
    ttp_take_strengths TEXT[] DEFAULT '{}',
    ttp_take_considerations TEXT[] DEFAULT '{}',
    youtube_video_ids TEXT[] DEFAULT '{}',
    website_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ----------------------------------------------------------------------------
-- 2. PROGRAMMES TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE programmes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    college_id UUID NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(120) NOT NULL,
    degree_type degree_type NOT NULL,
    admission_route admission_route NOT NULL,
    duration_months INT NOT NULL DEFAULT 24,
    seats_intake INT,
    status publishing_status NOT NULL DEFAULT 'draft',
    
    -- Fee Breakdown
    total_fees_inr NUMERIC(12, 2),
    annual_fees_inr NUMERIC(12, 2),
    hostel_fees_per_year_inr NUMERIC(12, 2),
    fees_academic_year VARCHAR(20),
    fees_source_url TEXT,
    fees_verified_at TIMESTAMPTZ,
    fees_verification_status verification_status_type NOT NULL DEFAULT 'unverified',
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    
    CONSTRAINT uq_college_programme_slug UNIQUE (college_id, slug)
);

-- ----------------------------------------------------------------------------
-- 3. PLACEMENT REPORTS TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE placement_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    college_id UUID NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
    programme_id UUID REFERENCES programmes(id) ON DELETE CASCADE, -- NULL means combined/college-wide
    is_programme_specific BOOLEAN NOT NULL DEFAULT false,
    batch_year VARCHAR(20) NOT NULL,
    avg_salary_lpa NUMERIC(6, 2),
    highest_salary_lpa NUMERIC(6, 2),
    median_salary_lpa NUMERIC(6, 2),
    placement_percentage NUMERIC(5, 2),
    top_recruiters TEXT[] DEFAULT '{}',
    source_url TEXT,
    verified_at TIMESTAMPTZ,
    verification_status verification_status_type NOT NULL DEFAULT 'unverified',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    
    CONSTRAINT uq_placement_report UNIQUE (college_id, programme_id, batch_year)
);

-- ----------------------------------------------------------------------------
-- 4. CUTOFFS TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE cutoffs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    programme_id UUID NOT NULL REFERENCES programmes(id) ON DELETE CASCADE,
    academic_year VARCHAR(20) NOT NULL,
    entrance_exam entrance_exam NOT NULL,
    cap_round INT, -- 1, 2, 3 or NULL for Non-CAP
    category VARCHAR(50) NOT NULL, -- OPEN, OBC, SC, ST, EWS, TFWS, etc.
    candidature_type VARCHAR(100) NOT NULL, -- MH State, All India (AI), OMS, J&K, NRI
    university_quota VARCHAR(100), -- Home University (HU), Other than Home University (OHU), State Level (SL)
    seat_type VARCHAR(100), -- GOPENS, LOPENS, GOBCS, etc.
    percentile_cutoff NUMERIC(10, 7) NOT NULL, -- Seven-decimal CET precision
    merit_rank_cutoff INT,
    source_url TEXT,
    verified_at TIMESTAMPTZ,
    verification_status verification_status_type NOT NULL DEFAULT 'unverified',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ----------------------------------------------------------------------------
-- 5. ADMISSION CYCLES TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE admission_cycles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    programme_id UUID NOT NULL REFERENCES programmes(id) ON DELETE CASCADE,
    academic_year VARCHAR(20) NOT NULL,
    cycle_name VARCHAR(100) DEFAULT 'Regular Round',
    start_date DATE,
    deadline TIMESTAMPTZ,
    status cycle_status NOT NULL DEFAULT 'Upcoming',
    application_fee_inr NUMERIC(10, 2),
    accepted_exams entrance_exam[] DEFAULT '{}',
    official_apply_url TEXT,
    is_sponsored BOOLEAN NOT NULL DEFAULT false,
    source_url TEXT,
    verified_at TIMESTAMPTZ,
    verification_status verification_status_type NOT NULL DEFAULT 'unverified',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    
    CONSTRAINT uq_programme_cycle UNIQUE (programme_id, academic_year, cycle_name)
);

-- ----------------------------------------------------------------------------
-- 6. PARTNERSHIPS TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE partnerships (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    college_id UUID NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
    programme_id UUID REFERENCES programmes(id) ON DELETE CASCADE,
    is_active BOOLEAN NOT NULL DEFAULT true,
    commercial_model commercial_model NOT NULL DEFAULT 'CPL',
    cpl_rate_inr NUMERIC(10, 2) DEFAULT 0,
    min_qualifying_percentile NUMERIC(5, 2),
    google_sheet_id TEXT,
    webhook_endpoint TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ----------------------------------------------------------------------------
-- 7. STUDENTS TABLE (Normalized E.164 phone)
-- ----------------------------------------------------------------------------
CREATE TABLE students (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    phone_number VARCHAR(20) NOT NULL UNIQUE,
    full_name VARCHAR(150) NOT NULL,
    email CITEXT,
    city VARCHAR(100),
    graduation_stream VARCHAR(100),
    exam_scores JSONB DEFAULT '{}'::jsonb,
    is_phone_verified BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ----------------------------------------------------------------------------
-- 8. COLLEGE LEADS TABLE (Independent, timestamped consents & dedup)
-- ----------------------------------------------------------------------------
CREATE TABLE college_leads (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
    college_id UUID NOT NULL REFERENCES colleges(id) ON DELETE RESTRICT,
    programme_id UUID NOT NULL REFERENCES programmes(id) ON DELETE RESTRICT,
    cycle_id UUID REFERENCES admission_cycles(id) ON DELETE SET NULL,
    lead_status lead_status NOT NULL DEFAULT 'New',
    is_qualified BOOLEAN NOT NULL DEFAULT false,
    
    -- Independent consent flags (unchecked by default)
    ttp_guidance_consent BOOLEAN NOT NULL DEFAULT false,
    ttp_consent_timestamp TIMESTAMPTZ,
    partner_sharing_consent BOOLEAN NOT NULL DEFAULT false,
    partner_consent_timestamp TIMESTAMPTZ,
    
    -- Attribution & audit
    source VARCHAR(100) DEFAULT 'portal',
    utm_source VARCHAR(100),
    utm_medium VARCHAR(100),
    utm_campaign VARCHAR(100),
    turnstile_verified BOOLEAN NOT NULL DEFAULT false,
    counselor_notes TEXT,
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    
    -- Prevent duplicate leads for the same student + programme + cycle
    CONSTRAINT uq_student_programme_cycle_lead UNIQUE (student_id, programme_id, cycle_id)
);

-- ----------------------------------------------------------------------------
-- 9. LEAD ACTIVITIES AUDIT TRAIL
-- ----------------------------------------------------------------------------
CREATE TABLE lead_activities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lead_id UUID NOT NULL REFERENCES college_leads(id) ON DELETE CASCADE,
    actor_id UUID, -- NULL if system action
    action VARCHAR(100) NOT NULL,
    previous_status lead_status,
    new_status lead_status,
    notes TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ----------------------------------------------------------------------------
-- INDEXES FOR HIGH-PERFORMANCE DISCOVERY & FILTERING
-- ----------------------------------------------------------------------------
CREATE INDEX idx_colleges_slug ON colleges(slug);
CREATE INDEX idx_colleges_status ON colleges(status);
CREATE INDEX idx_colleges_city ON colleges(city);
CREATE INDEX idx_programmes_college_id ON programmes(college_id);
CREATE INDEX idx_programmes_degree_type ON programmes(degree_type);
CREATE INDEX idx_programmes_admission_route ON programmes(admission_route);
CREATE INDEX idx_cutoffs_programme_id ON cutoffs(programme_id);
CREATE INDEX idx_cutoffs_percentile ON cutoffs(percentile_cutoff DESC);
CREATE INDEX idx_cutoffs_exam_category ON cutoffs(entrance_exam, category);
CREATE INDEX idx_admission_cycles_programme_id ON admission_cycles(programme_id);
CREATE INDEX idx_admission_cycles_status_deadline ON admission_cycles(status, deadline ASC);
CREATE INDEX idx_placement_reports_college_programme ON placement_reports(college_id, programme_id);
CREATE INDEX idx_college_leads_student_id ON college_leads(student_id);
CREATE INDEX idx_college_leads_college_id ON college_leads(college_id);
CREATE INDEX idx_college_leads_status ON college_leads(lead_status);

-- ----------------------------------------------------------------------------
-- AUTOMATIC UPDATED_AT TRIGGER FUNCTION
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION trigger_set_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_timestamp_colleges
BEFORE UPDATE ON colleges
FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE TRIGGER set_timestamp_programmes
BEFORE UPDATE ON programmes
FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE TRIGGER set_timestamp_placement_reports
BEFORE UPDATE ON placement_reports
FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE TRIGGER set_timestamp_cutoffs
BEFORE UPDATE ON cutoffs
FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE TRIGGER set_timestamp_admission_cycles
BEFORE UPDATE ON admission_cycles
FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE TRIGGER set_timestamp_partnerships
BEFORE UPDATE ON partnerships
FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE TRIGGER set_timestamp_students
BEFORE UPDATE ON students
FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE TRIGGER set_timestamp_college_leads
BEFORE UPDATE ON college_leads
FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

-- ----------------------------------------------------------------------------
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ----------------------------------------------------------------------------
ALTER TABLE colleges ENABLE ROW LEVEL SECURITY;
ALTER TABLE programmes ENABLE ROW LEVEL SECURITY;
ALTER TABLE placement_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE cutoffs ENABLE ROW LEVEL SECURITY;
ALTER TABLE admission_cycles ENABLE ROW LEVEL SECURITY;
ALTER TABLE partnerships ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE college_leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE lead_activities ENABLE ROW LEVEL SECURITY;

-- Public can view published colleges & their programmes, cutoffs, placements, cycles
CREATE POLICY "Public can view published colleges" ON colleges
    FOR SELECT USING (status = 'published');

CREATE POLICY "Public can view published programmes" ON programmes
    FOR SELECT USING (
        status = 'published' AND 
        EXISTS (SELECT 1 FROM colleges WHERE colleges.id = programmes.college_id AND colleges.status = 'published')
    );

CREATE POLICY "Public can view placement reports" ON placement_reports
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM colleges WHERE colleges.id = placement_reports.college_id AND colleges.status = 'published')
    );

CREATE POLICY "Public can view cutoffs" ON cutoffs
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM programmes 
            JOIN colleges ON colleges.id = programmes.college_id
            WHERE programmes.id = cutoffs.programme_id 
            AND programmes.status = 'published' 
            AND colleges.status = 'published'
        )
    );

CREATE POLICY "Public can view admission cycles" ON admission_cycles
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM programmes 
            JOIN colleges ON colleges.id = programmes.college_id
            WHERE programmes.id = admission_cycles.programme_id 
            AND programmes.status = 'published' 
            AND colleges.status = 'published'
        )
    );

-- Sensitive tables (students, leads, partnerships) are protected from public direct SELECT
-- They will be managed via server-side service role client or authenticated counselors/admins
CREATE POLICY "Service role full access to partnerships" ON partnerships
    FOR ALL TO service_role USING (true);

CREATE POLICY "Service role full access to students" ON students
    FOR ALL TO service_role USING (true);

CREATE POLICY "Service role full access to leads" ON college_leads
    FOR ALL TO service_role USING (true);

CREATE POLICY "Service role full access to lead_activities" ON lead_activities
    FOR ALL TO service_role USING (true);

CREATE POLICY "Service role full access to colleges" ON colleges
    FOR ALL TO service_role USING (true);

CREATE POLICY "Service role full access to programmes" ON programmes
    FOR ALL TO service_role USING (true);

CREATE POLICY "Service role full access to placement_reports" ON placement_reports
    FOR ALL TO service_role USING (true);

CREATE POLICY "Service role full access to cutoffs" ON cutoffs
    FOR ALL TO service_role USING (true);

CREATE POLICY "Service role full access to admission_cycles" ON admission_cycles
    FOR ALL TO service_role USING (true);
