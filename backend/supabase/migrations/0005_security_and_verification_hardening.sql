-- ============================================================================
-- Migration: 0005_security_and_verification_hardening.sql
-- Description:
-- 1. Enforce verified-only public reads on historical_cutoffs + verification metadata
-- 2. Remove broad public SELECT on shareable_shortlists; add token_hash & expires_at; restrict direct user writes
-- 3. Incremental upgrade for cms_versions (preserving records from 0003, safely altering columns, backfilling, and reconciling policies)
-- 4. Protect security-sensitive user_profiles columns (role, account_status) from direct client updates via RLS trigger & policy
-- 5. Add media_assets for Supabase Storage upload metadata persistence (reconciling public/published constraints)
-- ============================================================================

-- 1. HISTORICAL CUTOFFS VERIFICATION HARDENING
ALTER TABLE historical_cutoffs
  ALTER COLUMN is_verified SET DEFAULT false;

ALTER TABLE historical_cutoffs
  ADD COLUMN IF NOT EXISTS source_url TEXT,
  ADD COLUMN IF NOT EXISTS verified_by UUID REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS verification_notes TEXT;

DROP POLICY IF EXISTS "Public read historical cutoffs" ON historical_cutoffs;
DROP POLICY IF EXISTS "Public read verified historical cutoffs" ON historical_cutoffs;
CREATE POLICY "Public read verified historical cutoffs"
  ON historical_cutoffs FOR SELECT
  USING (is_verified = true);

-- 2. SHAREABLE SHORTLISTS PRIVACY & EXPIRATION HARDENING
ALTER TABLE shareable_shortlists
  ADD COLUMN IF NOT EXISTS token_hash VARCHAR(128) UNIQUE,
  ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ;

DROP POLICY IF EXISTS "Public read valid shareable shortlists" ON shareable_shortlists;
-- Direct public SELECT is completely dropped: public reads resolve strictly via server API (/api/shortlist/shared)
-- Direct client inserts/updates are restricted to ensure server-sanitized payload requirements
DROP POLICY IF EXISTS "Users manage own shareable shortlists" ON shareable_shortlists;
CREATE POLICY "Users read own shareable shortlists" ON shareable_shortlists
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- 3. INCREMENTAL CMS_VERSIONS SCHEMA RECONCILIATION (From Migration 0003)
-- If cms_versions already exists from 0003, alter it safely without destructive drops:
ALTER TABLE cms_versions
  ADD COLUMN IF NOT EXISTS page_slug VARCHAR(100),
  ADD COLUMN IF NOT EXISTS section_key VARCHAR(100),
  ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'draft',
  ADD COLUMN IF NOT EXISTS content JSONB, -- Added WITHOUT default '{}' initially to ensure COALESCE detects empty rows
  ADD COLUMN IF NOT EXISTS seo_title TEXT,
  ADD COLUMN IF NOT EXISTS seo_description TEXT,
  ADD COLUMN IF NOT EXISTS created_by_email TEXT;

-- Backfill page_slug and content faithfully from migration 0003 columns:
-- Explicitly checks for non-empty snapshot_data so historical versions are never overwritten by empty objects
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'cms_versions' AND column_name = 'page_id'
  ) THEN
    UPDATE cms_versions cv
    SET 
      page_slug = COALESCE(cv.page_slug, cp.slug, 'home'),
      section_key = COALESCE(cv.section_key, 'general'),
      content = CASE
        WHEN cv.snapshot_data IS NOT NULL AND cv.snapshot_data::text <> '{}' THEN cv.snapshot_data
        WHEN cv.content IS NOT NULL AND cv.content::text <> '{}' THEN cv.content
        ELSE COALESCE(cv.content, cv.snapshot_data, '{}'::jsonb)
      END
    FROM cms_pages cp
    WHERE cv.page_id = cp.id;

    -- Allow page_id and snapshot_data to be nullable for newer section-level versions
    ALTER TABLE cms_versions ALTER COLUMN page_id DROP NOT NULL;
    ALTER TABLE cms_versions ALTER COLUMN snapshot_data DROP NOT NULL;
  END IF;
END $$;

-- Set default values for any rows still missing content or slugs
UPDATE cms_versions SET page_slug = 'home' WHERE page_slug IS NULL;
UPDATE cms_versions SET section_key = 'general' WHERE section_key IS NULL;
UPDATE cms_versions SET content = '{}'::jsonb WHERE content IS NULL;
ALTER TABLE cms_versions ALTER COLUMN page_slug SET NOT NULL;
ALTER TABLE cms_versions ALTER COLUMN section_key SET NOT NULL;
ALTER TABLE cms_versions ALTER COLUMN content SET DEFAULT '{}'::jsonb;
ALTER TABLE cms_versions ALTER COLUMN content SET NOT NULL;

-- Safe index creation
DROP INDEX IF EXISTS idx_cms_versions_lookup;
CREATE INDEX idx_cms_versions_lookup ON cms_versions(page_slug, section_key, version_number DESC);

-- Reconcile policies on cms_versions
DROP POLICY IF EXISTS "Service role full access to cms_versions" ON cms_versions;
CREATE POLICY "Service role full access to cms_versions" ON cms_versions FOR ALL TO service_role USING (true);

