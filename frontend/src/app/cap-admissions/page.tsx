import React from 'react';
import Link from 'next/link';
import { ShieldCheck, BookOpen, HelpCircle, CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';
import { AdmissionsTimeline } from '@/components/AdmissionsTimeline';
import { CURRENT_ADMISSION_YEAR } from '@/lib/formatters';

export const metadata = {
  title: `Maharashtra CAP Admissions Hub ${CURRENT_ADMISSION_YEAR} | TTP DTE Centralized Guide`,
  description: 'Demystifying the Maharashtra DTE CAP process. Round 1, 2, 3 cutoff rules, Home University (HU) vs OHU vs All India reservations, and JBIMS / SIMSREE admission timelines.',
};

export default function CapAdmissionsPage() {
  const capStages = [
    {
      step: '01',
      title: 'MAH MBA CET & National Exam Score Submission',
      desc: 'Candidates submit MAH MBA CET, CAT, or CMAT scores. All India (AI) seats consider CAT/CET equally based on normalized merit ranks.',
    },
    {
      step: '02',
      title: 'FC Document Verification & Merit List Release',
      desc: 'Physical or e-scrutiny verification at Facilitation Centers (FC). State CET Cell issues provisional followed by final general merit lists.',
    },
    {
      step: '03',
      title: 'CAP Round 1, 2 & 3 Option Form Submission',
      desc: 'Fill preferences of colleges (e.g. JBIMS 1st, SIMSREE 2nd, PUMBA 3rd). Option 1 auto-freeze is mandatory if allotted in Round 1.',
    },
    {
      step: '04',
      title: 'Freeze / Betterment & Institutional Reporting',
      desc: 'Select Freeze to confirm admission, or Betterment to retain your allotted seat while competing for higher preferences in next rounds.',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      
      {/* Hero Header */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-900 border border-blue-200 text-xs font-bold">
          <ShieldCheck className="w-3.5 h-3.5 text-blue-700" />
          <span>Official DTE Maharashtra CAP Guide</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-950 tracking-tight">
          Maharashtra Centralized Admission Process (CAP) Hub
        </h1>
        <p className="text-sm text-gray-600 leading-relaxed">
          Everything you need to know about Maharashtra MBA/MMS admissions: Category reservations, Home University vs All India quotas, and step-by-step round guidance.
        </p>
      </div>

      {/* CAP Process Steps */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {capStages.map((stage) => (
          <div key={stage.step} className="bg-white rounded-2xl border border-gray-200/90 p-5 shadow-xs space-y-3">
            <span className="text-xl font-extrabold text-ttp-red font-mono">{stage.step}</span>
            <h3 className="font-bold text-gray-900 text-sm leading-snug">{stage.title}</h3>
            <p className="text-xs text-gray-600 leading-relaxed">{stage.desc}</p>
          </div>
        ))}
      </div>

      {/* Interactive Milestone Pathway */}
      <AdmissionsTimeline />

      {/* Reservation Quota Explainer */}
      <div className="bg-white rounded-3xl border border-gray-200 p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-ttp-red" />
          <h2 className="text-lg font-bold text-gray-900">
            Understanding Quotas: Home University (HU) vs OHU vs All India (AI)
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 space-y-2">
            <span className="font-bold text-gray-900 text-sm block">1. Home University (HU)</span>
            <p className="text-gray-600 leading-relaxed">
              Reserved for students graduating from colleges affiliated with that specific university jurisdiction (e.g. Mumbai University for JBIMS/SIMSREE, SPPU for PUMBA). Usually receives 70% of state quota seats.
            </p>
          </div>

          <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 space-y-2">
            <span className="font-bold text-gray-900 text-sm block">2. Other Than Home University (OHU)</span>
            <p className="text-gray-600 leading-relaxed">
              For Maharashtra state candidates applying to a college outside their graduating university jurisdiction (e.g. Pune student applying to Mumbai colleges). Cutoffs are stiffer due to smaller seat allocations (~30%).
            </p>
          </div>

          <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 space-y-2">
            <span className="font-bold text-gray-900 text-sm block">3. All India (AI) Quota</span>
            <p className="text-gray-600 leading-relaxed">
              15% seats across all participating institutions open to students from all over India via CAT, CMAT, and MAH MBA CET. Requires pure merit (e.g. 99.99+ for JBIMS).
            </p>
          </div>
        </div>
      </div>

      {/* Explore CAP Colleges CTA */}
      <div className="bg-gradient-to-r from-gray-900 to-ttp-charcoal text-white rounded-3xl p-8 text-center space-y-4">
        <h2 className="text-2xl font-bold">Ready to Explore CAP Participating Colleges?</h2>
        <p className="text-xs text-gray-300 max-w-xl mx-auto">
          Filter verified CAP colleges like JBIMS, SIMSREE, Welingkar MMS, and PUMBA with 7-decimal cutoff precision.
        </p>
        <Link
          href="/colleges?type=cap"
          className="inline-flex items-center gap-2 bg-ttp-red hover:bg-ttp-darkRed text-white text-xs font-bold px-6 py-3 rounded-xl transition-colors shadow-sm"
        >
          <span>View CAP Colleges & Cutoffs</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
