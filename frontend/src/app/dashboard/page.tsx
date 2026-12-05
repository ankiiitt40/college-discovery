'use client';

import { authFetch } from '@/lib/authFetch';
import { CURRENT_ADMISSION_YEAR } from '@/lib/formatters';
import { ConfirmDialog } from '@/components/ConfirmDialog';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  Bookmark,
  Calendar,
  Layers,
  Sparkles,
  TrendingUp,
  MapPin,
  ArrowUpRight,
  User,
  Settings,
  ChevronRight,
  Clock,
  CheckCircle2,
} from 'lucide-react';

export default function StudentDashboardPage() {
  const [withdrawTarget, setWithdrawTarget] = useState<{ id: string; ref: string } | null>(null);
  const [withdrawBusy, setWithdrawBusy] = useState(false);
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'overview' | 'saved' | 'applications' | 'preferences'>('overview');

  // TanStack Query v5 Integration: Authenticated session query
  const { data: userData, isLoading: userLoading } = useQuery({
    queryKey: ['student-auth-me'],
    queryFn: async () => {
      const res = await authFetch('/api/auth/me');
      const data = await res.json();
      if (!data.authenticated) {
        router.push('/login?returnUrl=/dashboard');
        return null;
      }
      return data.user;
    },
    staleTime: 3 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  const userId = userData?.id || 'anonymous';

  // Query: Saved colleges strictly scoped to user identity to prevent cross-account cache leakage
  const { data: savedColleges = [] as any[], isLoading: savedLoading } = useQuery<any[]>({
    queryKey: ['student-saved-colleges', userId],
    queryFn: async () => {
      const res = await authFetch('/api/student/saved-colleges');
      const data = await res.json();
      return (data.savedColleges || []) as any[];
    },
    enabled: !!userData && !!userData.id,
    staleTime: 2 * 60 * 1000,
  });

  // Query: Student tracked applications strictly scoped to user identity
  const { data: applications = [] as any[], isLoading: appsLoading } = useQuery<any[]>({
    queryKey: ['student-applications', userId],
    queryFn: async () => {
      const res = await authFetch('/api/student/applications');
      const data = await res.json();
      return (data.applications || []) as any[];
    },
    enabled: !!userData && !!userData.id,
    staleTime: 2 * 60 * 1000,
  });

  // Query: Formal TTP Dynamic Admission Applications strictly scoped to user identity
  const { data: submittedApps = [] as any[], refetch: refetchSubmitted } = useQuery<any[]>({
    queryKey: ['student-submitted-applications', userId],
    queryFn: async () => {
      const res = await authFetch('/api/applications');
      const data = await res.json();
      return (data.applications || []) as any[];
    },
    enabled: !!userData && !!userData.id,
    staleTime: 60 * 1000,
  });

  const user = userData;
  const loading = userLoading || savedLoading || appsLoading;

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F5EF] flex items-center justify-center">
        <div className="flex items-center gap-3 text-sm font-bold text-[#123C35]">
          <span className="w-3 h-3 rounded-full bg-[#D9F36D] animate-ping" />
          <span>Loading your MBA dashboard...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F5EF] pt-28 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Welcome Header */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E2DDD2] shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E4EDE6] text-[#123C35] text-[11px] font-bold">
              <span>MAH MBA CET {CURRENT_ADMISSION_YEAR} APPLICANT</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#172126]">
              Hello, {user?.fullName || 'Student'}! 👋
            </h1>
            <p className="text-xs text-[#6B7280]">
              Track your saved institutes, verify DTE CAP cutoff targets, and monitor application rounds.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/colleges"
              className="px-4 py-2.5 rounded-xl bg-[#123C35] text-white text-xs font-bold hover:bg-[#1B544B] transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <span>Explore Colleges</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#D9F36D]" />
            </Link>
            <Link
              href="/onboarding"
              className="px-4 py-2.5 rounded-xl bg-[#FAF8F5] text-[#172126] border border-[#E2DDD2] text-xs font-bold hover:border-[#123C35] transition-colors"
            >
              Edit Preferences
            </Link>
          </div>
        </div>

        {/* Dashboard Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-[#E2DDD2] pb-3 overflow-x-auto text-xs font-bold">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-2 rounded-xl transition-all ${
              activeTab === 'overview'
                ? 'bg-[#123C35] text-white shadow-xs'
                : 'text-[#6B7280] hover:text-[#172126] hover:bg-white'
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('saved')}
            className={`px-4 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
              activeTab === 'saved'
                ? 'bg-[#123C35] text-white shadow-xs'
                : 'text-[#6B7280] hover:text-[#172126] hover:bg-white'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>Saved Colleges ({savedColleges.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('applications')}
            className={`px-4 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
              activeTab === 'applications'
                ? 'bg-[#123C35] text-white shadow-xs'
                : 'text-[#6B7280] hover:text-[#172126] hover:bg-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>My Applications ({applications.length})</span>
          </button>
        </div>

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            
            {/* 3 Metric Stat Blocks */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="p-6 rounded-3xl bg-[#E4EDE6] border border-[#C9D9CD] flex flex-col justify-between space-y-4">
                <span className="text-[10px] uppercase font-bold text-[#123C35] tracking-wider">Bookmarked</span>
                <div>
                  <span className="text-3xl font-extrabold text-[#172126]">{savedColleges.length}</span>
                  <p className="text-xs text-[#123C35] mt-1 font-medium">Colleges in your target list</p>
                </div>
              </div>

              <div className="p-6 rounded-3xl bg-[#123C35] text-white flex flex-col justify-between space-y-4 shadow-forest-elevated">
                <span className="text-[10px] uppercase font-bold text-[#D9F36D] tracking-wider">Tracked Applications</span>
                <div>
                  <span className="text-3xl font-extrabold text-white">{applications.length}</span>
                  <p className="text-xs text-slate-300 mt-1">Autonomous & CAP rounds tracked</p>
                </div>
              </div>

              <div className="p-6 rounded-3xl bg-white border border-[#E2DDD2] shadow-sm flex flex-col justify-between space-y-4">
                <span className="text-[10px] uppercase font-bold text-[#6B7280] tracking-wider">Target CET Score</span>
                <div>
                  <span className="text-3xl font-extrabold text-[#123C35]">99.50%</span>
                  <p className="text-xs text-[#6B7280] mt-1">Benchmark for JBIMS/SIMSREE</p>
                </div>
              </div>
            </div>

            {/* Target Colleges Quick List */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E2DDD2] shadow-sm space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-[#172126]">Recommended Benchmark Colleges</h2>
                  <p className="text-xs text-[#6B7280]">Based on Maharashtra top placements and ROI</p>
                </div>
                <Link href="/colleges" className="text-xs font-bold text-[#123C35] hover:underline flex items-center gap-1">
                  <span>View All</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                  { name: 'Jamnalal Bajaj Institute of Management Studies (JBIMS)', ctc: '₹28.02 LPA', cutoff: '99.98%', slug: 'jbims-mumbai' },
                  { name: 'SIMSREE Mumbai (Sydenham)', ctc: '₹15.19 LPA', cutoff: '99.91%', slug: 'simsree-mumbai' },
                  { name: 'Prin. L. N. Welingkar Institute (WeSchool)', ctc: '₹13.20 LPA', cutoff: '99.30%', slug: 'welingkar-weschool-mumbai' },
                ].map((col, idx) => (
                  <div key={idx} className="p-5 rounded-2xl bg-[#FAF8F5] border border-[#E2DDD2] flex flex-col justify-between space-y-4">
                    <div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white border border-[#E2DDD2] text-[#123C35]">
                        Top Maharashtra
                      </span>
                      <h3 className="font-bold text-sm text-[#172126] mt-2 line-clamp-2">{col.name}</h3>
                      <div className="mt-3 flex items-center justify-between text-xs font-semibold">
                        <span className="text-[#123C35] font-bold">Avg CTC: {col.ctc}</span>
                        <span className="text-[#6B7280]">Cutoff: {col.cutoff}</span>
                      </div>
                    </div>

                    <Link
                      href={`/colleges/${col.slug}`}
                      className="w-full py-2 rounded-xl bg-white text-[#123C35] text-xs font-bold border border-[#E2DDD2] hover:border-[#123C35] text-center transition-colors"
                    >
                      View Profile ↗
                    </Link>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* TAB 2: SAVED COLLEGES */}
        {activeTab === 'saved' && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E2DDD2] shadow-sm space-y-6">
            <h2 className="text-lg font-bold text-[#172126]">My Saved Colleges ({savedColleges.length})</h2>
            
            {savedColleges.length === 0 ? (
              <div className="py-12 text-center space-y-3">
                <Bookmark className="w-8 h-8 text-[#9CA3AF] mx-auto" />
                <p className="text-sm font-semibold text-[#172126]">No colleges saved yet</p>
                <p className="text-xs text-[#6B7280]">Click the bookmark icon on any college card to pin it here.</p>
                <Link
                  href="/colleges"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#123C35] text-white text-xs font-bold mt-2"
                >
                  <span>Browse Directory</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#D9F36D]" />
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {savedColleges.map((saved) => (
                  <div key={saved.id} className="p-5 rounded-2xl bg-[#FAF8F5] border border-[#E2DDD2] space-y-3">
                    <span className="text-[10px] font-bold text-[#123C35] bg-[#E4EDE6] px-2 py-0.5 rounded">Saved Institute</span>
                    <h3 className="font-bold text-sm text-[#172126]">{saved.colleges?.name}</h3>
                    <p className="text-xs text-[#6B7280]">{saved.colleges?.city}, Maharashtra</p>
                    <Link
                      href={`/colleges/${saved.colleges?.slug}`}
                      className="block w-full py-2 rounded-xl bg-white text-[#123C35] text-xs font-bold border border-[#E2DDD2] text-center"
                    >
                      Open Profile
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: APPLICATIONS */}
        {activeTab === 'applications' && (
          <div className="space-y-6">
            {/* Section A: Official TTP Submitted Applications */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E2DDD2] shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-[#172126]">My TTP Submitted Applications ({submittedApps.length})</h2>
                  <p className="text-xs text-[#6B7280]">
                    Track applications submitted via TTP Apply CTA from review through partner confirmation.
                  </p>
                </div>
                <Link
                  href="/colleges"
                  className="text-xs font-bold text-[#123C35] underline"
                >
                  Apply to More Colleges ↗
                </Link>
              </div>

              {submittedApps.length === 0 ? (
                <div className="py-8 text-center bg-[#FAF8F5] rounded-2xl border border-[#EFECE4] space-y-2">
                  <p className="text-sm font-semibold text-[#172126]">No applications submitted through TTP yet</p>
                  <p className="text-xs text-[#6B7280]">
                    Click &quot;Apply via TTP&quot; or &quot;Apply Now&quot; on any eligible college card to apply in 3 quick steps.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {submittedApps.map((app) => {
                    const isShared = app.sharing_status === 'Shared' || app.status === 'Shared with Partner';
                    const isOfficial = ['Official Application Submitted', 'Interview Scheduled', 'Offer Received', 'Admission Confirmed'].includes(app.status);
                    const isOutcome = ['Offer Received', 'Admission Confirmed'].includes(app.status);

                    return (
                      <div key={app.id} className="p-5 rounded-2xl bg-[#FAF8F5] border border-[#E2DDD2] space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[11px] font-black text-[#123C35] bg-[#D9F36D] px-2 py-0.5 rounded">
                                {app.application_ref}
                              </span>
                              <span className="text-[11px] text-[#6B7280] font-semibold">
                                {app.degree_type} • {app.academic_year}
                              </span>
                            </div>
                            <h3 className="font-bold text-base text-[#172126] mt-1">{app.college_name}</h3>
                            <p className="text-xs text-[#6B7280]">{app.programme_name}</p>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#123C35] text-white">
                              {app.status}
                            </span>
                            {app.official_apply_url && (
                              <a
                                href={app.official_apply_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-3 py-1 rounded-full text-xs font-bold bg-white border border-[#E2DDD2] text-[#123C35] hover:bg-[#E4EDE6]"
                              >
                                Official Portal ↗
                              </a>
                            )}
                          </div>
                        </div>

                        {/* Step-by-Step Student Journey Indicators (Excludes internal counselor notes) */}
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-[#E2DDD2]/70 text-[11px]">
                          {[
                            { label: 'Received by TTP', done: true },
                            { label: 'Under Review', done: app.status !== 'New' && app.status !== 'Withdrawn' },
                            { label: 'Shared with College', done: isShared || isOfficial },
                            { label: 'Official Application', done: isOfficial },
                            { label: 'Admission Outcome', done: isOutcome },
                          ].map((st, idx) => (
                            <div
                              key={idx}
                              className={`flex items-center gap-1.5 font-semibold ${
                                st.done ? 'text-[#123C35]' : 'text-[#9CA3AF]'
                              }`}
                            >
                              <span
                                className={`w-2 h-2 rounded-full shrink-0 ${
                                  st.done ? 'bg-emerald-600' : 'bg-gray-300'
                                }`}
                              />
                              <span className="truncate">{st.label}</span>
                            </div>
                          ))}
                        </div>

                        {app.status !== 'Withdrawn' && app.status !== 'Admission Confirmed' && (
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => setWithdrawTarget({ id: app.id, ref: app.application_ref })}
                              className="text-[11px] text-red-600 hover:underline font-semibold"
                            >
                              Withdraw Application
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Section B: Personal Application Checklist Tracker */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E2DDD2] shadow-sm space-y-4">
              <h2 className="text-base font-bold text-[#172126]">Personal Application Checklist ({applications.length})</h2>
              {applications.length === 0 ? (
                <p className="text-xs text-[#6B7280]">No tracked deadlines yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {applications.map((app) => (
                    <div key={app.id} className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E2DDD2] flex items-center justify-between">
                      <div>
                        <h4 className="font-bold text-sm text-[#172126]">{app.colleges?.name}</h4>
                        <p className="text-xs text-[#6B7280]">{app.programmes?.name} • {app.programmes?.degree_type}</p>
                      </div>
                      <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#E4EDE6] text-[#123C35]">
                        {app.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

      </div>
      <ConfirmDialog
        open={Boolean(withdrawTarget)}
        onOpenChange={(open) => !open && setWithdrawTarget(null)}
        title={`Withdraw application ${withdrawTarget?.ref || ''}?`}
        description="This will mark your application as Withdrawn and record the action in your application history."
        confirmLabel="Withdraw Application"
        variant="danger"
        pending={withdrawBusy}
        onConfirm={async () => {
          if (!withdrawTarget || withdrawBusy) return;
          setWithdrawBusy(true);
          try {
            await authFetch('/api/applications', {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ applicationId: withdrawTarget.id, action: 'withdraw' }),
            });
            refetchSubmitted();
            setWithdrawTarget(null);
          } finally {
            setWithdrawBusy(false);
          }
        }}
      />
    </div>
  );
}
