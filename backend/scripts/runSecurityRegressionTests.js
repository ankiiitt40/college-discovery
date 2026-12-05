const fs = require('fs');
const path = require('path');
const assert = require('assert');

const rootDir = path.resolve(__dirname, '../..');

function read(relPath) {
  return fs.readFileSync(path.join(rootDir, relPath), 'utf8');
}

function getAllFiles(dir, exts, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.next' || entry.name === '.git') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) getAllFiles(full, exts, out);
    else if (exts.some((e) => entry.name.endsWith(e))) out.push(full);
  }
  return out;
}

console.log('=== TTP SECURITY & FUNCTIONAL REGRESSION SUITE (AUDIT 3 VERIFIED) ===\n');
let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`PASS: ${name}`);
    passed++;
  } catch (err) {
    console.error(`FAIL: ${name} -> ${err.message}`);
    failed++;
  }
}

test('FIX 01: Zero hardcoded JWTs, fallback passwords, or dev secrets in source', () => {
  const files = [
    ...getAllFiles(path.join(rootDir, 'backend'), ['.js', '.ts']),
    ...getAllFiles(path.join(rootDir, 'frontend/src'), ['.ts', '.tsx']),
  ];
  const forbidden = [
    /eyJhbGciOi/,
    /SuperAdmin@2025!/,
    /Admin@11072004/,
    /Student@2025!/,
    /ttp-admin-secret-dev-2025/,
  ];
  for (const file of files) {
    if (file.endsWith('runSecurityRegressionTests.js')) continue;
    const content = fs.readFileSync(file, 'utf8');
    for (const pat of forbidden) {
      assert(!pat.test(content), `Forbidden literal ${pat} found in ${file}`);
    }
  }
  const setPass = read('backend/scripts/setAdminPassword.js');
  assert(!setPass.includes('${defaultPassword}'), 'setAdminPassword.js must not log password');
});

test('FIX 02: All /api/admin/* route handlers use centralized requireAdmin guard', () => {
  const adminRoutes = getAllFiles(path.join(rootDir, 'frontend/src/app/api/admin'), ['route.ts']);
  assert(adminRoutes.length >= 8, 'Expected at least 8 admin route files');
  for (const routeFile of adminRoutes) {
    const content = fs.readFileSync(routeFile, 'utf8');
    assert(content.includes('requireAdmin('), `Missing requireAdmin() in ${routeFile}`);
  }
});

test('FIX 03: Middleware validates session against Supabase /auth/v1/user (no length-only bypass)', () => {
  const mw = read('frontend/src/middleware.ts');
  assert(mw.includes('/auth/v1/user'), 'Middleware must validate token via Supabase Auth');
  assert(!mw.includes('length > 10') && !mw.includes('length > 20'), 'Middleware must not use length check');
});

test('FIX 04: User management enforces student-first, target-role checks, and final Super Admin protection', () => {
  const usersRoute = read('frontend/src/app/api/admin/users/route.ts');
  assert(usersRoute.includes('countActiveSuperAdmins'), 'Must protect final active Super Admin');
  assert(usersRoute.includes('getTargetEffectiveRole'), 'Must check target existing role');
  assert(usersRoute.includes('inviteUserByEmail'), 'create_user must use inviteUserByEmail');
  assert(!usersRoute.includes('email_confirm: true'), 'create_user must not bypass email verification');
});

test('FIX 05: Public signup removes email_confirm: true bypass and enforces email verification', () => {
  const unified = read('frontend/src/app/api/auth/unified/route.ts');
  assert(!unified.includes('email_confirm: true'), 'unified/route.ts must not auto-confirm email');
  assert(unified.includes('email_confirmed_at'), 'login must check email_confirmed_at');
});

test('FIX 06: Auth client isolated from privileged DB client and authService fails closed', () => {
  const sc = read('backend/lib/supabase/serverClient.ts');
  assert(sc.includes('createRequestAuthClient'), 'Must export createRequestAuthClient');
  assert(!sc.includes('let privilegedClient'), 'Must not share singleton privilegedClient');
  const authSvc = read('backend/services/authService.ts');
  assert(authSvc.includes('if (profileError)'), 'Must fail closed on profileError');
  assert(authSvc.includes('FATAL_AUDIT_LOG_FAILURE'), 'logPlatformAudit must inspect error return');
});

test('FIX 07 & 08: CAP Simulator uses relational DB fields (Not Available fallback) and cutoffEngine filters is_verified=true', () => {
  const cap = read('frontend/src/app/tools/cap-option-form/page.tsx');
  assert(!cap.includes('totalFees: 610000'), 'Must not hardcode JBIMS fees');
  assert(!cap.includes('avgCtc: 28.02'), 'Must not hardcode JBIMS CTC');
  assert(cap.includes('Not Available'), 'Must display Not Available when metric is missing');
  const engine = read('backend/services/cutoffEngine.ts');
  assert(engine.includes(".eq('is_verified', true)"), 'cutoffEngine must filter is_verified = true');
});

