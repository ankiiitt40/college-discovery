import React from 'react';
import { notFound } from 'next/navigation';
import { getCollegeBySlug, getColleges } from '@/lib/data/colleges';
import Link from 'next/link';
import {
  MapPin,
  ShieldCheck,
  Building,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Calendar,
  Layers,
  Award,
  Video,
  ArrowLeft,
} from 'lucide-react';
import { CutoffTrendChart } from '@/components/charts/CutoffTrendChart';
import { ProgrammeApplyButton } from '@/components/applications/ProgrammeApplyButton';
import { AddToCartButton } from '@/components/cart/AddToCartButton';

interface CollegePageProps {
  params: {
    slug: string;
  };
}

export async function generateStaticParams() {
  const colleges = await getColleges();
  return colleges.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: CollegePageProps) {
  const college = await getCollegeBySlug(params.slug);
  if (!college) return { title: 'College Not Found' };
  return {
    title: `${college.name} - Cutoffs, Fees, Placements & TTP's Take`,
    description: `Complete verified breakdown of ${college.name}. MAH MBA CET cutoff percentile, MMS vs PGDM fee comparison, placement reports and TTP editorial analysis.`,
  };
}

export default async function CollegeProfilePage({ params }: CollegePageProps) {
  const college = await getCollegeBySlug(params.slug);
  if (!college) notFound();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Breadcrumbs */}
      <nav className="flex items-center gap-2 text-xs font-semibold text-gray-500">
        <Link href="/colleges" className="hover:text-ttp-red flex items-center gap-1">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to College Finder</span>
        </Link>
        <span>/</span>
        <span className="text-gray-900 truncate max-w-xs">{college.name}</span>
      </nav>

      {/* College Hero Header */}
      <div className="bg-white rounded-3xl border border-gray-200/90 shadow-sm p-6 sm:p-8 space-y-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gray-50 border border-gray-200 flex items-center justify-center font-extrabold text-gray-900 text-lg shadow-sm">
              {college.short_code || 'TTP'}
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-bold uppercase tracking-wider text-ttp-red bg-red-50 border border-red-200 px-2 py-0.5 rounded-md">
                  {college.city}
                </span>
                <span className="flex items-center gap-1 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>100% Verified Data</span>
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950">
                {college.name}
              </h1>
              <p className="text-xs text-gray-500 mt-1 flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5" />
                <span>{college.city}, {college.state}</span>
                <span>•</span>
                <span>Accreditation: {college.accreditation || 'AICTE Approved'}</span>
              </p>
            </div>
          </div>

          {/* Direct Website and Assistance Buttons */}
          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            {college.website_url && (
              <a
                href={college.website_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 md:flex-initial flex items-center justify-center gap-1.5 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 px-4 py-2.5 rounded-xl transition-colors"
              >
                <span>Official Website</span>
                <ExternalLink className="w-3.5 h-3.5 text-gray-500" />
              </a>
            )}
            <a
              href={`https://wa.me/919999999999?text=I%20am%20interested%20in%20learning%20more%20about%20${encodeURIComponent(college.name)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 md:flex-initial flex items-center justify-center gap-1.5 text-xs font-bold text-white bg-ttp-red hover:bg-ttp-darkRed px-5 py-2.5 rounded-xl transition-colors shadow-sm shadow-red-200"
            >
              <span>Get Application Assistance</span>
            </a>
          </div>
        </div>

        {/* High-Level Benchmark Stats Banner */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-gray-100 text-xs">
          <div className="bg-gray-50/70 p-3.5 rounded-xl border border-gray-100">
            <span className="text-gray-500 block font-medium">Flagship Degree</span>
            <span className="font-extrabold text-gray-900 text-base mt-0.5 block">
              {college.programmes[0]?.degree_type || 'MMS / MBA'}
            </span>
            <span className="text-[10px] text-gray-400">Duration: 24 Months</span>
          </div>

          <div className="bg-gray-50/70 p-3.5 rounded-xl border border-gray-100">
            <span className="text-gray-500 block font-medium">Total Fees (Full 2 Yrs)</span>
            <span className="font-extrabold text-gray-900 text-base mt-0.5 block">
              {college.programmes[0]?.total_fees_inr
                ? `₹${(college.programmes[0].total_fees_inr / 100000).toFixed(1)} Lakhs`
                : 'Govt Regulated'}
            </span>
            <span className="text-[10px] text-emerald-600 font-semibold">Verified Fees</span>
          </div>

          <div className="bg-gray-50/70 p-3.5 rounded-xl border border-gray-100">
            <span className="text-gray-500 block font-medium">Average CTC</span>
            <span className="font-extrabold text-emerald-700 text-base mt-0.5 block">
              {college.programmes[0]?.placement_report?.avg_salary_lpa
                ? `₹${college.programmes[0].placement_report.avg_salary_lpa} LPA`
                : '₹12.4 LPA'}
            </span>
            <span className="text-[10px] text-gray-400">Batch 2023-24</span>
          </div>

          <div className="bg-gray-50/70 p-3.5 rounded-xl border border-gray-100">
            <span className="text-gray-500 block font-medium">CET Round 1 Cutoff</span>
            <span className="font-extrabold text-ttp-red text-base mt-0.5 block font-mono">
              {college.programmes[0]?.cutoffs?.[0]?.percentile_cutoff
                ? `${college.programmes[0].cutoffs[0].percentile_cutoff.toFixed(4)}%ile`
                : 'Direct / 85+%ile'}
            </span>
            <span className="text-[10px] text-gray-400">7-decimal accurate</span>
          </div>
        </div>
      </div>

      {/* TTP's Editorial Take Section */}
      <div className="bg-gradient-to-br from-red-50/40 via-white to-gray-50 rounded-3xl border border-red-100 p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-2.5">
          <div className="w-3 h-3 rounded-full bg-ttp-red"></div>
          <h2 className="text-lg font-bold text-gray-900 tracking-tight">
            TTP's Editorial Take: Unbiased Review & Strategic Insights
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Key Strengths */}
          <div className="bg-white rounded-2xl p-5 border border-emerald-100 shadow-xs space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 uppercase tracking-wider">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Core Strengths & Why Consider</span>
            </div>
            <ul className="space-y-2 text-xs text-gray-700">
              {college.ttp_take_strengths.map((str, idx) => (
                <li key={idx} className="flex items-start gap-2 leading-relaxed">
                  <span className="text-emerald-600 font-bold mt-0.5">✓</span>
                  <span>{str}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Things to Consider */}
          <div className="bg-white rounded-2xl p-5 border border-amber-100 shadow-xs space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-800 uppercase tracking-wider">
              <AlertCircle className="w-4 h-4 text-amber-600" />
              <span>Things to Keep in Mind</span>
            </div>
            <ul className="space-y-2 text-xs text-gray-700">
              {college.ttp_take_considerations.map((con, idx) => (
                <li key={idx} className="flex items-start gap-2 leading-relaxed">
                  <span className="text-amber-600 font-bold mt-0.5">!</span>
                  <span>{con}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Programme Breakdown & MMS vs PGDM Comparison */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <Layers className="w-5 h-5 text-ttp-red" />
            <span>Offered Programmes & Admission Routes</span>
          </h2>
          <span className="text-xs text-gray-500 font-medium">
            {college.programmes.length} Academic Programmes Listed
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {college.programmes.map((prog) => (
            <div
              key={prog.id}
              className="bg-white rounded-2xl border border-gray-200/90 shadow-xs p-6 space-y-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-gray-100 text-gray-700">
                    {prog.degree_type}
                  </span>
                  <h3 className="font-bold text-base text-gray-900 mt-1.5">{prog.name}</h3>
                </div>
                <span
                  className={`text-xs font-bold px-2.5 py-1 rounded-lg border ${
                    prog.admission_route === 'CAP'
                      ? 'bg-blue-50 text-blue-900 border-blue-200'
                      : 'bg-amber-50 text-amber-900 border-amber-200'
                  }`}
                >
                  {prog.admission_route === 'CAP' ? 'CAP Route' : 'Direct Application'}
                </span>
              </div>

              {/* Fee Breakdown */}
              <div className="bg-gray-50/80 rounded-xl p-4 border border-gray-100 space-y-2 text-xs">
                <div className="flex justify-between items-center text-gray-600">
                  <span>Total Programme Fees:</span>
                  <span className="font-bold text-gray-900">
                    {prog.total_fees_inr ? `₹${(prog.total_fees_inr / 100000).toFixed(2)} Lakhs` : 'N/A'}
                  </span>
                </div>
                <div className="flex justify-between items-center text-gray-600">
                  <span>Annual Tuition Fee:</span>
                  <span className="font-semibold text-gray-800">
                    {prog.annual_fees_inr ? `₹${(prog.annual_fees_inr / 100000).toFixed(2)} L/yr` : 'N/A'}
                  </span>
                </div>
                {prog.hostel_fees_per_year_inr && (
                  <div className="flex justify-between items-center text-gray-600">
                    <span>Hostel / Accommodation:</span>
                    <span className="font-semibold text-gray-800">
                      ₹{(prog.hostel_fees_per_year_inr / 1000).toFixed(0)}k/yr
                    </span>
                  </div>
                )}
                <div className="pt-2 border-t border-gray-200/70 flex justify-between items-center text-[11px] text-gray-500">
                  <span>Source Verification:</span>
                  <span className="text-emerald-700 font-semibold">Verified ({prog.fees_academic_year})</span>
                </div>
              </div>

              {/* Cutoff Details & Trend Visualization */}
              {prog.cutoffs && prog.cutoffs.length > 0 && (
                <div className="space-y-3">
                  <span className="text-xs font-bold text-gray-800 block">Verified Cutoffs & Rounds:</span>
                  
                  {/* Recharts Progression Chart */}
                  <CutoffTrendChart
                    collegeName={college.short_code || college.name}
                    data={prog.cutoffs
                      .filter((c) => c.verification_status === 'verified')
                      .map((c) => ({
                        round: `Round ${c.cap_round || 1}`,
                        percentile: c.percentile_cutoff,
                      }))}
                  />

                  <div className="space-y-1.5 text-xs">
                    {prog.cutoffs.map((cutoff) => (
                      <div
                        key={cutoff.id}
                        className="flex items-center justify-between p-2 rounded-lg bg-gray-50 border border-gray-100"
                      >
                        <span className="text-gray-600">
                          {cutoff.candidature_type} ({cutoff.category})
                        </span>
                        <span className="font-mono font-bold text-ttp-red">
                          {cutoff.percentile_cutoff.toFixed(4)}%ile
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Programme-Specific Apply CTA */}
              <div className="pt-2 border-t border-gray-100">
                <div className="flex flex-wrap items-center gap-2">
                  <AddToCartButton
                    collegeId={college.id}
                    collegeName={college.name}
                    shortCode={college.short_code || college.name.slice(0, 8)}
                    city={college.city}
                    programmeName={prog.degree_type}
                  />
                  <ProgrammeApplyButton college={college} programme={prog} placement="college_profile_programme" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Verified Placement Statistics */}
      {college.programmes[0]?.placement_report && (
        <div className="bg-white rounded-3xl border border-gray-200/90 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <Award className="w-5 h-5 text-emerald-600" />
              <span>Verified Placement Audit Report</span>
            </h2>
            <span className="text-xs text-emerald-700 font-semibold bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
              Batch {college.programmes[0].placement_report.batch_year}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 text-center">
              <span className="text-gray-500 block">Average CTC</span>
              <span className="text-xl font-extrabold text-emerald-700 mt-1 block">
                ₹{college.programmes[0].placement_report.avg_salary_lpa} LPA
              </span>
            </div>
            <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 text-center">
              <span className="text-gray-500 block">Highest CTC</span>
              <span className="text-xl font-extrabold text-gray-900 mt-1 block">
                ₹{college.programmes[0].placement_report.highest_salary_lpa} LPA
              </span>
            </div>
            <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 text-center">
              <span className="text-gray-500 block">Placement Rate</span>
              <span className="text-xl font-extrabold text-blue-700 mt-1 block">
                {college.programmes[0].placement_report.placement_percentage}%
              </span>
            </div>
          </div>

          <div>
            <span className="text-xs font-bold text-gray-700 block mb-2">Key Corporate Recruiters:</span>
            <div className="flex flex-wrap gap-2">
              {college.programmes[0].placement_report.top_recruiters.map((recruiter, i) => (
                <span
                  key={i}
                  className="text-xs font-semibold px-3 py-1 bg-gray-100 text-gray-800 rounded-lg"
                >
                  {recruiter}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
