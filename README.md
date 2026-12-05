# TTP Standalone College Discovery & Admissions Portal

A high-performance, unbiased MBA college discovery engine and lead management portal built specifically for **The Top Percentile (TTP)** — focusing on Maharashtra MBA CET, CAT, and DTE CAP admissions.

---

## 🏛️ Monorepo Architecture

```text
COLLEGE DISCOVERY/
│
├── backend/                  # Server-only business logic, services & database
│   ├── services/             # Dynamic CMS, cutoff analytics & lead management
│   ├── lib/                  # Privileged server-only Supabase clients
│   ├── shared/               # Shared TypeScript types, contracts & schemas
│   └── supabase/             # PostgreSQL migrations (0001_initial_schema.sql) & seed data
│
├── frontend/                 # Next.js 14 App Router, UI components & API Route Handlers
│   ├── src/                  # App routes (/colleges, /admin, /open-applications, /cap-admissions)
│   ├── public/               # Static assets & icons
│   ├── .next/                # Optimized production build artifacts
│   ├── node_modules/         # Isolated dependencies
│   ├── .env.local            # Local environment secrets (excluded from Git)
│   ├── .env.example          # Environment variable template
│   ├── next.config.js        # Next.js configuration
│   ├── package.json          # Frontend dependencies & Next.js scripts
│   ├── package-lock.json     # Deterministic dependency lockfile
│   ├── postcss.config.js     # PostCSS setup
│   ├── tailwind.config.js    # Tailwind CSS & 3D card perspective extensions
│   └── tsconfig.json         # TypeScript compiler options & `@backend/*`, `@shared/*` aliases
│
├── .gitignore                # Excludes secrets, build outputs & node_modules
├── package.json              # Monorepo workspace coordinator (delegates to frontend)
└── README.md                 # Project documentation
```

---

## 🚀 Getting Started

### 1. Prerequisites
- Node.js 18.17+ or Node.js 20+
- npm 9+ or pnpm 8+

### 2. Environment Configuration
Copy `.env.example` in `frontend/` to `frontend/.env.local` and add your Supabase credentials:
```bash
cp frontend/.env.example frontend/.env.local
```

Required keys:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

### 3. Database Migration
Run the initial SQL migration inside your Supabase project's SQL Editor:
1. `backend/supabase/migrations/0001_initial_schema.sql` (Creates 9 normalized tables with RLS and triggers)
2. `backend/supabase/seed.sql` (Seeds 5 benchmark institutions: JBIMS, SIMSREE, Welingkar, Dalmia, PUMBA)

### 4. Running the Application
From the repository root:
```bash
# Start development server
npm run dev

# Or build and run production server
npm run build
npm run start
```
The application will be live at `http://localhost:3000`.

---

## ☁️ Vercel Deployment Settings

- **Framework Preset:** Next.js
- **Root Directory:** `frontend` (or set Root Build Command to `npm run build`)
- **Node.js Version:** 20.x
- **Environment Variables:** Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` in Vercel Project Settings.
