'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  HelpCircle,
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  AlertCircle,
  Loader2,
} from 'lucide-react';

interface TimelineStage {
  id: string;
  stageName: string;
  startDate: string | null;
  endDate: string | null;
  timelineWindow: string;
  whatItMeans: string;
  requiredDocuments: string[];
  recommendedAction: string;
  officialLink?: string;
  isAnnounced: boolean;
  academicYear: string;
}

// Verified historical and upcoming CAP milestones
const DEFAULT_TIMELINES: Record<string, TimelineStage[]> = {
  '2026-2027': [
    {
      id: 'cet-2027-exam',
      stageName: 'MAH MBA CET 2027 Examination',
      startDate: null,
      endDate: null,
      timelineWindow: 'To Be Announced (Pending CET Cell Official Circular)',
      whatItMeans: 'State Common Entrance Test conducted by State CET Cell Maharashtra for MMS/MBA seats across 300+ colleges.',
      requiredDocuments: ['CET Admit Card (upon release)', 'Valid Photo ID Proof (Aadhaar / Passport)'],
      recommendedAction: 'Start early preparation covering Abstract Reasoning, Logical Reasoning, Quantitative Aptitude, and Verbal sections.',
      officialLink: 'https://cetcell.mahacet.org',
      isAnnounced: false,
      academicYear: '2026-2027',
    },
    {
      id: 'cap-2027-reg',
      stageName: 'CAP 2027 Online Registration & Document Verification',
      startDate: null,
      endDate: null,
      timelineWindow: 'To Be Announced (Post CET Results)',
      whatItMeans: 'Mandatory registration on cetcell.mahacet.org to receive official State Merit Rank (SMR).',
      requiredDocuments: [
        'CET Scorecard',
        'HSC & SSC Marksheets',
        'Graduation Marksheets',
        'Domicile / Birth Certificate',
        'Caste / EWS / TFWS Certificate (if applying under quota)',
      ],
      recommendedAction: 'Verify document validity early (Non-Creamy Layer, Caste Validity, EWS) to avoid rejection during E-Scrutiny.',
      isAnnounced: false,
      academicYear: '2026-2027',
    },
    {
      id: 'cap-2027-rounds',
      stageName: 'CAP Rounds 1, 2 & 3 Option Form Submission',
      startDate: null,
      endDate: null,
      timelineWindow: 'To Be Announced (Post Merit List Release)',
      whatItMeans: 'Submission of prioritized institutional preference choice codes (e.g. JBIMS: 300110210).',
      requiredDocuments: ['Official Choice Codes', 'Candidate Portal Credentials'],
      recommendedAction: 'Simulate option form priority list to minimize cutoff mismatch risk across Rounds 1-3.',
      isAnnounced: false,
      academicYear: '2026-2027',
    },
  ],
  '2025-2026': [
    {
      id: 'cet-exam-2025',
      stageName: 'MAH MBA CET 2025 Examination',
      startDate: '2025-03-09',
      endDate: '2025-03-11',
      timelineWindow: 'March 09 – 11, 2025 (Completed)',
      whatItMeans: 'State Common Entrance Test conducted by State CET Cell Maharashtra for MMS/MBA seats.',
      requiredDocuments: ['CET Admit Card', 'Photo ID Proof'],
      recommendedAction: 'Historical reference for score vs percentile benchmarking.',
      officialLink: 'https://cetcell.mahacet.org',
      isAnnounced: true,
      academicYear: '2025-2026',
    },
    {
      id: 'cap-reg-2025',
      stageName: 'CAP Registration & E-Scrutiny Verification',
      startDate: '2025-07-10',
      endDate: '2025-07-25',
      timelineWindow: 'July 10 – 25, 2025 (Completed)',
      whatItMeans: 'Online candidate portal verification and quota confirmation.',
      requiredDocuments: ['Scorecard', 'Transcripts', 'Domicile Certificate'],
      recommendedAction: 'Completed verification at nearest Facilitation Centre (FC).',
      isAnnounced: true,
      academicYear: '2025-2026',
    },
  ],
};

