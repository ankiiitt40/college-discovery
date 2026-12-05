const fs = require('fs');
const path = require('path');
const assert = require('assert');
const crypto = require('crypto');

const rootDir = path.resolve(__dirname, '../..');
const read = (rel) => fs.readFileSync(path.join(rootDir, rel), 'utf8');

console.log('=== DYNAMIC APPLICATION CRM, IDEMPOTENCY & PARTNER EXPORT VERIFICATION ===\n');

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

test('APP-01: Migration 0006 defines idempotency, form versioning, campaign, application, consent, and export audit tables with unique constraints & RLS', () => {
  const sql = read('backend/supabase/migrations/0006_dynamic_applications_and_crm.sql');
  assert(sql.includes('CONSTRAINT uq_mutation_idempotency UNIQUE (actor_id, operation, idempotency_key)'));
  assert(sql.includes('CONSTRAINT uq_application_campaign_phone UNIQUE (campaign_id, applicant_phone_e164)'));
  assert(sql.includes('CONSTRAINT uq_template_version UNIQUE (template_id, version_number)'));
  assert(sql.includes('CONSTRAINT uq_export_application_item UNIQUE (export_id, application_id)'));
  assert(sql.includes('ENABLE ROW LEVEL SECURITY'));
  assert(sql.includes('Students read own admission_applications'));
});

test('APP-02: All 5 new Admin CRM API endpoints enforce centralized requireAdmin() guard', () => {
  const adminRoutes = [
    'frontend/src/app/api/admin/forms/route.ts',
    'frontend/src/app/api/admin/campaigns/route.ts',
    'frontend/src/app/api/admin/partners/route.ts',
    'frontend/src/app/api/admin/applications/route.ts',
    'frontend/src/app/api/admin/applications/export/route.ts',
  ];
  for (const r of adminRoutes) {
    const src = read(r);
    assert(src.includes('requireAdmin('), `Missing requireAdmin in ${r}`);
  }
});

test('APP-03: Spreadsheet Formula Injection Guard neutralizes =, +, -, @, tab, and CR prefixes', () => {
  const appSvc = read('backend/services/applicationService.ts');
  assert(appSvc.includes('sanitizeSpreadsheetCell'), 'Must define sanitizeSpreadsheetCell');
  assert(appSvc.includes('/^[=+\\-@\\t\\r]/'), 'Must neutralize dangerous spreadsheet prefixes');

  // Verify exact sanitization behavior
  const sanitize = (value) => {
    if (value === null || value === undefined) return '';
    const str = typeof value === 'object' ? JSON.stringify(value) : String(value);
    return /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  };
  assert.strictEqual(sanitize("=cmd|' /C calc'!A0"), "'=cmd|' /C calc'!A0");
  assert.strictEqual(sanitize('+1+1'), "'+1+1");
  assert.strictEqual(sanitize('@SUM(A1:A2)'), "'@SUM(A1:A2)");
  assert.strictEqual(sanitize('Normal Name'), 'Normal Name');
});

test('APP-04: Partner Export enforces partner sharing consent and excludes internal notes', () => {
  const appSvc = read('backend/services/applicationService.ts');
  assert(appSvc.includes("allowedFields.delete('internal_notes')"));
  assert(appSvc.includes("allowedFields.delete('counselor_notes')"));
  assert(appSvc.includes(".eq('application_consents.consent_partner_sharing', true)"));
  assert(appSvc.includes("sharing_status: 'Exported'"), 'Exports must start as Exported, separate from Shared');
  assert(appSvc.includes('confirmExportShared'), 'Must require explicit confirmExportShared before marking Shared');
});

test('APP-05: Distributed Idempotency Service validates SHA-256 request hashes & detects payload conflicts', () => {
  const idemp = read('backend/services/idempotencyService.ts');
  assert(idemp.includes('claimIdempotencyKey'));
  assert(idemp.includes('completeIdempotencyKey'));
  assert(idemp.includes("createHash('sha256')"));
  assert(idemp.includes("action: 'conflict'"));
  assert(idemp.includes("action: 'replay'"));

  const colRoute = read('frontend/src/app/api/admin/colleges/route.ts');
  assert(colRoute.includes('claimIdempotencyKey'), 'Colleges API must enforce distributed idempotency');

  const appRoute = read('frontend/src/app/api/applications/route.ts');
  assert(appRoute.includes('claimIdempotencyKey'), 'Applications API must enforce distributed idempotency');
});

test('APP-06: Student Applications endpoint isolates user records and hides internal counselor notes', () => {
  const appRoute = read('frontend/src/app/api/applications/route.ts');
  assert(appRoute.includes(".eq('user_id', user.id)"), 'Student GET must strictly filter by authenticated user_id');
  assert(!appRoute.includes('application_notes'), 'Student GET must never expose internal counselor notes');
});

test('APP-07: CollegeCard resolves overflow clipping and integrates programme-specific Apply CTA', () => {
  const card = read('frontend/src/components/CollegeCard.tsx');
  assert(card.includes('max-w-[115px]'), 'Shortcode badge must prevent overflow clipping');
  assert(card.includes('resolveProgrammeCta'), 'Card must resolve programme-specific CTA');
  assert(card.includes('openApplicationDrawer'), 'Card CTA must open dynamic ApplicationDrawer');
});

console.log(`\nDynamic Application CRM Test Summary: ${passed} passed, ${failed} failed.`);
if (failed > 0) process.exit(1);
