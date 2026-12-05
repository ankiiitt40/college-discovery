-- ============================================================================
-- Migration: 0002_security_and_governance.sql
-- Addresses:
-- 1. Server-controlled role-based access control (app_metadata / admin_roles)
-- 2. Partner-specific granular consent history & withdrawal tracking
-- 3. Dedicated atomic PostgreSQL sliding-window rate limiting table and function
-- 4. Partner export access audit logging
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. ADMIN USER ROLES TABLE (Server-Controlled Authorisation)
-- ----------------------------------------------------------------------------
CREATE TYPE app_role_type AS ENUM ('super_admin', 'admin', 'counselor');

CREATE TABLE IF NOT EXISTS admin_user_roles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL UNIQUE, -- References auth.users(id)
    role app_role_type NOT NULL DEFAULT 'counselor',
    assigned_by UUID,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE admin_user_roles ENABLE ROW LEVEL SECURITY;

-- Only service_role can read or update admin_user_roles directly
CREATE POLICY "Service role full access to admin_user_roles" ON admin_user_roles
    FOR ALL TO service_role USING (true);

-- ----------------------------------------------------------------------------
-- 2. PARTNER-SPECIFIC CONSENT RECORDS & WITHDRAWAL HISTORY
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS lead_consents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
    college_id UUID NOT NULL REFERENCES colleges(id) ON DELETE RESTRICT,
    programme_id UUID NOT NULL REFERENCES programmes(id) ON DELETE RESTRICT,
    cycle_id UUID REFERENCES admission_cycles(id) ON DELETE SET NULL,
    consent_type VARCHAR(50) NOT NULL, -- 'ttp_guidance' or 'partner_college_sharing'
    is_granted BOOLEAN NOT NULL DEFAULT false,
    consent_version VARCHAR(20) NOT NULL DEFAULT 'v1.0',
    granted_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    withdrawn_at TIMESTAMPTZ,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_lead_consents_lookup 
ON lead_consents(student_id, college_id, programme_id, consent_type, is_granted);

ALTER TABLE lead_consents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role full access to lead_consents" ON lead_consents
    FOR ALL TO service_role USING (true);

-- ----------------------------------------------------------------------------
-- 3. PARTNER EXPORT AUDIT LOGS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS partner_export_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    exported_by UUID NOT NULL, -- references auth.users(id)
    college_id UUID NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
    programme_id UUID REFERENCES programmes(id) ON DELETE SET NULL,
    cycle_id UUID REFERENCES admission_cycles(id) ON DELETE SET NULL,
    record_count INT NOT NULL DEFAULT 0,
    export_format VARCHAR(20) NOT NULL DEFAULT 'csv',
    ip_address VARCHAR(45),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE partner_export_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role full access to partner_export_logs" ON partner_export_logs
    FOR ALL TO service_role USING (true);

-- ----------------------------------------------------------------------------
-- 4. ATOMIC POSTGRESQL RATE LIMITING
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS rate_limits (
    key VARCHAR(255) PRIMARY KEY,
    tokens INT NOT NULL,
    last_reset TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_last_reset ON rate_limits(last_reset);

-- Atomic PostgreSQL sliding token-bucket / window rate limiter
CREATE OR REPLACE FUNCTION check_and_consume_rate_limit(
    p_key VARCHAR(255),
    p_max_requests INT,
    p_window_seconds INT
)
RETURNS TABLE (allowed BOOLEAN, remaining INT) AS $$
DECLARE
    v_now TIMESTAMPTZ := timezone('utc'::text, now());
    v_window_interval INTERVAL := (p_window_seconds || ' seconds')::INTERVAL;
    v_row rate_limits%ROWTYPE;
BEGIN
    -- Atomic upsert with row-level lock
    INSERT INTO rate_limits (key, tokens, last_reset, created_at)
    VALUES (p_key, 1, v_now, v_now)
    ON CONFLICT (key) DO UPDATE
    SET 
        tokens = CASE 
            WHEN rate_limits.last_reset < (v_now - v_window_interval) THEN 1
            ELSE rate_limits.tokens + 1
        END,
        last_reset = CASE 
            WHEN rate_limits.last_reset < (v_now - v_window_interval) THEN v_now
            ELSE rate_limits.last_reset
        END
    RETURNING * INTO v_row;

    IF v_row.tokens <= p_max_requests THEN
        RETURN QUERY SELECT true, (p_max_requests - v_row.tokens);
    ELSE
        RETURN QUERY SELECT false, 0;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