export function AdmissionsTimeline() {
  const [selectedCycle, setSelectedCycle] = useState<string>('2026-2027');
  const [activeStageId, setActiveStageId] = useState<string>('');

  // TanStack Query v5 Integration: Deduplicated, cached, automatic retries & signal cancellation
  const {
    data: timelineResponse,
    isLoading: loading,
    isError: hasError,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['admission-timeline', selectedCycle],
    queryFn: async ({ signal }) => {
      const res = await fetch(`/api/public/admission-timeline?year=${encodeURIComponent(selectedCycle)}`, {
        signal,
      });
      if (!res.ok) {
        throw new Error(`Failed to fetch timeline: ${res.status}`);
      }
      return res.json();
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
    retry: 2,
  });

  const stagesForCycle: TimelineStage[] = useMemo(() => {
    if (timelineResponse && Array.isArray(timelineResponse.milestones)) {
      return timelineResponse.milestones as TimelineStage[];
    }
    return [];
  }, [timelineResponse]);

  // Derive status from real current date
  const processedStages = useMemo(() => {
    const now = new Date();
    return stagesForCycle.map((st) => {
      let status: 'completed' | 'current' | 'upcoming';
      if (!st.startDate || !st.endDate) {
        status = 'upcoming';
      } else {
        const start = new Date(st.startDate);
        const end = new Date(st.endDate);
        if (now > end) {
          status = 'completed';
        } else if (now >= start && now <= end) {
          status = 'current';
        } else {
          status = 'upcoming';
        }
      }

      return {
        ...st,
        calculatedStatus: status,
      };
    });
  }, [stagesForCycle]);

  useEffect(() => {
    if (processedStages.length > 0) {
      const currentOrFirst = processedStages.find((s) => s.calculatedStatus === 'current') || processedStages[0];
      setActiveStageId(currentOrFirst.id);
    }
  }, [processedStages]);

  const activeStage = processedStages.find((s) => s.id === activeStageId) || processedStages[0];

  return (
    <div className="w-full bg-white rounded-3xl border border-[#E2DDD2] shadow-card p-6 sm:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#EFECE4]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#E4EDE6] text-[#123C35]">
              Cycle {selectedCycle}
            </span>
            <span className="flex items-center gap-1 text-[11px] font-semibold text-[#123C35]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#123C35]" />
              Official CET Cell Admissions Pathway
            </span>
          </div>
          <h3 className="text-xl font-extrabold text-[#172126] tracking-tight">
            Maharashtra CAP Admissions Milestone Pathway
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs text-[#6B7280] font-semibold">Academic Cycle:</label>
          <select
            value={selectedCycle}
            onChange={(e) => setSelectedCycle(e.target.value as any)}
            className="text-xs font-bold text-[#123C35] bg-[#FAF8F5] border border-[#E2DDD2] rounded-xl px-3 py-1.5 focus:outline-none"
          >
            <option value="2026-2027">2026–2027 (Current Target Cycle)</option>
            <option value="2025-2026">2025–2026 (Historical Benchmark)</option>
          </select>
        </div>
      </div>

      {/* Loading & Error States */}
      {loading && (
        <div className="p-8 text-center bg-[#FAF8F5] rounded-2xl border border-[#EFECE4] space-y-2">
          <Loader2 className="w-5 h-5 text-[#123C35] animate-spin mx-auto" />
          <p className="text-xs text-[#6B7280]">Fetching verified admission cycles...</p>
        </div>
      )}

      {hasError && !loading && (
        <div className="p-6 text-center bg-red-50 text-red-800 rounded-2xl border border-red-200 space-y-2">
          <AlertCircle className="w-5 h-5 text-red-600 mx-auto" />
          <p className="text-xs font-bold">Unable to retrieve official admission schedule for this cycle.</p>
          <button
            onClick={() => refetch()}
            className="text-xs underline font-semibold text-red-700 hover:text-red-900"
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !hasError && processedStages.length === 0 && (
        <div className="p-8 text-center bg-[#FAF8F5] rounded-2xl border border-[#EFECE4] space-y-2">
          <Calendar className="w-6 h-6 text-[#123C35] mx-auto opacity-40" />
          <h4 className="text-sm font-bold text-[#172126]">Official Schedule Pending CET Circular</h4>
          <p className="text-xs text-[#6B7280] max-w-md mx-auto">
            State CET Cell Maharashtra has not yet released the official notification circular for academic cycle {selectedCycle}.
          </p>
        </div>
      )}

      {/* Pathway Steps Grid */}
      {!loading && !hasError && processedStages.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {processedStages.map((stage, idx) => {
            const isActive = stage.id === activeStageId;
            return (
              <button
                key={stage.id}
                onClick={() => setActiveStageId(stage.id)}
                className={`text-left p-4 rounded-2xl border transition-all ${
                  isActive
                    ? 'bg-[#123C35] text-white border-[#123C35] shadow-md scale-[1.01]'
                    : 'bg-[#FAF8F5] text-[#172126] border-[#EFECE4] hover:bg-[#F3EFE6]'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span
                    className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded ${
                      isActive ? 'bg-[#D9F36D] text-[#123C35]' : 'bg-white text-[#6B7280]'
                    }`}
                  >
                    Stage {idx + 1}
                  </span>
                  {stage.calculatedStatus === 'completed' && (
                    <CheckCircle2 className={`w-4 h-4 ${isActive ? 'text-[#D9F36D]' : 'text-emerald-600'}`} />
                  )}
                  {stage.calculatedStatus === 'current' && (
                    <Clock className={`w-4 h-4 ${isActive ? 'text-[#D9F36D]' : 'text-amber-500 animate-pulse'}`} />
                  )}
                  {stage.calculatedStatus === 'upcoming' && (
                    <span className={`text-[10px] font-semibold ${isActive ? 'text-white/70' : 'text-[#6B7280]'}`}>
                      {stage.isAnnounced ? 'Announced' : 'Upcoming'}
                    </span>
                  )}
                </div>
                <div className="text-sm font-bold leading-snug">{stage.stageName}</div>
                <div className={`text-[11px] mt-1.5 ${isActive ? 'text-white/80' : 'text-[#6B7280]'}`}>
                  {stage.isAnnounced ? stage.timelineWindow : 'Dates To Be Announced (CET Cell Circular)'}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Active Stage Detailed Breakdown */}
      {activeStage && (
        <div className="bg-[#FAF8F5] rounded-2xl p-5 sm:p-6 border border-[#EFECE4] space-y-4 animate-in fade-in duration-300">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#123C35]">
                  Stage Analysis
                </span>
                <span
                  className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                    activeStage.calculatedStatus === 'completed'
                      ? 'bg-emerald-100 text-emerald-800'
                      : activeStage.calculatedStatus === 'current'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-blue-100 text-blue-800'
                  }`}
                >
                  {activeStage.calculatedStatus.toUpperCase()}
                </span>
              </div>
              <h4 className="text-base font-bold text-[#172126]">{activeStage.stageName}</h4>
              <p className="text-xs text-[#6B7280] mt-1 leading-relaxed">{activeStage.whatItMeans}</p>
            </div>

            {activeStage.officialLink && (
              <a
                href={activeStage.officialLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#E2DDD2] text-[#123C35] font-bold text-xs hover:bg-[#123C35] hover:text-white transition-colors flex-shrink-0 shadow-sm"
              >
                <span>CET Cell Portal</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            {/* Required Documents */}
            <div className="bg-white rounded-xl p-4 border border-[#EFECE4] space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#123C35] flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-[#123C35]" />
                Mandatory Dossier Checklist
              </span>
              <ul className="space-y-1.5 text-xs text-[#172126]">
                {activeStage.requiredDocuments.map((doc, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-emerald-600 font-bold">✓</span>
                    <span>{doc}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Action Recommended by TTP Mentors */}
            <div className="bg-white rounded-xl p-4 border border-[#EFECE4] space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#123C35] flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5 text-[#123C35]" />
                TTP Admissions Strategy Recommendation
              </span>
              <p className="text-xs text-[#172126] leading-relaxed">{activeStage.recommendedAction}</p>
              <div className="pt-2">
                <a
                  href="/tools/cap-option-form"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#123C35] hover:underline"
                >
                  <span>Launch CAP Simulator</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
