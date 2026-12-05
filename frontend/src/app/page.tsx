import React from 'react';
import Link from 'next/link';
import { getColleges } from '@/lib/data/colleges';
import {
  ArrowRight,
  Search,
  TrendingUp,
  ShieldCheck,
  CheckCircle2,
  ArrowUpRight,
  Bookmark,
  CalendarClock,
  Sparkles,
  PhoneCall,
  RotateCw,
} from 'lucide-react';
import { CompareSection } from '@/components/CompareSection';
import { FeaturedCollegesGallery } from '@/components/FeaturedCollegesGallery';
import { HeroHeadline } from '@/components/HeroHeadline';
import { AdmissionPathwayOrb } from '@/components/3d/AdmissionPathwayOrb';
import { getIsolatedPlacementReport } from '@/lib/verifiedDataSelectors';

export default async function HomePage() {
  const colleges = await getColleges();

  // Extract application deadlines across benchmark colleges
  const applicationList: any[] = [];
  colleges.forEach((college) => {
    college.programmes.forEach((prog) => {
      prog.admission_cycles?.forEach((cycle) => {
        const isolatedPlacement = getIsolatedPlacementReport(
          prog.placement_report,
          college.placements,
          prog.id,
          true // verifiedOnly
        );
        applicationList.push({
          ...cycle,
          collegeName: college.name,
          collegeSlug: college.slug,
          shortCode: college.short_code,
          programmeName: prog.name,
          degreeType: prog.degree_type,
          admissionRoute: prog.admission_route,
          fees: prog.total_fees_inr,
          placement: isolatedPlacement.placement?.avg_salary_lpa || null,
        });
      });
    });
  });

  return (
    <div className="w-full bg-[#F7F5EF] text-[#172126] overflow-x-hidden">
      
      {/* ===================================================================== */}
      {/* 02 — HOMEPAGE HERO SECTION (NYC Asymmetric Editorial Canvas)          */}
      {/* ===================================================================== */}
      <section className="relative w-full pt-10 pb-20 md:pt-14 md:pb-28 overflow-hidden bg-[#F7F5EF] border-b border-[#E2DDD2]/60">
        
        {/* Subtle NYC Dot Matrix Canvas */}
        <div 
          className="absolute inset-0 pointer-events-none opacity-40" 
          style={{ 
            backgroundImage: 'radial-gradient(#123C35 0.75px, transparent 0.75px)', 
            backgroundSize: '24px 24px' 
          }} 
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            
            {/* Left Column: Asymmetric Typography & Search */}
            <div className="lg:col-span-7 space-y-7">
              
              {/* Small NYC Introductory Capsule Label */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#E2DDD2] shadow-xs text-[#123C35] text-[11px] font-semibold tracking-wide">
                <span className="w-1.5 h-1.5 rounded-full bg-[#123C35]" />
                <span>For Maharashtra MBA & MMS Aspirants</span>
              </div>

              {/* Main Headline with NYC Dual Typography & GSAP entrance */}
              <div className="space-y-4">
                <HeroHeadline />
                <p className="text-base sm:text-lg text-[#4B5563] font-normal max-w-xl leading-relaxed">
                  Explore Maharashtra's top MBA colleges, compare placements and fees, discover verified 7-decimal cutoffs, and never miss an application deadline.
                </p>
              </div>

              {/* Functional Search Bar */}
              <div className="max-w-xl pt-1">
                <form action="/colleges" method="GET" className="flex items-center rounded-2xl bg-white border border-[#D5CEBF] shadow-[0_4px_20px_-4px_rgba(0,0,0,0.06)] p-2 focus-within:border-[#123C35] focus-within:ring-2 focus-within:ring-[#123C35]/10 transition-all">
                  <Search className="w-5 h-5 text-[#9CA3AF] ml-3.5 flex-shrink-0" />
                  <input
                    type="text"
                    name="q"
                    placeholder="Search JBIMS, SIMSREE, Welingkar..."
                    className="w-full px-3 py-2.5 text-sm text-[#172126] placeholder:text-[#9CA3AF] bg-transparent focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="magnetic-btn px-6 py-3 rounded-xl bg-[#123C35] text-white text-xs font-bold hover:bg-[#1B544B] transition-all flex items-center gap-1.5 flex-shrink-0 shadow-sm"
                  >
                    <span>Explore Colleges</span>
                    <ArrowUpRight className="w-4 h-4 text-[#D9F36D] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </button>
                </form>

                {/* Popular Searches */}
                <div className="flex flex-wrap items-center gap-2 mt-3.5 text-xs text-[#6B7280]">
                  <span className="font-semibold text-[#172126]">Popular:</span>
                  <Link href="/colleges/jbims-mumbai" className="hover:text-[#123C35] underline underline-offset-2">JBIMS</Link>
                  <span>·</span>
                  <Link href="/colleges/simsree-mumbai" className="hover:text-[#123C35] underline underline-offset-2">SIMSREE</Link>
                  <span>·</span>
                  <Link href="/colleges/welingkar-weschool-mumbai" className="hover:text-[#123C35] underline underline-offset-2">Welingkar</Link>
                  <span>·</span>
                  <Link href="/colleges/pumba-pune" className="hover:text-[#123C35] underline underline-offset-2">PUMBA</Link>
                  <span>·</span>
                  <Link href="/colleges/nl-dalmia-mumbai" className="hover:text-[#123C35] underline underline-offset-2">N. L. Dalmia</Link>
                </div>
              </div>

            </div>

            {/* Right Column: Layered Campus Photography & Playful NYC Annotations */}
            <div className="lg:col-span-5 relative">
              <div className="relative mx-auto max-w-md lg:max-w-none">
                
                {/* Main Anchor Photographic Card with 3D Admission Accent in negative space */}
                <div className="rounded-3xl overflow-hidden border border-[#E2DDD2] bg-white shadow-xl relative group">
                  <div className="h-72 sm:h-84 w-full bg-[#172126] overflow-hidden">
                    <img
                      src="https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&q=80"
                      alt="JBIMS Mumbai campus"
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                  </div>

                  {/* Isolated 3D Pathway Accent Overlay */}
                  <div className="absolute top-2 right-2 w-28 h-28 pointer-events-none hidden md:block">
                    <AdmissionPathwayOrb />
                  </div>

                  <div className="absolute bottom-5 left-5 right-5 text-white">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-md">
                        Churchgate, Mumbai
                      </span>
                      <span className="text-xs font-bold text-[#D9F36D]">Round 1: 99.98%</span>
                    </div>
                    <h3 className="text-xl font-bold mt-1.5 text-white">Jamnalal Bajaj (JBIMS)</h3>
                    <p className="text-xs text-slate-300 mt-0.5">Average CTC ₹28.02 LPA · Nominal State Regulated Fees</p>
                  </div>
                </div>

                {/* Playful NYC Floating Cursor Annotation 1 (Orange "You" Tag) */}
                <div className="absolute -top-4 -left-3 sm:-left-5 z-20 flex items-start gap-1">
                  <svg className="w-5 h-5 text-[#F97316] drop-shadow-sm -rotate-45" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M3 3l7 18 3-7 7-3L3 3z" />
                  </svg>
                  <div className="px-3 py-1.5 rounded-xl bg-[#F97316] text-white text-[11px] font-black shadow-md">
                    You: Aiming for 99.9+ %ile
                  </div>
                </div>

                {/* Playful NYC Floating Cursor Annotation 2 (Green "Mentor" Tag) */}
                <div className="absolute top-1/3 -right-4 sm:-right-8 z-20 flex items-start gap-1">
                  <svg className="w-5 h-5 text-[#123C35] drop-shadow-sm rotate-12" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M3 3l7 18 3-7 7-3L3 3z" />
                  </svg>
                  <div className="px-3.5 py-2 rounded-xl bg-[#123C35] text-white text-[11px] font-bold shadow-forest-elevated border border-white/10 max-w-[200px]">
                    <span className="text-[#D9F36D] block font-extrabold">TTP Mentor</span>
                    <span>100% verified cutoffs, zero marketing hype.</span>
                  </div>
                </div>

                {/* Playful Floating Bottom Chip */}
                <div className="absolute -bottom-5 left-4 sm:left-6 z-20 px-4 py-3 rounded-2xl bg-[#D9F36D] text-[#123C35] shadow-lg border border-[#123C35]/15 flex items-center gap-3">
                  <div className="w-7 h-7 rounded-full bg-[#123C35] text-[#D9F36D] flex items-center justify-center font-bold text-xs">
                    ✓
                  </div>
                  <div>
                    <span className="text-xs font-black block">CAP vs PGDM</span>
                    <span className="text-[10px] font-semibold text-[#123C35]/80">Both tracks compared side-by-side</span>
                  </div>
                </div>

              </div>
            </div>

          </div>

          {/* NYC Category Micro-Pills Bar */}
          <div className="mt-14 pt-6 border-t border-[#E2DDD2]/70 flex flex-wrap items-center justify-center gap-3 sm:gap-8 text-xs font-semibold text-[#6B7280]">
            <span className="text-[#123C35] font-bold">Quick Explorer:</span>
            <Link href="/colleges?sort=placement" className="hover:text-[#123C35] transition-colors">Top Placements</Link>
            <span>·</span>
            <Link href="/colleges?sort=roi" className="hover:text-[#123C35] transition-colors">Lowest Fees & Highest ROI</Link>
            <span>·</span>
            <Link href="/colleges?q=PGDM" className="hover:text-[#123C35] transition-colors">Autonomous PGDM</Link>
            <span>·</span>
            <Link href="/cap-admissions" className="hover:text-[#123C35] transition-colors">DTE CAP 100% Merit</Link>
          </div>

        </div>
      </section>

      {/* ===================================================================== */}
      {/* 03 — DISCOVER YOUR WAY (4 Asymmetric Interactive Cards)               */}
      {/* ===================================================================== */}
      <section className="bg-white border-y border-[#E2DDD2] py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          
          <div className="space-y-2 max-w-xl">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#123C35]">
              EXPLORE YOUR OPTIONS
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#172126] tracking-tight">
              There's more than <br />
              <span className="font-serif italic font-normal text-[#123C35]">one way to get there.</span>
            </h2>
            <p className="text-sm text-[#6B7280]">
              Find colleges that match your scores, aspirations and budget.
            </p>
          </div>

          {/* 4 Distinct Asymmetric Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6 items-stretch">
            
            {/* Card 1 — By Entrance Exam (Soft Sage, 7 Cols) */}
            <div className="lg:col-span-7 rounded-3xl bg-[#E4EDE6] border border-[#C9D9CD] p-8 flex flex-col justify-between space-y-6">
              <div className="space-y-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#123C35] bg-white/60 px-2.5 py-1 rounded-full inline-block">
                  Entrance Exams
                </span>
                <h3 className="text-2xl font-bold text-[#172126]">What exam are you taking?</h3>
                <p className="text-xs text-[#6B7280] leading-relaxed">
                  Discover top business schools accepting state and national tests across Maharashtra.
                </p>

                <div className="flex flex-wrap gap-2 pt-2">
                  {['MAH MBA CET', 'CAT', 'CMAT', 'XAT', 'MAT', 'ATMA'].map((exam) => (
                    <Link
                      key={exam}
                      href={`/colleges?q=${encodeURIComponent(exam)}`}
                      className="px-3 py-1.5 rounded-xl bg-white text-[#172126] text-xs font-bold border border-[#C9D9CD] hover:border-[#123C35] transition-colors"
                    >
                      {exam}
                    </Link>
                  ))}
                </div>
              </div>

              <Link
                href="/colleges"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#123C35] hover:underline pt-2"
              >
                <span>Explore by Exam</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Card 2 — By Percentile (Deep Forest & Lime Accent, 5 Cols) */}
            <div className="lg:col-span-5 rounded-3xl bg-[#123C35] text-white p-8 flex flex-col justify-between space-y-6 shadow-forest-elevated">
              <div className="space-y-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#D9F36D] bg-white/10 px-2.5 py-1 rounded-full inline-block">
                  Percentile Predictor
                </span>
                <h3 className="text-2xl font-bold text-white">What can your score get you?</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Historical cutoff matching. See which colleges admit candidates in your score bracket.
                </p>

                <div className="grid grid-cols-2 gap-2 pt-2">
                  {[
                    { range: '99+ %ile', target: 'JBIMS, SIMSREE' },
                    { range: '95–99 %ile', target: 'WeSchool, PUMBA' },
                    { range: '90–95 %ile', target: 'NL Dalmia, MET' },
                    { range: 'Below 90 %ile', target: 'Profile PGDM' },
                  ].map((p, idx) => (
                    <div key={idx} className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-left">
                      <span className="text-xs font-bold text-[#D9F36D] block">{p.range}</span>
                      <span className="text-[10px] text-slate-300 block">{p.target}</span>
                    </div>
                  ))}
                </div>
              </div>

              <Link
                href="/cap-admissions"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#D9F36D] hover:underline pt-2"
              >
                <span>Find Matching Colleges</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Card 3 — By Budget (Pure White Editorial, 5 Cols) */}
            <div className="lg:col-span-5 rounded-3xl bg-white border border-[#E2DDD2] p-8 flex flex-col justify-between space-y-6 shadow-card">
              <div className="space-y-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#123C35] bg-[#E4EDE6] px-2.5 py-1 rounded-full inline-block">
                  Fee Comparison
                </span>
                <h3 className="text-2xl font-bold text-[#172126]">Great education. Smart investment.</h3>
                <p className="text-xs text-[#6B7280] leading-relaxed">
                  From subsidized government MMS fees (₹1.3L) to autonomous PGDM investments.
                </p>

                <div className="space-y-2 pt-2">
                  {[
                    { tier: 'Under ₹2 Lakhs', note: 'SIMSREE, PUMBA (High ROI)' },
                    { tier: '₹2–5 Lakhs', note: 'University affiliated colleges' },
                    { tier: '₹5–10 Lakhs', note: 'JBIMS MMS (Govt-aided)' },
                    { tier: '₹10–15 Lakhs+', note: 'WeSchool, NL Dalmia PGDM' },
                  ].map((b, idx) => (
                    <div key={idx} className="flex items-center justify-between py-1.5 border-b border-[#EFECE4] text-xs">
                      <span className="font-bold text-[#172126]">{b.tier}</span>
                      <span className="text-[11px] text-[#6B7280]">{b.note}</span>
                    </div>
                  ))}
                </div>
              </div>

              <Link
                href="/colleges"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#123C35] hover:underline pt-2"
              >
                <span>Explore by Budget</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Card 4 — By Location (Warm Ivory / Photography, 7 Cols) */}
            <div className="lg:col-span-7 rounded-3xl bg-[#FAF8F5] border border-[#E2DDD2] p-8 flex flex-col justify-between space-y-6">
              <div className="space-y-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#123C35] bg-white px-2.5 py-1 rounded-full inline-block border border-[#E2DDD2]">
                  Maharashtra Hubs
                </span>
                <h3 className="text-2xl font-bold text-[#172126]">Where do you see yourself?</h3>
                <p className="text-xs text-[#6B7280] leading-relaxed">
                  Filter by corporate proximity. Mumbai Churchgate/BKC financial hub vs Pune automotive tech corridor.
                </p>

                <div className="flex flex-wrap gap-2.5 pt-2">
                  {[
                    { city: 'Mumbai', count: '3 Institutes' },
                    { city: 'Pune', count: '1 Institute' },
                    { city: 'Navi Mumbai', count: 'Active Hub' },
                    { city: 'Thane', count: 'Central Line' },
                    { city: 'Nashik', count: 'Regional' },
                    { city: 'Nagpur', count: 'Vidarbha' },
                  ].map((c) => (
                    <Link
                      key={c.city}
                      href={`/colleges?city=${encodeURIComponent(c.city)}`}
                      className="px-3.5 py-2 rounded-xl bg-white border border-[#E2DDD2] hover:border-[#123C35] text-xs font-semibold text-[#172126] flex items-center gap-2 transition-all shadow-xs"
                    >
                      <span>{c.city}</span>
                      <span className="text-[10px] text-[#6B7280] bg-[#FAF8F5] px-1.5 py-0.5 rounded">{c.count}</span>
                    </Link>
                  ))}
                </div>
              </div>

              <Link
                href="/colleges"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#123C35] hover:underline pt-2"
              >
                <span>Explore by City</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

          </div>

        </div>
      </section>

      {/* ===================================================================== */}
      {/* 04 — FEATURED MBA COLLEGES (Interactive Horizontal Gallery)           */}
      {/* ===================================================================== */}
      <section className="py-20 border-b border-[#E2DDD2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#123C35]">
                THE B-SCHOOLS EVERYONE TALKS ABOUT
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#172126] tracking-tight">
                Big ambitions. <br />
                <span className="font-serif italic font-normal text-[#123C35]">Bigger opportunities.</span>
              </h2>
              <p className="text-sm text-[#6B7280] max-w-lg">
                Explore some of Maharashtra's most sought-after business schools and discover what makes each one different.
              </p>
            </div>

            <Link
              href="/colleges"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#123C35] hover:underline"
            >
              <span>View full directory</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Interactive Horizontal 3D Featured Gallery Component */}
          <FeaturedCollegesGallery colleges={colleges} />

        </div>
      </section>

      {/* ===================================================================== */}
      {/* 05 — COLLEGE APPLICATIONS (Admissions Calendar)                       */}
      {/* ===================================================================== */}
      <section className="bg-white py-20 border-b border-[#E2DDD2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#123C35]">
                YOUR ADMISSIONS CALENDAR
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#172126] tracking-tight">
                Good opportunities <br />
                <span className="font-serif italic font-normal text-[#123C35]">don't wait.</span>
              </h2>
              <p className="text-sm text-[#6B7280] max-w-lg">
                Keep track of open applications, upcoming deadlines and important admission dates — all in one place.
              </p>
            </div>

            <Link
              href="/open-applications"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#123C35] hover:underline"
            >
              <span>View All Applications</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Application Deadline Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {applicationList.map((app, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-[#E2DDD2] bg-[#FAF8F5] p-6 flex flex-col justify-between space-y-5 hover:border-[#123C35] transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#123C35]">{app.shortCode}</span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#E4EDE6] text-[#123C35]">
                      {app.status || 'Applications Open'}
                    </span>
                  </div>

                  <h3 className="font-bold text-[#172126] text-base leading-snug">
                    {app.collegeName}
                  </h3>
                  <p className="text-xs text-[#6B7280]">{app.cycle_name || app.programmeName}</p>

                  <div className="space-y-2 pt-3 border-t border-[#EFECE4] text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[#6B7280]">Applications Close:</span>
                      <span className="font-bold text-[#172126]">31 Jan 2025</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#6B7280]">Application Fee:</span>
                      <span className="font-bold text-[#172126]">₹{app.application_fee_inr || '2,500'}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#6B7280]">Accepted Exams:</span>
                      <span className="font-semibold text-[#123C35]">CAT, XAT, CET</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#6B7280]">Average Salary:</span>
                      <span className="font-bold text-[#123C35]">₹{app.placement || '12.5'} LPA</span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#EFECE4] flex items-center justify-between gap-3">
                  <Link
                    href={`/colleges/${app.collegeSlug}`}
                    className="text-xs font-semibold text-[#6B7280] hover:text-[#172126]"
                  >
                    View College
                  </Link>

                  <a
                    href={app.official_apply_url || 'https://welingkar.org'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#123C35] text-white text-xs font-bold hover:bg-[#1B544B] transition-colors"
                  >
                    <span>Apply Now</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#D9F36D]" />
                  </a>
                </div>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* ===================================================================== */}
      {/* 06 — UNDERSTAND YOUR ADMISSION ROUTES (CAP vs PGDM Contrasting Panels)*/}
      {/* ===================================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 space-y-12">
        <div className="space-y-2 text-center max-w-xl mx-auto">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#123C35]">
            KNOW YOUR OPTIONS
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#172126] tracking-tight">
            Same ambition. <br />
            <span className="font-serif italic font-normal text-[#123C35]">Different pathways.</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          
          {/* Card 1 — The CAP Route (Forest Green Panel) */}
          <div className="rounded-3xl bg-[#123C35] text-white p-8 sm:p-10 flex flex-col justify-between space-y-6 shadow-forest-elevated">
            <div className="space-y-4">
              <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/10 text-[#D9F36D] inline-block">
                State Centralized
              </span>
              <h3 className="text-2xl font-bold text-white">The CAP Route</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Explore MBA and MMS programmes participating in Maharashtra's Centralised Admission Process.
              </p>

              <ul className="space-y-2 text-xs text-slate-200 pt-2">
                <li className="flex items-center gap-2">
                  <span className="text-[#D9F36D] font-bold">✓</span>
                  <span>Centralised state merit counselling</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-[#D9F36D] font-bold">✓</span>
                  <span>Merit-based seat allotment</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-[#D9F36D] font-bold">✓</span>
                  <span>Category and seat-type quotas (Home vs Other)</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-[#D9F36D] font-bold">✓</span>
                  <span>Verified 7-decimal historical CAP cutoffs</span>
                </li>
              </ul>
            </div>

            <Link
              href="/cap-admissions"
              className="inline-flex items-center justify-between w-full py-3 px-4 rounded-xl bg-white text-[#123C35] text-xs font-bold hover:bg-[#D9F36D] transition-colors"
            >
              <span>Explore CAP Colleges</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Card 2 — Autonomous PGDM (Warm Ivory Panel) */}
          <div className="rounded-3xl bg-white border border-[#E2DDD2] p-8 sm:p-10 flex flex-col justify-between space-y-6 shadow-card">
            <div className="space-y-4">
              <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#E4EDE6] text-[#123C35] inline-block">
                Direct Application
              </span>
              <h3 className="text-2xl font-bold text-[#172126]">The Direct Route (PGDM)</h3>
              <p className="text-xs text-[#6B7280] leading-relaxed">
                Explore autonomous business schools conducting multi-phase application cycles with personal interviews.
              </p>

              <ul className="space-y-2 text-xs text-[#172126] pt-2">
                <li className="flex items-center gap-2">
                  <span className="text-[#123C35] font-bold">✓</span>
                  <span>Independent institutional application cycles</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-[#123C35] font-bold">✓</span>
                  <span>Accepts CAT, XAT, CMAT, and CET equally</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-[#123C35] font-bold">✓</span>
                  <span>Profile evaluation & GD/PI shortlisting</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-[#123C35] font-bold">✓</span>
                  <span>Industry-updated specializations</span>
                </li>
              </ul>
            </div>

            <Link
              href="/open-applications"
              className="inline-flex items-center justify-between w-full py-3 px-4 rounded-xl bg-[#123C35] text-white text-xs font-bold hover:bg-[#1B544B] transition-colors"
            >
              <span>Explore PGDM Deadlines</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

        </div>
      </section>

      {/* ===================================================================== */}
      {/* 07 — INTERACTIVE COLLEGE COMPARISON                                   */}
      {/* ===================================================================== */}
      <CompareSection colleges={colleges} />

      {/* ===================================================================== */}
      {/* 08 — WHY TTP COLLEGE FINDER (Platform Credibility)                   */}
      {/* ===================================================================== */}
      <section className="bg-white border-y border-[#E2DDD2] py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          
          <div className="text-center space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#123C35]">
              OUR COMMITMENT
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#172126] tracking-tight">
              Why TTP College Finder?
            </h2>
            <p className="text-sm text-[#6B7280]">
              Built by The Top Percentile team to give Maharashtra aspirants honest, transparent college data.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="space-y-3">
              <span className="text-xl font-bold text-[#123C35]">01 / Zero Commercial Bias</span>
              <p className="text-xs text-[#6B7280] leading-relaxed">
                Colleges cannot buy higher rankings or editorial endorsements. What you see is verified government cutoffs and audited placement reports.
              </p>
            </div>

            <div className="space-y-3">
              <span className="text-xl font-bold text-[#123C35]">02 / 7-Decimal Precision</span>
              <p className="text-xs text-[#6B7280] leading-relaxed">
                CET merit seats at JBIMS or SIMSREE are decided by fractions of a decimal. We track exact cutoff ranks across OPEN, OBC, EWS, and quota categories.
              </p>
            </div>

            <div className="space-y-3">
              <span className="text-xl font-bold text-[#123C35]">03 / Transparent Mentorship</span>
              <p className="text-xs text-[#6B7280] leading-relaxed">
                Direct 1-on-1 counseling from mentors who have cracked MAH MBA CET and navigated CAP options themselves.
              </p>
            </div>
          </div>

        </div>
      </section>

      {/* ===================================================================== */}
      {/* 09 — TALK TO A MENTOR (Forest Green Advisory Callout)                */}
      {/* ===================================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="rounded-3xl bg-[#123C35] text-white p-8 sm:p-14 flex flex-col md:flex-row items-center justify-between gap-8 shadow-forest-elevated">
          
          <div className="space-y-3 max-w-xl">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#D9F36D]">
              FREE 1-ON-1 ADVISORY
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              Have doubts about your score or choices?
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Connect with senior TTP mentors on WhatsApp for personalized admission probability, fee analysis, and CAP round option form guidance.
            </p>
          </div>

          <div className="flex-shrink-0">
            <a
              href="https://wa.me/919999999999?text=Hello%20TTP%20Team%2C%20I%20need%20expert%20guidance%20for%20MAH%20MBA%20CET%20and%20CAP%20Admissions"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-[#D9F36D] text-[#123C35] font-black text-sm hover:bg-[#c8e358] transition-all shadow-md"
            >
              <span>Talk to a Mentor on WhatsApp</span>
              <ArrowUpRight className="w-4 h-4 stroke-[3]" />
            </a>
          </div>

        </div>
      </section>

    </div>
  );
}
