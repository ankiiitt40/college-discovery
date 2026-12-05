'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowRight, X, ShieldCheck, Scale, Award } from 'lucide-react';
import { CollegeWithDetails, Programme } from '@shared/types/database.types';
import { getVerifiedCutoff, getIsolatedPlacementReport } from '@/lib/verifiedDataSelectors';
import { useCompareStore } from '@/lib/stores/useCompareStore';

interface CompareModalProps {
  colleges: CollegeWithDetails[];
  initialCollegeIds?: string[];
  initialProgrammeIds?: string[];
}

interface ComparisonSlot {
  collegeId: string;
  programmeId: string;
}

export function CompareSection({ colleges, initialCollegeIds, initialProgrammeIds }: CompareModalProps) {
  // Support up to 3 comparison slots with explicit programme identity
  const [slots, setSlots] = useState<ComparisonSlot[]>(() => {
    if (initialCollegeIds && initialCollegeIds.length >= 2) {
      return initialCollegeIds.slice(0, 3).map((cid, idx) => {
        const col = colleges.find((c) => c.id === cid) || colleges[0];
        const pid = initialProgrammeIds?.[idx] || col?.programmes[0]?.id || '';
        return { collegeId: cid, programmeId: pid };
      });
    }
    return [
      { collegeId: colleges[0]?.id || '', programmeId: colleges[0]?.programmes[0]?.id || '' },
      { collegeId: colleges[1]?.id || colleges[0]?.id || '', programmeId: colleges[1]?.programmes[0]?.id || colleges[0]?.programmes[0]?.id || '' },
    ];
  });

  const { selectedItems } = useCompareStore();

  // Support reading from Zustand store and ?compare=c1,c2&programmes=p1,p2 URL parameters
  useEffect(() => {
    // 1. If Zustand store has 2 or 3 items, synchronize directly
    if (selectedItems && selectedItems.length >= 2) {
      const nextSlots = selectedItems.slice(0, 3).map((item) => ({
        collegeId: item.collegeId,
        programmeId: item.programmeId,
      }));
      setSlots(nextSlots);
      return;
    }

    // 2. Otherwise read from URL
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      const compareParam = url.searchParams.get('compare');
      const progParam = url.searchParams.get('programmes');

      if (compareParam) {
        const cIds = compareParam.split(',').filter(Boolean).slice(0, 3);
        const pIds = progParam ? progParam.split(',').filter(Boolean) : [];

        if (cIds.length >= 2) {
          const nextSlots = cIds.map((cid, idx) => {
            const col = colleges.find((c) => c.id === cid) || colleges[0];
            const matchingProg = col?.programmes.find((p) => p.id === pIds[idx]) || col?.programmes[0];
            return { collegeId: cid, programmeId: matchingProg?.id || '' };
          });
          setSlots(nextSlots);
        }
      }
    }
  }, [colleges, selectedItems]);

  const updateSlotCollege = (index: number, newCollegeId: string) => {
    const col = colleges.find((c) => c.id === newCollegeId);
    setSlots((prev) => {
      const copy = [...prev];
      copy[index] = {
        collegeId: newCollegeId,
        programmeId: col?.programmes[0]?.id || '',
      };
      return copy;
    });
  };

  const updateSlotProgramme = (index: number, newProgrammeId: string) => {
    setSlots((prev) => {
      const copy = [...prev];
      copy[index] = {
        ...copy[index],
        programmeId: newProgrammeId,
      };
      return copy;
    });
  };

  const removeSlot = (index: number) => {
    if (slots.length <= 2) return; // Keep at least 2 comparison slots
    setSlots((prev) => prev.filter((_, idx) => idx !== index));
  };

  const addSlot = () => {
    if (slots.length >= 3) return;
    const unusedCollege = colleges.find((c) => !slots.some((s) => s.collegeId === c.id)) || colleges[0];
    setSlots((prev) => [
      ...prev,
      { collegeId: unusedCollege.id, programmeId: unusedCollege.programmes[0]?.id || '' },
    ]);
  };

  const formatLakhs = (val: number | null | undefined) => (val ? `₹${(val / 100000).toFixed(2)} L` : 'Not Available');
  const formatLpa = (val: number | null | undefined) => (val ? `₹${val} LPA` : 'Not Available');

  return (
    <section id="compare" className="scroll-mt-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
      <div className="bg-[#123C35] text-white rounded-3xl p-6 sm:p-10 space-y-8 shadow-forest-elevated relative overflow-hidden">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-white/10 pb-6">
          <div className="space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#D9F36D] flex items-center gap-1.5">
              <Scale className="w-4 h-4 text-[#D9F36D]" />
              HEAD-TO-HEAD PROGRAMME DECISION ENGINE
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Compare Programmes Side by Side
            </h2>
            <p className="text-sm text-slate-300 max-w-xl">
              Compare up to 3 MMS and PGDM programmes across verified fees, official CET cutoffs, and audited placement benchmarks.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {slots.length < 3 && (
              <button
                type="button"
                onClick={addSlot}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold text-white transition-colors"
              >
                + Add 3rd Institute
              </button>
            )}
          </div>
        </div>

        {/* Dynamic 2-3 Column Comparison Grid */}
        <div className={`grid grid-cols-1 md:grid-cols-2 ${slots.length === 3 ? 'lg:grid-cols-3' : ''} gap-6 pt-2`}>
          {slots.map((slot, idx) => {
            const college = colleges.find((c) => c.id === slot.collegeId) || colleges[0];
            const programme = college?.programmes.find((p) => p.id === slot.programmeId) || college?.programmes[0];

            // Strictly isolated placement data (no cross-programme pollution)
            const placementResult = getIsolatedPlacementReport(
              programme?.placement_report,
              college?.placements,
              programme?.id || ''
            );
            const placement = placementResult.placement;

            // Strictly verified CET Round 1 Cutoff for this specific programme
            const round1Cutoff = getVerifiedCutoff(programme?.cutoffs, {
              programmeId: programme?.id || '',
              capRound: 1,
              entranceExam: 'MAH MBA CET',
              category: 'OPEN',
            });

            return (
              <div
                key={`${slot.collegeId}-${slot.programmeId}-${idx}`}
                className="rounded-2xl bg-white/5 border border-white/10 p-5 sm:p-6 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  {/* Selectors Row */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#D9F36D] uppercase">
                      Option {idx + 1}
                    </span>
                    {slots.length > 2 && (
                      <button
                        onClick={() => removeSlot(idx)}
                        className="text-white/60 hover:text-white p-1 rounded"
                        aria-label={`Remove slot ${idx + 1}`}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* College Select */}
                  <div>
                    <label className="text-[10px] text-slate-300 font-semibold block mb-1">
                      Institution:
                    </label>
                    <select
                      value={college?.id}
                      onChange={(e) => updateSlotCollege(idx, e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/20 text-xs font-bold text-white focus:outline-none cursor-pointer"
                    >
                      {colleges.map((c) => (
                        <option key={c.id} value={c.id} className="bg-[#123C35] text-white">
                          {c.short_code ? `${c.short_code} — ${c.name}` : c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Programme Select */}
                  <div>
                    <label className="text-[10px] text-slate-300 font-semibold block mb-1">
                      Target Programme:
                    </label>
                    <select
                      value={programme?.id}
                      onChange={(e) => updateSlotProgramme(idx, e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/20 text-xs font-semibold text-white focus:outline-none cursor-pointer"
                    >
                      {college?.programmes.map((p) => (
                        <option key={p.id} value={p.id} className="bg-[#123C35] text-white">
                          {p.degree_type} • {p.name} ({p.admission_route})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Programme Identity Capsule */}
                  <div className="p-2.5 rounded-xl bg-black/20 border border-white/10 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-white block">{programme?.name}</span>
                      <span className="text-[10px] text-slate-300 block">
                        Route: {programme?.admission_route} • {college?.city}
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-[#D9F36D] text-[#123C35]">
                      {programme?.degree_type}
                    </span>
                  </div>

                  {/* Head-to-Head Key Metric Cards */}
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2.5 rounded-xl bg-black/30 border border-white/5">
                      <span className="text-[9px] text-slate-400 block uppercase font-bold">Avg CTC</span>
                      <span className="text-xs sm:text-sm font-extrabold text-[#D9F36D] block mt-0.5">
                        {formatLpa(placement?.avg_salary_lpa)}
                      </span>
                      <span className="text-[8px] text-slate-400 block mt-0.5">
                        {placementResult.label}
                      </span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-black/30 border border-white/5">
                      <span className="text-[9px] text-slate-400 block uppercase font-bold">Total Fees</span>
                      <span className="text-xs sm:text-sm font-extrabold text-white block mt-0.5">
                        {formatLakhs(programme?.total_fees_inr)}
                      </span>
                      <span className="text-[8px] text-slate-400 block mt-0.5">
                        {programme?.fees_verification_status === 'verified' ? '✓ FRA Verified' : 'Standard'}
                      </span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-black/30 border border-white/5">
                      <span className="text-[9px] text-slate-400 block uppercase font-bold">CET Round 1</span>
                      <span className="text-xs sm:text-sm font-extrabold text-[#D9F36D] block mt-0.5">
                        {round1Cutoff ? `${round1Cutoff.percentile_cutoff.toFixed(2)}%` : 'Not Available'}
                      </span>
                      <span className="text-[8px] text-slate-400 block mt-0.5">
                        {round1Cutoff ? 'General / Open' : 'Direct / Merit'}
                      </span>
                    </div>
                  </div>

                  {/* Highlights */}
                  <div className="pt-1">
                    <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">
                      {college?.ttp_take_strengths?.[0] || 'Top rated MBA programme with verified faculty and industry network.'}
                    </p>
                  </div>
                </div>

                {/* Footer Link */}
                <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                  <span className="text-[10px] text-slate-400">
                    Intake: {programme?.seats_intake ? `${programme.seats_intake} seats` : 'TBA'}
                  </span>
                  <Link
                    href={`/colleges/${college?.slug}`}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#D9F36D] hover:underline"
                  >
                    <span>Full Profile</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