test('FIX 09: Import route forces is_verified=false on upload and provides authenticated PATCH verification', () => {
  const imp = read('frontend/src/app/api/admin/import/route.ts');
  assert(imp.includes('is_verified: false'), 'Import must default to unverified');
  assert(imp.includes('export async function PATCH'), 'Must provide separate verification PATCH handler');
});

test('FIX 10: Real shortlist sharing persists hashed tokens and shared page fetches from API (no sampleList)', () => {
  const dash = read('frontend/src/app/dashboard/shortlist/page.tsx');
  assert(!dash.includes('Math.random'), 'Must not use Math.random');
  assert(dash.includes('/api/student/shortlist/share'), 'Must call server share API');
  const shared = read('frontend/src/app/shortlist/shared/page.tsx');
  assert(!shared.includes('sampleList'), 'Must not render hardcoded sampleList');
  assert(shared.includes('/api/shortlist/shared'), 'Must fetch from /api/shortlist/shared');
});

test('FIX 11: Media Library uploads to Supabase Storage, validates magic bytes & prohibits SVGs', () => {
  const mediaPage = read('frontend/src/app/admin/media/page.tsx');
  assert(!mediaPage.includes("setTimeout(() => setUploadStatus(''), 3000)"), 'Must not use fake upload timer');
  assert(mediaPage.includes('/api/admin/media'), 'Must call /api/admin/media');
  const mediaApi = read('frontend/src/app/api/admin/media/route.ts');
  assert(mediaApi.includes('validateFileMagicBytes'), 'Must validate magic byte signatures');
  assert(!mediaApi.includes('image/svg+xml'), 'Must prohibit SVG uploads');
});

test('FIX 12: CMS route implements versioning, drafts, rollback, concurrency check, and cache revalidation', () => {
  const cms = read('frontend/src/app/api/admin/cms/route.ts');
  assert(cms.includes('cms_versions'), 'Must persist cms_versions');
  assert(cms.includes("action === 'rollback'"), 'Must support rollback');
  assert(cms.includes('revalidatePath'), 'Must revalidate Next.js cache on publish');
});

test('AUDIT-3 P0-01: Migration 0005 safely alters existing cms_versions without schema conflict', () => {
  const m5 = read('backend/supabase/migrations/0005_security_and_verification_hardening.sql');
  assert(!m5.includes('CREATE TABLE IF NOT EXISTS cms_versions'), 'Migration 0005 must NOT use CREATE TABLE IF NOT EXISTS cms_versions');
  assert(m5.includes('ALTER TABLE cms_versions'), 'Migration 0005 must use ALTER TABLE cms_versions');
  assert(m5.includes('ALTER TABLE cms_versions ALTER COLUMN page_id DROP NOT NULL'), 'Must reconcile page_id constraint');
  assert(m5.includes('trg_protect_final_super_admin'), 'Must include transactional Super Admin trigger');
  assert(m5.includes('trg_protect_user_profile_security'), 'Must protect user_profiles sensitive columns');
});

test('AUDIT-3 P0-03 & P0-04: OAuth callback uses request client, open-redirect protection & MFA endpoints exist', () => {
  const oauth = read('frontend/src/app/api/auth/callback/route.ts');
  assert(oauth.includes('createRequestAuthClient()'), 'OAuth must use request-scoped auth client');
  assert(!oauth.includes('getPrivilegedServerSupabase().auth.exchangeCodeForSession'), 'OAuth must not use privileged client for code exchange');
  assert(oauth.includes('getSanitizedRedirectUrl'), 'Must sanitize redirect URL');
  assert(fs.existsSync(path.join(rootDir, 'frontend/src/app/auth/callback/page.tsx')), '/auth/callback route page must exist');
  assert(fs.existsSync(path.join(rootDir, 'frontend/src/app/api/auth/mfa/route.ts')), '/api/auth/mfa route must exist');
  assert(fs.existsSync(path.join(rootDir, 'frontend/src/app/api/auth/refresh/route.ts')), '/api/auth/refresh route must exist');
});

test('AUDIT-3 P1-04: adminCmsService has zero unchecked .then() mutations', () => {
  const cmsSvc = read('backend/services/adminCmsService.ts');
  const matches = cmsSvc.match(/\.then\(\s*\)/g);
  assert(!matches || matches.length === 0, 'adminCmsService must have zero uninspected .then() calls');
});


