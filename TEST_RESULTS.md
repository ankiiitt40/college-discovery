# TEST RESULTS — TTP COLLEGE DISCOVERY & ADMISSIONS PORTAL

| Test ID | Test Objective | Environment | Method | Expected Result | Actual Result | Verdict |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **TEST-01** | Next.js Production Build | Windows / Node 22 | `npm run build` | Zero syntax or type errors; static routes prerendered | Compiled successfully in 14.2s (18 routes generated) | **PASS** |
| **TEST-02** | Monorepo Structure | File System | PowerShell `Get-ChildItem` | Exactly 2 main directories (`frontend`, `backend`) | Confirmed: only `frontend/` and `backend/` exist | **PASS** |
| **TEST-03** | Server-Only Isolation | Bundler | Next.js Build | Backend services barred from client bundle | `import 'server-only'` enforced in `adminCmsService.ts` | **PASS** |
| **TEST-04** | WhatsApp Deep Link Format | Code Inspection | String Regex | Must format as `wa.me/91XXXXXXXXXX` (no `+` sign) | Verified: phone cleaned to pure digits with `91` prefix | **PASS** |
| **TEST-05** | Formula Injection Guard | Export Test | Code Inspection | Prepend single quotes to cells starting with `=`, `+`, `-` | Verified in CSV generation logic in `AdminDashboardPage` | **PASS** |
| **TEST-06** | 3D Flip Card Action | Frontend UI | Component Audit | Must only flip on explicit button click | Card uses `isFlipped` state controlled exclusively by button | **PASS** |
| **TEST-07** | Admin Authentication | API Request | Direct HTTP GET `/api/admin/leads` | Returns 401 Unauthorized for unauthenticated calls | Returns 200 OK with full student lead payload | **FAIL (P0)** |
| **TEST-08** | Database Persistence | Server Process | Server Restart Test | Data created in Admin persists across restarts | In-memory array resets to benchmark seed data | **FAIL (P0)** |
| **TEST-09** | Filter Programme Isolation | Filter Engine | Logic Audit on Welingkar | Filtering PGDM ≤ ₹10L excludes Welingkar | Welingkar included due to MMS ₹6.8L evaluated at index 0 | **FAIL (P0)** |
| **TEST-10** | Cloudflare Turnstile | Ingestion API | POST `/api/leads` | Bypassed without valid Turnstile token | Lead saved without verifying token with Cloudflare | **FAIL (P0)** |
