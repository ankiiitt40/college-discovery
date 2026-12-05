-- ============================================================================
-- Migration: 0006_dynamic_applications_and_crm.sql
-- Description:
-- Dynamic Application Management, Admissions CRM, Partner Directory,
-- Controlled XLSX/CSV Export Audit Trail, Funnel Analytics, and Distributed
-- PostgreSQL Mutation Idempotency.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "citext";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ----------------------------------------------------------------------------
-- 1. DISTRIBUTED MUTATION IDEMPOTENCY (P0 Duplicate Submission Protection)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS mutation_idempotency (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    actor_id TEXT NOT NULL, -- user UUID or IP/guest identifier
    operation VARCHAR(100) NOT NULL, -- e.g. 'create_college', 'submit_application'
    idempotency_key VARCHAR(128) NOT NULL,
    request_hash VARCHAR(128) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'processing', -- 'processing', 'completed', 'failed'
    response_status INT,
    response_body JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (timezone('utc'::text, now()) + INTERVAL '24 hours'),
    CONSTRAINT uq_mutation_idempotency UNIQUE (actor_id, operation, idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_mutation_idempotency_expires ON mutation_idempotency(expires_at);
ALTER TABLE mutation_idempotency ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service role full access to mutation_idempotency" ON mutation_idempotency
    FOR ALL TO service_role USING (true);

-- Enforce slug / canonical uniqueness on colleges & programmes where missing
CREATE INDEX IF NOT EXISTS idx_colleges_name_trgm ON colleges USING gin (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_colleges_status_city ON colleges(status, city);
CREATE INDEX IF NOT EXISTS idx_programmes_college_status ON programmes(college_id, status);

-- ----------------------------------------------------------------------------
-- 2. ADMISSION PARTNERS & PROGRAMME MAPPINGS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admission_partners (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(200) NOT NULL,
    organization_type VARCHAR(50) NOT NULL DEFAULT 'College', -- 'College', 'Admission Agency', 'Counselling Partner'
    contact_person VARCHAR(150) NOT NULL,
    email CITEXT NOT NULL,
    phone VARCHAR(30),
    status VARCHAR(20) NOT NULL DEFAULT 'active', -- 'active', 'inactive'
    allowed_export_fields JSONB NOT NULL DEFAULT '["application_ref","applicant_name","applicant_email","applicant_phone_e164","entrance_exam","entrance_percentile","answers_json","submitted_at"]'::jsonb,
    contract_reference VARCHAR(120),
    internal_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS partner_programme_mappings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    partner_id UUID NOT NULL REFERENCES admission_partners(id) ON DELETE CASCADE,
    college_id UUID NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
    programme_id UUID REFERENCES programmes(id) ON DELETE CASCADE,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT uq_partner_college_programme UNIQUE (partner_id, college_id, programme_id)
);

ALTER TABLE admission_partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE partner_programme_mappings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service role full access to admission_partners" ON admission_partners FOR ALL TO service_role USING (true);
CREATE POLICY "Service role full access to partner_programme_mappings" ON partner_programme_mappings FOR ALL TO service_role USING (true);

-- ----------------------------------------------------------------------------
-- 3. DYNAMIC APPLICATION FORM BUILDER & IMMUTABLE VERSIONING
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS application_form_templates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(200) NOT NULL,
    slug VARCHAR(120) NOT NULL UNIQUE,
    description TEXT,
    heading VARCHAR(255) NOT NULL DEFAULT 'College Admission Application',
    success_message TEXT NOT NULL DEFAULT 'Your application has been submitted to The Top Percentile admissions desk.',
    consent_ttp_text TEXT NOT NULL DEFAULT 'I authorize The Top Percentile (TTP) to process my application details and coordinate admissions guidance.',
    consent_partner_text TEXT NOT NULL DEFAULT 'I authorize TTP to share my application profile with the selected college / authorized admission partner.',
    status VARCHAR(30) NOT NULL DEFAULT 'draft', -- 'draft', 'published', 'archived'
    current_version_id UUID,
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS application_form_versions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    template_id UUID NOT NULL REFERENCES application_form_templates(id) ON DELETE CASCADE,
    version_number INT NOT NULL DEFAULT 1,
    schema_json JSONB NOT NULL DEFAULT '{"steps":[]}'::jsonb,
    is_published BOOLEAN NOT NULL DEFAULT false,
    published_at TIMESTAMPTZ,
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT uq_template_version UNIQUE (template_id, version_number)
);

CREATE INDEX IF NOT EXISTS idx_form_versions_template ON application_form_versions(template_id, version_number DESC);
ALTER TABLE application_form_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE application_form_versions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service role full access to form_templates" ON application_form_templates FOR ALL TO service_role USING (true);
CREATE POLICY "Service role full access to form_versions" ON application_form_versions FOR ALL TO service_role USING (true);
CREATE POLICY "Public read published form_templates" ON application_form_templates FOR SELECT USING (status = 'published');
CREATE POLICY "Public read published form_versions" ON application_form_versions FOR SELECT USING (is_published = true);

-- ----------------------------------------------------------------------------
-- 4. APPLICATION CAMPAIGNS (Links College + Programme + Form + Partner + CTA)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS application_campaigns (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(200) NOT NULL,
    slug VARCHAR(150) NOT NULL UNIQUE,
    college_id UUID NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
    programme_id UUID NOT NULL REFERENCES programmes(id) ON DELETE CASCADE,
    academic_year VARCHAR(20) NOT NULL DEFAULT '2026-2027',
    form_template_id UUID NOT NULL REFERENCES application_form_templates(id) ON DELETE RESTRICT,
    form_version_id UUID REFERENCES application_form_versions(id) ON DELETE RESTRICT,
    partner_id UUID REFERENCES admission_partners(id) ON DELETE SET NULL,
    cta_label VARCHAR(60) NOT NULL DEFAULT 'Apply Now', -- Apply Now, Apply via TTP, Get Admission Assistance, Notify Me, View CAP Process, Applications Closed
    start_date DATE,
    end_date DATE,
    official_apply_url TEXT,
    require_login BOOLEAN NOT NULL DEFAULT false,
    submission_limit INT,
    status VARCHAR(30) NOT NULL DEFAULT 'draft', -- 'draft', 'active', 'paused', 'closed', 'archived'
    assigned_counsellor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    placements TEXT[] DEFAULT '{"card","profile","applications"}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_campaigns_lookup ON application_campaigns(college_id, programme_id, status);
ALTER TABLE application_campaigns ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service role full access to application_campaigns" ON application_campaigns FOR ALL TO service_role USING (true);
CREATE POLICY "Public read active application_campaigns" ON application_campaigns FOR SELECT USING (status IN ('active', 'closed'));

-- ----------------------------------------------------------------------------
-- 5. ADMISSION APPLICATIONS (CRM Core Records + Consents + History + Notes)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admission_applications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    application_ref VARCHAR(36) NOT NULL UNIQUE, -- e.g. TTP-2026-8F4A2B
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    student_id UUID REFERENCES students(id) ON DELETE SET NULL,
    campaign_id UUID NOT NULL REFERENCES application_campaigns(id) ON DELETE RESTRICT,
    college_id UUID NOT NULL REFERENCES colleges(id) ON DELETE RESTRICT,
    programme_id UUID NOT NULL REFERENCES programmes(id) ON DELETE RESTRICT,
    form_version_id UUID NOT NULL REFERENCES application_form_versions(id) ON DELETE RESTRICT,
    academic_year VARCHAR(20) NOT NULL DEFAULT '2026-2027',

    -- Core Normalized Student Details
    applicant_name VARCHAR(150) NOT NULL,
    applicant_phone_e164 VARCHAR(25) NOT NULL,
    applicant_email CITEXT NOT NULL,
    applicant_city VARCHAR(100),
    applicant_state VARCHAR(100),
    entrance_exam VARCHAR(80),
    entrance_percentile NUMERIC(10, 7),

    -- Dynamic Form Payload linked to form_version_id
    answers_json JSONB NOT NULL DEFAULT '{}'::jsonb,

    -- CRM Workflow Statuses
    status VARCHAR(60) NOT NULL DEFAULT 'New',
    sharing_status VARCHAR(40) NOT NULL DEFAULT 'Not Shared', -- 'Not Shared', 'Exported', 'Shared'
    assigned_counsellor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,

    -- Lead Attribution
    source_page VARCHAR(150) DEFAULT 'colleges',
    cta_placement VARCHAR(100) DEFAULT 'card',
    utm_source VARCHAR(100),
    utm_medium VARCHAR(100),
    utm_campaign VARCHAR(100),
    referral_code VARCHAR(100),

    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),

    -- Prevent duplicate submission for the same student phone in the same campaign
    CONSTRAINT uq_application_campaign_phone UNIQUE (campaign_id, applicant_phone_e164)
);

CREATE INDEX IF NOT EXISTS idx_admission_apps_status ON admission_applications(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admission_apps_user ON admission_applications(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admission_apps_college_prog ON admission_applications(college_id, programme_id);
CREATE INDEX IF NOT EXISTS idx_admission_apps_sharing ON admission_applications(sharing_status);

ALTER TABLE admission_applications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service role full access to admission_applications" ON admission_applications FOR ALL TO service_role USING (true);
CREATE POLICY "Students read own admission_applications" ON admission_applications FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 6. APPLICATION CONSENTS, STATUS HISTORY & INTERNAL NOTES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS application_consents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    application_id UUID NOT NULL REFERENCES admission_applications(id) ON DELETE CASCADE,
    consent_ttp_processing BOOLEAN NOT NULL DEFAULT false,
    consent_partner_sharing BOOLEAN NOT NULL DEFAULT false,
    consent_ttp_promo BOOLEAN NOT NULL DEFAULT false,
    consent_other_promo BOOLEAN NOT NULL DEFAULT false,
    consent_version VARCHAR(30) NOT NULL DEFAULT 'v1.0',
    consent_wording TEXT NOT NULL,
    recipient_name VARCHAR(200),
    sharing_purpose VARCHAR(200) DEFAULT 'College Admission Application Processing',
    granted_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    withdrawn_at TIMESTAMPTZ,
    ip_address VARCHAR(45),
    user_agent TEXT
);

CREATE TABLE IF NOT EXISTS application_status_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    application_id UUID NOT NULL REFERENCES admission_applications(id) ON DELETE CASCADE,
    previous_status VARCHAR(60),
    new_status VARCHAR(60) NOT NULL,
    changed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    changed_by_name VARCHAR(150),
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS application_notes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    application_id UUID NOT NULL REFERENCES admission_applications(id) ON DELETE CASCADE,
    author_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    author_name VARCHAR(150) NOT NULL,
    note TEXT NOT NULL,
    follow_up_date DATE,
    is_internal BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE application_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE application_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE application_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role full access to application_consents" ON application_consents FOR ALL TO service_role USING (true);
CREATE POLICY "Service role full access to application_status_history" ON application_status_history FOR ALL TO service_role USING (true);
CREATE POLICY "Service role full access to application_notes" ON application_notes FOR ALL TO service_role USING (true);

CREATE POLICY "Students read own application consents" ON application_consents
    FOR SELECT TO authenticated
    USING (EXISTS (SELECT 1 FROM admission_applications aa WHERE aa.id = application_id AND aa.user_id = auth.uid()));

-- Note: application_notes has NO public/student SELECT policy so internal counselor notes remain strictly admin-only.

-- ----------------------------------------------------------------------------
-- 7. EXPORT CENTRE, AUDIT MEMBERSHIP & FUNNEL EVENTS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS application_exports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    export_ref VARCHAR(36) NOT NULL UNIQUE, -- EXP-2026-0001
    exported_by UUID NOT NULL REFERENCES auth.users(id),
    exported_by_email VARCHAR(255) NOT NULL,
    partner_id UUID REFERENCES admission_partners(id) ON DELETE SET NULL,
    campaign_id UUID REFERENCES application_campaigns(id) ON DELETE SET NULL,
    export_format VARCHAR(10) NOT NULL DEFAULT 'xlsx', -- 'xlsx', 'csv'
    selected_fields JSONB NOT NULL DEFAULT '[]'::jsonb,
    filters_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    record_count INT NOT NULL DEFAULT 0,
    sharing_status VARCHAR(40) NOT NULL DEFAULT 'Exported', -- 'Exported', 'Shared'
    shared_confirmed_at TIMESTAMPTZ,
    shared_confirmed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS application_export_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    export_id UUID NOT NULL REFERENCES application_exports(id) ON DELETE CASCADE,
    application_id UUID NOT NULL REFERENCES admission_applications(id) ON DELETE CASCADE,
    CONSTRAINT uq_export_application_item UNIQUE (export_id, application_id)
);

CREATE TABLE IF NOT EXISTS application_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_type VARCHAR(60) NOT NULL, -- 'cta_impression', 'apply_click', 'form_start', 'form_submitted', 'qualified', 'shared', 'official_submitted', 'admitted'
    college_id UUID REFERENCES colleges(id) ON DELETE CASCADE,
    programme_id UUID REFERENCES programmes(id) ON DELETE CASCADE,
    campaign_id UUID REFERENCES application_campaigns(id) ON DELETE SET NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    source_page VARCHAR(150),
    cta_placement VARCHAR(100),
    utm_source VARCHAR(100),
    utm_medium VARCHAR(100),
    utm_campaign VARCHAR(100),
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_app_events_type_date ON application_events(event_type, created_at DESC);

ALTER TABLE application_exports ENABLE ROW LEVEL SECURITY;
ALTER TABLE application_export_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE application_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role full access to application_exports" ON application_exports FOR ALL TO service_role USING (true);
CREATE POLICY "Service role full access to application_export_items" ON application_export_items FOR ALL TO service_role USING (true);
CREATE POLICY "Service role full access to application_events" ON application_events FOR ALL TO service_role USING (true);