test('AUDIT-4 FIX 01 & 02: StorageService enforces public/private bucket separation, deduplication & signed URLs', () => {
  assert(fs.existsSync(path.join(rootDir, 'frontend/src/lib/storageService.ts')), 'StorageService must exist');
  const storageSvc = read('frontend/src/lib/storageService.ts');
  assert(storageSvc.includes('ttp-public-media'), 'Must define ttp-public-media');
  assert(storageSvc.includes('ttp-private-media'), 'Must define ttp-private-media');
  assert(storageSvc.includes('createSignedUrl'), 'Must implement createSignedUrl');
  assert(storageSvc.includes('stripExifMetadata'), 'Must implement low-cost in-memory EXIF stripping');
  
  const mediaRoute = read('frontend/src/app/api/admin/media/route.ts');
  assert(mediaRoute.includes('StorageService.BUCKET_PRIVATE'), 'Must route private uploads to private bucket');
  assert(mediaRoute.includes('StorageService.createSignedUrl'), 'Must issue signed URLs for private assets');
});

test('AUDIT-4 FIX 03: Migration 0005 enforces atomic Super Admin protection against demotion, deletion and suspension', () => {
  const m5 = read('backend/supabase/migrations/0005_security_and_verification_hardening.sql');
  assert(m5.includes('check_final_super_admin_protection'), 'Must define check_final_super_admin_protection trigger');
  assert(m5.includes('check_final_super_admin_profile_protection'), 'Must define suspension trigger on user_profiles');
  assert(m5.includes('trg_protect_final_super_admin_profile'), 'Must attach trigger to user_profiles');
  assert(m5.includes("NEW.role <> 'super_admin'"), 'Must prevent role demotion of final super admin');
});

test('AUDIT-4 FIX 04: Production MFA enforcement and MfaVerificationModal UI component', () => {
  const adminAuth = read('frontend/src/lib/adminAuth.ts');
  assert(adminAuth.includes('isProd ? true'), 'Must enable MFA strictly in production');
  assert(adminAuth.includes('mfaRequired: true'), 'Must return mfaRequired: true when MFA check fails');
  assert(adminAuth.includes('requireRecentAuthMinutes'), 'Must verify recent auth minutes');
  assert(fs.existsSync(path.join(rootDir, 'frontend/src/components/MfaVerificationModal.tsx')), 'MfaVerificationModal must exist');
  const modal = read('frontend/src/components/MfaVerificationModal.tsx');
  assert(modal.includes('/api/auth/mfa'), 'Modal must interact with MFA API endpoints');
});

test('AUDIT-4 FIX 05 & 06: authFetch session refresh interceptor and SSR PKCE callback handling', () => {
  assert(fs.existsSync(path.join(rootDir, 'frontend/src/lib/authFetch.ts')), 'authFetch utility must exist');
  const af = read('frontend/src/lib/authFetch.ts');
  assert(af.includes('/api/auth/refresh'), 'authFetch must call refresh endpoint on 401');
  assert(af.includes('isRefreshing'), 'authFetch must queue concurrent requests during refresh');
  
  const callbackRoute = read('frontend/src/app/api/auth/callback/route.ts');
  assert(callbackRoute.includes('email_confirmed_at'), 'Callback must check email verification');
  assert(callbackRoute.includes('httpOnly: true'), 'Callback must set HTTP-only cookie');
});

test('AUDIT-4 FIX 07 & 08: CMS non-destructive migration backfill and adminCmsService synchronous writes', () => {
  const m5 = read('backend/supabase/migrations/0005_security_and_verification_hardening.sql');
  assert(m5.includes('UPDATE cms_versions'), 'Migration 0005 must backfill content');
  assert(!m5.includes("content JSONB NOT NULL DEFAULT '{}'"), 'Migration 0005 must not overwrite existing content with empty default before backfill');
  
  const cmsSvc = read('backend/services/adminCmsService.ts');
  const thenMatches = cmsSvc.match(/\.then\(/g);
  assert(!thenMatches || thenMatches.length === 0, 'adminCmsService must have zero .then() async fire-and-forget calls');
  assert(cmsSvc.includes('export async function saveCollege'), 'saveCollege must be async');
  assert(cmsSvc.includes('export async function saveProgramme'), 'saveProgramme must be async');
});


test('AUDIT-5 P0-01: Packaging sanitization excludes node_modules, .next, and sensitive .env files', () => {
  const zipPath = path.join(rootDir, 'ttp-clean-repository-export.zip');
  assert(fs.existsSync(zipPath), 'ttp-clean-repository-export.zip must exist');
  const sizeMb = fs.statSync(zipPath).size / (1024 * 1024);
  assert(sizeMb < 5.0, `ZIP size must be lightweight (< 5MB), actual: ${sizeMb.toFixed(2)}MB`);
  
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

console.log(`\nSummary: ${passed} passed, ${failed} failed.`);
if (failed > 0) process.exit(1);
