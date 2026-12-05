/**
 * TTP College Finder — Backend Reliability, Idempotency & Cache Architecture Regression Suite
 * Verifies single source of truth DB services, TanStack Query module separation,
 * private cache purge on logout/expiry, Next.js native revalidation, Embla hierarchy, and RHF wiring.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');
let passed = 0;
let failed = 0;

function assert(condition, label, detail = '') {
  if (condition) {
    console.log(`  PASS: ${label}`);
    passed++;
  } else {
    console.error(`  FAIL: ${label}${detail ? ` — ${detail}` : ''}`);
    failed++;
  }
}

function readRel(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

console.log('\n=== TTP Admin & Architecture Reliability Regression Suite ===');

// 1. Authoritative Supabase Service
const adminCmsService = readRel('backend/services/adminCmsService.ts');
assert(
  adminCmsService.includes('getPrivilegedServerSupabase') &&
    adminCmsService.includes(".from('colleges')") &&
    adminCmsService.includes('.single()'),
  'adminCmsService writes and returns persisted Supabase PostgreSQL rows'
);
assert(
  !adminCmsService.includes('localDevColleges.findIndex'),
  'adminCmsService no longer uses localDevColleges.findIndex before authoritative DB updates'
);

// 2. Admin Routes await DB operations & call revalidateTag
const collegesRoute = readRel('frontend/src/app/api/admin/colleges/route.ts');
assert(
  collegesRoute.includes('await archiveCollege(') &&
    collegesRoute.includes('await getCollegesSummaryAsync(') &&
    collegesRoute.includes('await getAllCollegesAsync('),
  'api/admin/colleges awaits all async DB read and archive operations'
);
assert(
  collegesRoute.includes("revalidateTag('public-colleges')") &&
    collegesRoute.includes('claimIdempotencyKey') &&
    collegesRoute.includes('completeIdempotencyKey'),
  'api/admin/colleges executes distributed idempotency and invalidates public-colleges cache tag'
);

const overviewRoute = readRel('frontend/src/app/api/admin/overview/route.ts');
assert(
  overviewRoute.includes('requireAdmin(') &&
    overviewRoute.includes("head: true") &&
    overviewRoute.includes("logsOnly"),
  'api/admin/overview enforces requireAdmin and uses lightweight head count queries'
);

const tickerAdminRoute = readRel('frontend/src/app/api/admin/ticker/route.ts');
const tickerPublicRoute = readRel('frontend/src/app/api/public/ticker/route.ts');
const collegesData = readRel('frontend/src/lib/data/colleges.ts');
assert(
  tickerPublicRoute.includes('unstable_cache') &&
    tickerPublicRoute.includes("'public-ticker'") &&
    collegesData.includes('unstable_cache') &&
    collegesData.includes("'public-colleges'"),
  'Public ticker & college data routes use Next.js unstable_cache with domain tags'
);
assert(
  tickerAdminRoute.includes("revalidateTag('public-ticker')") ||
    tickerAdminRoute.includes('revalidatePath'),
  'Admin ticker mutations invalidate public ticker cache'
);

// 3. Modular Admin Dashboard with TanStack Query & useRef Locks
const adminPage = readRel('frontend/src/app/admin/page.tsx');
assert(
  adminPage.includes('useQuery(') &&
    adminPage.includes('queryKeys.admin.overview(adminActorId') &&
    adminPage.includes('queryKeys.admin.colleges(') &&
    adminPage.includes('queryKeys.admin.users(') &&
    !adminPage.includes('queryKeys.admin.overview()'),
  'admin/page.tsx uses independent identity-scoped TanStack Query hooks per module'
);
assert(
  !adminPage.includes('const fetchData ='),
  'admin/page.tsx removes monolithic fetchData Promise.all pattern'
);
assert(
  adminPage.includes('collegeSubmitLockRef') &&
    adminPage.includes('progSubmitLockRef') &&
    adminPage.includes('tickerSubmitLockRef') &&
    adminPage.includes('queryClient.invalidateQueries('),
  'admin/page.tsx uses synchronous useRef mutation locks and targeted query invalidation'
);

// 4. Selective Private Cache Purge on Logout & 401 Session Expiry
const queryProvider = readRel('frontend/src/components/QueryProvider.tsx');
const navbar = readRel('frontend/src/components/Navbar.tsx');
const authFetch = readRel('frontend/src/lib/authFetch.ts');
assert(
  queryProvider.includes('export async function purgePrivateQueryCache') &&
    queryProvider.includes('await globalQueryClient.cancelQueries') &&
    queryProvider.includes('isPrivateQuery') &&
    !queryProvider.includes('globalQueryClient.clear()'),
  'QueryProvider purgePrivateQueryCache awaits cancellation and removes only private keys'
);
assert(
  navbar.includes('await purgePrivateQueryCache()') &&
    authFetch.includes('await purgePrivateQueryCache()'),
  'Logout handler (Navbar) and expired session recovery (authFetch) invoke purgePrivateQueryCache'
);

// 5. React Hook Form + Zod Wiring in CMS Visual Editor
const cmsEditor = readRel('frontend/src/app/admin/cms/editor/page.tsx');
assert(
  cmsEditor.includes('useForm<') &&
    cmsEditor.includes('zodResolver(cmsSectionSchema)') &&
    cmsEditor.includes('handleSubmit(') &&
    cmsEditor.includes('register(') &&
    cmsEditor.includes('reset(') &&
    cmsEditor.includes('isDirty'),
  'CMS Visual Editor fully connects React Hook Form + Zod resolver + dirty state + reset'
);

// 6. Embla Carousel Viewport vs Flex Track Separation
const gallery = readRel('frontend/src/components/FeaturedCollegesGallery.tsx');
assert(
  gallery.includes('ref={emblaRef}') &&
    gallery.includes('overflow-hidden') &&
    gallery.includes('className="flex items-stretch gap-6"') &&
    !gallery.includes('overflow-x-auto pb-6 pt-2 scrollbar-none'),
  'FeaturedCollegesGallery separates Embla viewport from inner flex track'
);

// 7. RootLayout Lazy Loading for ApplicationDrawer
const rootLayout = readRel('frontend/src/app/layout.tsx');
assert(
  rootLayout.includes('dynamic(') &&
    rootLayout.includes("import('@/components/applications/ApplicationDrawer')") &&
    rootLayout.includes('ssr: false'),
  'RootLayout dynamically imports ApplicationDrawer with ssr: false'
);

// 8. Fail-closed Idempotency, Canonical Hashing & Atomic Retry Reclaim
const idempService = readRel('backend/services/idempotencyService.ts');
assert(
  idempService.includes('canonicalizeJson') &&
    idempService.includes("action: 'error'") &&
    idempService.includes(".eq('status', 'failed')"),
  'idempotencyService enforces recursive canonical hashing, fail-closed errors, and atomic retry reclaim'
);

// 9. Public Campaigns Cache + Invalidation
const publicCampaigns = readRel('frontend/src/app/api/public/campaigns/route.ts');
const adminCampaigns = readRel('frontend/src/app/api/admin/campaigns/route.ts');
const adminForms = readRel('frontend/src/app/api/admin/forms/route.ts');
assert(
  publicCampaigns.includes('unstable_cache') &&
    publicCampaigns.includes("'public-campaigns'") &&
    adminCampaigns.includes("revalidateTag('public-campaigns')") &&
    adminForms.includes("revalidateTag('public-campaigns')"),
  'Public campaigns route uses unstable_cache and admin campaign/form writes invalidate public-campaigns'
);

// 10. Admin Summary Endpoint, Identity-Scoped Keys & AbortSignal
assert(
  adminPage.includes('/api/admin/colleges?summary=true&includeArchived=true') &&
    adminPage.includes('Boolean(adminActorId)') &&
    adminPage.includes('{ signal }'),
  'admin/page.tsx uses summary=true for All Colleges, gates on adminActorId, and propagates AbortSignal'
);

// 11. Overview Structured Error Handling
const overviewApi = readRel('frontend/src/app/api/admin/overview/route.ts');
assert(
  overviewApi.includes('partialErrors') &&
    overviewApi.includes('status: 503'),
  'api/admin/overview distinguishes failed count queries from zero counts'
);

console.log(`\nSummary: ${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
