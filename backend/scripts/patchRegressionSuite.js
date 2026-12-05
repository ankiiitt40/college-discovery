const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'runSecurityRegressionTests.js');
let s = fs.readFileSync(filePath, 'utf8');

const additionalTests = `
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
  assert(adminAuth.includes('options.requireMfa ?? isProd'), 'Must enable MFA by default in production');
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
  const thenMatches = cmsSvc.match(/\\.then\\(/g);
  assert(!thenMatches || thenMatches.length === 0, 'adminCmsService must have zero .then() async fire-and-forget calls');
  assert(cmsSvc.includes('export async function saveCollege'), 'saveCollege must be async');
  assert(cmsSvc.includes('export async function saveProgramme'), 'saveProgramme must be async');
});
`;

s = s.replace("console.log(`\\nSummary: ${passed} passed, ${failed} failed.`);", additionalTests + "\nconsole.log(`\\nSummary: ${passed} passed, ${failed} failed.`);");
fs.writeFileSync(filePath, s, 'utf8');
console.log('Successfully updated regression tests suite');
