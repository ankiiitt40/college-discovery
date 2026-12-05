# REMEDIATION ROADMAP — TTP COLLEGE DISCOVERY & ADMISSIONS PORTAL

Following the comprehensive independent audit, this roadmap outlines the prioritised sequence of remediation required to reach the **90/100 production-ready launch threshold**.

---

### 🔴 Phase 1: Critical Launch Blockers (P0) — Immediate Priority
1. **Live Supabase Database Integration (`ISSUE-DB-01`):**
   - Provide production Supabase URL and service key in `frontend/.env.local`.
   - Wire `getPrivilegedServerSupabase()` directly into `adminCmsService.ts` to replace ephemeral in-memory variables (`collegesStore`, `leadsStore`).
   - Run the initial migration (`backend/supabase/migrations/0001_initial_schema.sql`) and verify ACID transactions.
2. **Admin API & Dashboard Authentication (`ISSUE-SEC-01`):**
   - Implement Next.js Edge Middleware or header authorization on `/admin` and `/api/admin/*`.
   - Restrict unauthorized public access and protect confidential student phone numbers and scores.
3. **Cross-Programme Filter Isolation (`ISSUE-BIZ-01`):**
   - Update `frontend/src/app/colleges/page.tsx` so that filtering by degree (e.g., PGDM) evaluates only that specific programme within the college object rather than falling back to `programmes[0]`.
4. **Cloudflare Turnstile Enforcement (`ISSUE-SEC-02`):**
   - Add the Turnstile widget to `LeadCaptureModal.tsx`.
   - Validate `cf-turnstile-response` on the server in `frontend/src/app/api/leads/route.ts` against Cloudflare's verify API.

---

### 🟠 Phase 2: Core Functional & Business Logic Defects (P1)
1. **Dynamic SEO Sitemap & Robots (`ISSUE-SEO-01`):**
   - Create `frontend/src/app/sitemap.ts` and `frontend/src/app/robots.ts` generating canonical URLs for all published colleges and programmes.
2. **Root Deployment Build Configuration (`ISSUE-DEP-01`):**
   - Configure root-level `package.json` scripts to build the monorepo cleanly on Vercel without manual directory configuration.
3. **Application Deadline Status Synchronization (`ISSUE-UX-01`):**
   - Automatically transition admission cycles to "Closed" when the current date passes `deadline`.

---

### 🟡 Phase 3: Operational Hardening & Private Staging Deployment (P2)
1. **Persistent Audit Trail (`ISSUE-AUD-01`):**
   - Store counselor and admin mutation logs directly in the `lead_activities` Supabase table.
2. **Automated End-to-End Regression Tests:**
   - Execute Playwright integration tests covering the complete student journey:
     *Discovery Search ➔ 3D Card Flip ➔ Lead Modal ➔ Consent Checkboxes ➔ Counselor Inbox.*
3. **Deploy Private Staging on Vercel:**
   - Deploy to a password-protected preview domain for interactive review by the TTP leadership team.

---

### 🟢 Production Readiness Verdict:
* **Current Score:** **58 / 100**
* **Launch Recommendation:** **NO-GO**
* **Remediation Estimate:** ~1-2 dedicated implementation cycles to clear P0/P1 blockers and reach the 90+ threshold.
