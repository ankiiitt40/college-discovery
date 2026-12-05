'use client';

import React, { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ArrowRight, ShieldCheck, Award, MapPin, Scale, Bookmark, ExternalLink } from 'lucide-react';
import { CollegeWithDetails, Programme } from '@shared/types/database.types';
import { useToast } from '@/components/Toast';
import { getVerifiedCutoff, getIsolatedPlacementReport } from '@/lib/verifiedDataSelectors';
import { useCompareStore } from '@/lib/stores/useCompareStore';
import { useApplicationDrawerStore } from '@/lib/stores/useApplicationDrawerStore';

interface QuickPreviewDrawerProps {
  college: CollegeWithDetails | null;
  isOpen: boolean;
  onClose: () => void;
  onToggleCompare?: (programmeId: string) => void;
  isComparing?: boolean;
}

export function QuickPreviewDrawer({
  college,
  isOpen,
  onClose,
  onToggleCompare,
  isComparing = false,
}: QuickPreviewDrawerProps) {
  const { selectedItems, addProgramme, removeProgramme } = useCompareStore();
  const [selectedProgId, setSelectedProgId] = useState<string>('');
  const [isSaved, setIsSaved] = useState(false);
  const { success, info } = useToast();
  const drawerRef = useRef<HTMLDivElement>(null);
  const previouslyFocusedElement = useRef<HTMLElement | null>(null);

  // Sync selected programme when college changes
  useEffect(() => {
    if (college && college.programmes?.length > 0) {
      setSelectedProgId(college.programmes[0].id);
    }
  }, [college]);

  // Focus trapping and Escape key management
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();

      // Simple focus trap
      if (e.key === 'Tab' && drawerRef.current) {
        const focusable = drawerRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          last.focus();
          e.preventDefault();
        } else if (!e.shiftKey && document.activeElement === last) {
          first.focus();
          e.preventDefault();
        }
      }
    };

    if (isOpen) {
      previouslyFocusedElement.current = document.activeElement as HTMLElement;
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);

      // Focus first focusable element inside drawer
      setTimeout(() => {
        if (drawerRef.current) {
          const firstBtn = drawerRef.current.querySelector<HTMLElement>('button');
          firstBtn?.focus();
        }
      }, 50);
    }

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
      if (previouslyFocusedElement.current) {
        previouslyFocusedElement.current.focus();
      }
    };
  }, [isOpen, onClose]);

  if (!isOpen || !college) return null;

  // Selected Programme joined strictly to its own verified cutoffs and placement
  const activeProg =
    college.programmes?.find((p) => p.id === selectedProgId) || college.programmes?.[0];

  // Programme-specific placement or institutional fallback clearly labeled
  const placementResult = getIsolatedPlacementReport(
    activeProg?.placement_report,
    college.placements,
    activeProg?.id || ''
  );
  const progPlacement = placementResult.placement;

  const isFeesVerified = activeProg?.fees_verification_status === 'verified';

  // Strict verified CET Round 1 General Open Cutoff
  const generalCutoff = getVerifiedCutoff(activeProg?.cutoffs, {
    programmeId: activeProg?.id || '',
    capRound: 1,
    entranceExam: 'MAH MBA CET',
    category: 'OPEN',
  });

  const formatLakhs = (val: number | null | undefined) => {
    if (!val) return 'Not Available';
    return `₹${(val / 100000).toFixed(2)} L`;
  };

  const formatLpa = (val: number | null | undefined) => {
    if (!val) return 'Not Available';
    return `₹${val} LPA`;
  };

  const handleSaveToggle = () => {
    setIsSaved(!isSaved);
    if (!isSaved) {
      success(`Saved ${college.short_code || college.name} to your shortlist`);
    } else {
      info(`Removed ${college.short_code || college.name} from shortlist`);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="drawer-college-title"
          className="fixed inset-0 z-50 flex justify-end"
        >
          {/* Motion Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Motion Drawer Surface */}
          <motion.div
            ref={drawerRef}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            className="relative w-full max-w-lg bg-[#FAF8F5] text-[#172126] h-full shadow-2xl flex flex-col z-10 border-l border-[#E2DDD2] overflow-hidden"
          >
        {/* Drawer Header */}
        <div className="px-6 py-4 bg-white border-b border-[#E2DDD2] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#E4EDE6] text-[#123C35]">
              {college.short_code || 'TTP Portal'}
            </span>
            <span className="text-xs text-[#6B7280] font-semibold flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#123C35]" />
              {college.city}, {college.state}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleSaveToggle}
              className={`p-2 rounded-xl border transition-colors ${
                isSaved
                  ? 'bg-[#123C35] text-[#D9F36D] border-[#123C35]'
                  : 'bg-white text-[#6B7280] border-[#E2DDD2] hover:bg-[#FAF8F5]'
              }`}
              aria-label="Bookmark college"
            >
              <Bookmark className="w-4 h-4 fill-current" />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-[#6B7280] hover:text-[#172126] hover:bg-[#F3EFE6] transition-colors"
              aria-label="Close preview drawer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Main Title & Accreditation */}
          <div>
            <h3 id="drawer-college-title" className="text-2xl font-extrabold text-[#172126] tracking-tight leading-tight">
              {college.name}
            </h3>
            <div className="text-xs text-[#6B7280] mt-1.5 flex flex-wrap items-center gap-2">
              <span className="font-semibold text-[#172126]">
                Accreditation: {college.accreditation || 'Not Available'}
              </span>
              <span>•</span>
              {college.website_url && (
                <a
                  href={college.website_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#123C35] font-semibold hover:underline flex items-center gap-1"
                >
                  <span>Official Portal</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>

          {/* Programme Selector (If institution offers multiple programmes like MMS vs PGDM) */}
          {college.programmes && college.programmes.length > 1 && (
            <div className="bg-white p-3.5 rounded-2xl border border-[#E2DDD2] space-y-2">
              <label htmlFor="prog-select" className="text-[11px] font-bold text-[#123C35] uppercase tracking-wider block">
                Select Programme to Preview ({college.programmes.length} available)
              </label>
              <select
                id="prog-select"
                value={activeProg?.id}
                onChange={(e) => setSelectedProgId(e.target.value)}
                className="w-full text-xs font-bold text-[#172126] bg-[#FAF8F5] border border-[#E2DDD2] rounded-xl px-3 py-2 focus:outline-none focus:ring-1 focus:ring-[#123C35]"
              >
                {college.programmes.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.degree_type} • {p.admission_route})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Key Metrics Grid - Programme Specific */}
          <div className="grid grid-cols-3 gap-3">
            {/* Avg CTC */}
            <div className="bg-white p-3.5 rounded-2xl border border-[#E2DDD2] text-center">
              <span className="text-[10px] uppercase font-bold text-[#6B7280] block">Average CTC</span>
              <span className="text-sm font-extrabold text-[#123C35] mt-1 block">
                {formatLpa(progPlacement?.avg_salary_lpa)}
              </span>
              <span className="text-[9px] text-[#6B7280] mt-0.5 block">
                {placementResult.label}
              </span>
            </div>

            {/* Total Fees */}
            <div className="bg-white p-3.5 rounded-2xl border border-[#E2DDD2] text-center">
              <span className="text-[10px] uppercase font-bold text-[#6B7280] block">Total Fees</span>
              <span className="text-sm font-extrabold text-[#123C35] mt-1 block">
                {formatLakhs(activeProg?.total_fees_inr)}
              </span>
              <span className="text-[9px] text-[#6B7280] mt-0.5 block">
                {isFeesVerified ? (
                  <span className="text-emerald-700 font-bold">✓ FRA Approved</span>
                ) : (
                  'Interim/FRA'
                )}
              </span>
            </div>

            {/* Cutoff */}
            <div className="bg-white p-3.5 rounded-2xl border border-[#E2DDD2] text-center">
              <span className="text-[10px] uppercase font-bold text-[#6B7280] block">CET Round 1</span>
              <span className="text-sm font-extrabold text-[#123C35] mt-1 block">
                {generalCutoff ? `${generalCutoff.percentile_cutoff.toFixed(2)}%` : 'Not Available'}
              </span>
              <span className="text-[9px] text-[#6B7280] mt-0.5 block">
                {generalCutoff?.verification_status === 'verified' ? (
                  <span className="text-emerald-700 font-bold">✓ CET Cell Official</span>
                ) : (
                  'Home Univ / Open'
                )}
              </span>
            </div>
          </div>

          {/* Selected Programme Summary */}
          {activeProg && (
            <div className="bg-white p-4 rounded-2xl border border-[#E2DDD2] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-[#123C35] uppercase tracking-wider">
                  Programme Structure & Pathway
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#FAF8F5] text-[#172126] border border-[#E2DDD2]">
                  {activeProg.degree_type} • {activeProg.admission_route}
                </span>
              </div>
              <div className="text-sm font-bold text-[#172126]">{activeProg.name}</div>
              <div className="grid grid-cols-2 gap-3 pt-1 text-xs text-[#6B7280] border-t border-[#EFECE4]">
                <div>
                  <span className="block font-semibold">Sanctioned Intake:</span>
                  <span className="font-bold text-[#172126]">{activeProg.seats_intake ? `${activeProg.seats_intake} seats` : 'Not Available'}</span>
                </div>
                <div>
                  <span className="block font-semibold">Highest Salary:</span>
                  <span className="font-bold text-[#172126]">{formatLpa(progPlacement?.highest_salary_lpa)}</span>
                </div>
              </div>
            </div>
          )}

          {/* TTP Mentorship Take (Clearly Distinguished from Official Records) */}
          {college.ttp_take_strengths && college.ttp_take_strengths.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-[#123C35]" />
                <h4 className="text-xs font-bold text-[#123C35] uppercase tracking-wider">
                  TTP Mentor Editorial Assessment
                </h4>
              </div>
              <ul className="space-y-2">
                {college.ttp_take_strengths.slice(0, 3).map((h, i) => (
                  <li key={i} className="text-xs text-[#172126] flex items-start gap-2 bg-white p-2.5 rounded-xl border border-[#EFECE4]">
                    <span className="text-[#123C35] font-bold">✓</span>
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Action Footer */}
        <div className="p-5 bg-white border-t border-[#E2DDD2] flex items-center gap-3">
          {activeProg && (
            <button
              onClick={() => {
                if (onToggleCompare) {
                  onToggleCompare(activeProg.id);
                } else {
                  const inStore = selectedItems.some((i) => i.programmeId === activeProg.id);
                  if (inStore) {
                    removeProgramme(activeProg.id);
                    info(`Removed ${activeProg.degree_type} from comparison tray`);
                  } else {
                    const added = addProgramme({
                      collegeId: college.id,
                      collegeName: college.name,
                      shortCode: college.short_code || college.name,
                      programmeId: activeProg.id,
                      programmeName: activeProg.name,
                      degreeType: activeProg.degree_type,
                      thumbnailUrl: college.logo_url || college.banner_url,
                    });
                    if (added) {
                      success(`Added ${activeProg.degree_type} to comparison tray`);
                    } else {
                      info('Comparison tray limit reached (max 3 programmes)');
                    }
                  }
                }
              }}
              className={`py-3 px-3.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-colors ${
                selectedItems.some((i) => i.programmeId === activeProg.id) || isComparing
                  ? 'bg-[#123C35] text-white border-[#123C35]'
                  : 'bg-[#FAF8F5] text-[#123C35] border-[#E2DDD2] hover:bg-[#EFECE4]'
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              <span>
                {selectedItems.some((i) => i.programmeId === activeProg.id) || isComparing
                  ? 'In Tray'
                  : 'Compare'}
              </span>
            </button>
          )}

          <Link
            href={`/colleges/${college.slug}`}
            className="py-3 px-4 rounded-xl bg-[#123C35] text-white text-xs font-bold text-center hover:bg-[#1B544B] transition-colors flex items-center justify-center gap-1.5 shadow-sm"
          >
            <span>Profile</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#D9F36D]" />
          </Link>

          {activeProg && (
            <button
              type="button"
              onClick={() => {
                onClose();
                useApplicationDrawerStore.getState().openDrawer({
                  college,
                  programme: activeProg,
                  ctaPlacement: 'quick_preview_drawer',
                  sourcePage: typeof window !== 'undefined' ? window.location.pathname : 'colleges',
                });
              }}
              className="flex-1 py-3 px-4 rounded-xl bg-[#D9F36D] text-[#123C35] text-xs font-extrabold text-center hover:bg-[#cce856] transition-colors flex items-center justify-center gap-1.5 shadow-sm border border-[#123C35]/15"
            >
              <span>{activeProg.admission_route === 'CAP' ? 'CAP Assistance' : 'Apply Now'}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
