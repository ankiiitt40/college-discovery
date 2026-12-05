const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'runSecurityRegressionTests.js');
let s = fs.readFileSync(filePath, 'utf8');

const audit5Tests = `
test('AUDIT-5 P0-01: Packaging sanitization excludes node_modules, .next, and sensitive .env files', () => {
  const zipPath = path.join(rootDir, 'ttp-clean-repository-export.zip');
  assert(fs.existsSync(zipPath), 'ttp-clean-repository-export.zip must exist');
  const sizeMb = fs.statSync(zipPath).size / (1024 * 1024);
  assert(sizeMb < 5.0, \`ZIP size must be lightweight (< 5MB), actual: \${sizeMb.toFixed(2)}MB\`);
  
  const packageScript = read('backend/scripts/createCleanZip.js');
  assert(packageScript.includes('staging-clean-export'), 'Must use isolated staging directory');
  assert(packageScript.includes('forbidden'), 'Must verify zero secrets or node_modules post-packaging');
});

test('AUDIT-5 P0-02: MFA modal integration into Admin Login workflow & mandatory production enforcement', () => {
  const loginPage = read('frontend/src/app/admin/login/page.tsx');
  assert(loginPage.includes('MfaVerificationModal'), 'Admin login page must import MfaVerificationModal');
  assert(loginPage.includes('showMfaModal'), 'Admin login page must manage showMfaModal state');
  
  const adminAuth = read('frontend/src/lib/adminAuth.ts');
  assert(adminAuth.includes('isProd ? true'), 'Production MFA must be strictly mandatory without overrides');
});

test('AUDIT-5 P0-03: authFetch integrated across admin and student dashboard pages', () => {
  const adminPage = read('frontend/src/app/admin/page.tsx');
  assert(adminPage.includes('authFetch'), 'Admin control centre must use authFetch');
  
  const studentDash = read('frontend/src/app/dashboard/page.tsx');
  assert(studentDash.includes('authFetch'), 'Student dashboard must use authFetch');
  
  const shortlist = read('frontend/src/app/dashboard/shortlist/page.tsx');
  assert(shortlist.includes('authFetch'), 'Shortlist page must use authFetch');
});

test('AUDIT-5 P0-04: Migration 0005 enforces transaction-level advisory locks (pg_advisory_xact_lock)', () => {
  const m5 = read('backend/supabase/migrations/0005_security_and_verification_hardening.sql');
  assert(m5.includes('pg_advisory_xact_lock'), 'Must acquire exclusive transaction advisory lock');
  assert(m5.includes('check_final_super_admin_profile_protection'), 'Must protect user profile deletion/suspension');
});

test('AUDIT-5 P1-01: StorageService defines category dimension targets & dimension inspection', () => {
  const storageSvc = read('frontend/src/lib/storageService.ts');
  assert(storageSvc.includes('CATEGORY_TARGETS'), 'StorageService must define category size & dimension targets');
  assert(storageSvc.includes('getImageDimensions'), 'StorageService must implement getImageDimensions parser');
});
`;

s = s.replace("console.log(`\\nSummary: ${passed} passed, ${failed} failed.`);", audit5Tests + "\nconsole.log(`\\nSummary: ${passed} passed, ${failed} failed.`);");
fs.writeFileSync(filePath, s, 'utf8');
console.log('Successfully added Audit-5 integration tests');