-- 4. PROTECT USER_PROFILES SENSITIVE ATTRIBUTES (role, account_status)
-- Prevent authenticated users from modifying their own role or account_status via direct client Supabase calls
CREATE OR REPLACE FUNCTION protect_user_profile_security_columns()
RETURNS TRIGGER AS $$
BEGIN
  -- If invoked by service_role (e.g. backend server client), permit all modifications
  IF current_user = 'service_role' OR auth.role() = 'service_role' THEN
    RETURN NEW;
  END IF;

  -- If called by standard authenticated user, enforce that security attributes cannot be altered
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    RAISE EXCEPTION 'Unauthorized: Direct modification of user role is strictly prohibited.';
  END IF;

  IF NEW.account_status IS DISTINCT FROM OLD.account_status THEN
    RAISE EXCEPTION 'Unauthorized: Direct modification of account_status is strictly prohibited.';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_protect_user_profile_security ON user_profiles;
CREATE TRIGGER trg_protect_user_profile_security
BEFORE UPDATE ON user_profiles
FOR EACH ROW
EXECUTE FUNCTION protect_user_profile_security_columns();

-- 5. TRANSACTION-SAFE FINAL SUPER ADMIN PROTECTION FUNCTION
-- Uses PostgreSQL Transaction-level Exclusive Advisory Locking (pg_advisory_xact_lock)
-- to serialize concurrent administrative mutations and guarantee that at least one
-- active, non-suspended Super Admin exists at all times with zero race conditions.
CREATE OR REPLACE FUNCTION check_final_super_admin_protection()
RETURNS TRIGGER AS $$
DECLARE
  v_active_supers INT;
BEGIN
  -- If demoting, deactivating, or deleting a super_admin
  IF (TG_OP = 'UPDATE' AND OLD.role = 'super_admin' AND OLD.is_active = true AND (NEW.is_active = false OR NEW.role <> 'super_admin'))
     OR (TG_OP = 'DELETE' AND OLD.role = 'super_admin' AND OLD.is_active = true) THEN
    
    -- Acquire exclusive transaction lock on the Super Admin role domain (magic key: 987654321)
    PERFORM pg_advisory_xact_lock(987654321);

    SELECT COUNT(*) INTO v_active_supers
    FROM admin_user_roles aur
    JOIN user_profiles up ON up.id = aur.user_id
    WHERE aur.role = 'super_admin'
      AND aur.is_active = true
      AND aur.user_id <> OLD.user_id
      AND up.account_status <> 'suspended';

    IF v_active_supers < 1 THEN
      RAISE EXCEPTION 'Transaction aborted: Cannot revoke, demote, or delete the final active Super Administrator.';
    END IF;
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_protect_final_super_admin ON admin_user_roles;
CREATE TRIGGER trg_protect_final_super_admin
BEFORE UPDATE OR DELETE ON admin_user_roles
FOR EACH ROW
EXECUTE FUNCTION check_final_super_admin_protection();

-- 5b. SUSPENSION & DELETION GUARD FOR FINAL SUPER ADMIN ON USER_PROFILES
CREATE OR REPLACE FUNCTION check_final_super_admin_profile_protection()
RETURNS TRIGGER AS $$
DECLARE
  v_active_supers INT;
  v_is_super BOOLEAN;
BEGIN
  -- If suspending or deleting a user profile who is currently an active super_admin
  IF (TG_OP = 'UPDATE' AND OLD.account_status <> 'suspended' AND NEW.account_status = 'suspended')
     OR (TG_OP = 'DELETE') THEN
    
    -- Acquire exclusive transaction lock to serialize with concurrent role mutations
    PERFORM pg_advisory_xact_lock(987654321);

    SELECT EXISTS (
      SELECT 1 FROM admin_user_roles
      WHERE user_id = OLD.id AND role = 'super_admin' AND is_active = true
    ) INTO v_is_super;

    IF v_is_super THEN
      SELECT COUNT(*) INTO v_active_supers
      FROM admin_user_roles aur
      JOIN user_profiles up ON up.id = aur.user_id
      WHERE aur.role = 'super_admin'
        AND aur.is_active = true
        AND aur.user_id <> OLD.id
        AND up.account_status <> 'suspended';

      IF v_active_supers < 1 THEN
        RAISE EXCEPTION 'Transaction aborted: Cannot suspend or delete the final active Super Administrator.';
      END IF;
    END IF;
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_protect_final_super_admin_profile ON user_profiles;
CREATE TRIGGER trg_protect_final_super_admin_profile
BEFORE UPDATE OR DELETE ON user_profiles
FOR EACH ROW
EXECUTE FUNCTION check_final_super_admin_profile_protection();

-- 6. MEDIA LIBRARY ASSETS METADATA
CREATE TABLE IF NOT EXISTS media_assets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  category VARCHAR(50) NOT NULL DEFAULT 'campus',
  storage_path TEXT NOT NULL,
  public_url TEXT NOT NULL,
  mime_type VARCHAR(100),
  size_bytes BIGINT,
  associated_page VARCHAR(255) DEFAULT 'General',
  is_public BOOLEAN NOT NULL DEFAULT true,
  uploaded_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE media_assets ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public read media_assets" ON media_assets;
-- Only genuinely published public media (photos, logos) is publicly readable; internal/report assets require service_role
CREATE POLICY "Public read media_assets" ON media_assets FOR SELECT USING (is_public = true);
DROP POLICY IF EXISTS "Service role full access to media_assets" ON media_assets;
CREATE POLICY "Service role full access to media_assets" ON media_assets FOR ALL TO service_role USING (true);
