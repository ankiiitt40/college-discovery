const fs = require('fs');

let sql = fs.readFileSync('backend/supabase/migrations/0005_security_and_verification_hardening.sql', 'utf8');

const hardenedSuperAdminSection = `-- 5. TRANSACTION-SAFE FINAL SUPER ADMIN PROTECTION FUNCTION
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
EXECUTE FUNCTION check_final_super_admin_profile_protection();`;

const oldBlockRegex = /-- 5\. TRANSACTION-SAFE FINAL SUPER ADMIN PROTECTION FUNCTION[\s\S]*?EXECUTE FUNCTION check_final_super_admin_profile_protection\(\);/m;
if (!oldBlockRegex.test(sql)) {
  console.error('Failed to match old super admin trigger in migration SQL');
  process.exit(1);
}

sql = sql.replace(oldBlockRegex, hardenedSuperAdminSection);
fs.writeFileSync('backend/supabase/migrations/0005_security_and_verification_hardening.sql', sql, 'utf8');
console.log('Successfully hardened migration 0005 with pg_advisory_xact_lock');
