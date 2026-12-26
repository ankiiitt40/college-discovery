'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CollegeWithDetails, Programme } from '@shared/types/database.types';
import { CollegeCard } from '@/components/CollegeCard';
import { QuickPreviewDrawer } from '@/components/QuickPreviewDrawer';
import { ArrowRight, Eye, Scale, X, ChevronUp, ChevronDown, Search, ShoppingBag, SlidersHorizontal } from 'lucide-react';
import { useToast } from '@/components/Toast';
import { useCompareStore, SelectedCompareProgramme } from '@/lib/stores/useCompareStore';
import { useCollegeCartStore } from '@/lib/stores/useCollegeCartStore';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';

interface CollegesDirectoryProps {
  colleges: CollegeWithDetails[];
}

export function CollegesDirectory({ colleges }: CollegesDirectoryProps) {
  const [previewCollege, setPreviewCollege] = useState<CollegeWithDetails | null>(null);
  const { warning, info, success } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCity, setSelectedCity] = useState('All');
  const [selectedExam, setSelectedExam] = useState('All');
  const [feeCeiling, setFeeCeiling] = useState('All');
  const [selectedCourse, setSelectedCourse] = useState('All');
  const [sortBy, setSortBy] = useState<'curated' | 'fee_asc' | 'avg_desc' | 'roi_desc'>('curated');

  const cartItems = useCollegeCartStore((s) => s.items);
  const addToCart = useCollegeCartStore((s) => s.addItem);
  const removeFromCart = useCollegeCartStore((s) => s.removeItem);
  const setCartOpen = useCollegeCartStore((s) => s.setOpen);

  const cities = Array.from(new Set(colleges.map((c) => c.city).filter(Boolean))).sort();
  const getProgExams = (p: any): string[] =>
    Array.from(new Set([
      ...(p?.accepted_exams || []),
      ...(p?.cutoffs || []).map((c: any) => c.entrance_exam).filter(Boolean),
    ]));

  const examCounts = ['MAH MBA CET', 'CAT', 'XAT', 'CMAT', 'GMAT', 'MAT'].map((ex) => ({
    exam: ex,
    count: colleges.filter((c) =>
      c.programmes?.some((p) => getProgExams(p).some((ae) => ae.toUpperCase().includes(ex.split(' ')[0])))
    ).length,
  }));

  const getFee = (c: CollegeWithDetails) => c.programmes?.[0]?.total_fees_inr ?? 0;
  const getAvg = (c: CollegeWithDetails) => (c.programmes?.[0]?.placement_report as any)?.average_ctc_lpa ?? (c.programmes?.[0]?.placement_report as any)?.average_ctc ?? 0;
  const getHighest = (c: CollegeWithDetails) => (c.programmes?.[0]?.placement_report as any)?.highest_ctc_lpa ?? (c.programmes?.[0]?.placement_report as any)?.highest_ctc ?? 0;

  const filteredColleges = colleges
    .filter((c) => {
      const q = searchTerm.trim().toLowerCase();
      if (q && !c.name.toLowerCase().includes(q) && !c.city.toLowerCase().includes(q) && !(c.short_code || '').toLowerCase().includes(q)) {
        return false;
      }
      if (selectedCity !== 'All' && c.city !== selectedCity) return false;
      if (selectedExam !== 'All') {
        const hasExam = c.programmes?.some((p) =>
          getProgExams(p).some((ae) => ae.toUpperCase().includes(selectedExam.split(' ')[0]))
        );
        if (!hasExam) return false;
      }
      if (selectedCourse !== 'All') {
        const hasCourse = c.programmes?.some((p) => (p.degree_type || '').toUpperCase() === selectedCourse);
        if (!hasCourse) return false;
      }
      if (feeCeiling !== 'All') {
        const feeLakhs = getFee(c) / 100000;
        if (feeLakhs > Number(feeCeiling)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'fee_asc') return (getFee(a) || 99999999) - (getFee(b) || 99999999);
      if (sortBy === 'avg_desc') return getAvg(b) - getAvg(a);
      if (sortBy === 'roi_desc') {
        const roiA = getFee(a) > 0 ? (getAvg(a) * 100000) / getFee(a) : 0;
        const roiB = getFee(b) > 0 ? (getAvg(b) * 100000) / getFee(b) : 0;
        return roiB - roiA;
      }
      return 0;
    });

  // Fetch live active application campaigns for programme-specific Apply CTAs
  const { data: campaignRes } = useQuery({
    queryKey: ['public-campaigns-all'],
    queryFn: async () => {
      const res = await fetch('/api/public/campaigns');
      return res.json();
    },
    staleTime: 2 * 60 * 1000,
  });
  const activeCampaigns = campaignRes?.campaigns || [];

  const selectedItems = useCompareStore((state) => state.selectedItems);
  const isTrayCollapsed = useCompareStore((state) => state.isTrayCollapsed);
  const addProgramme = useCompareStore((state) => state.addProgramme);
  const removeProgramme = useCompareStore((state) => state.removeProgramme);
  const clearAll = useCompareStore((state) => state.clearAll);
  const toggleTray = useCompareStore((state) => state.toggleTray);

  const handleToggleCompare = (college: CollegeWithDetails, targetProg?: Programme) => {
    const prog = targetProg || college.programmes[0];
    const isAlreadySelected = selectedItems.some((item) => item.programmeId === prog.id);

    if (isAlreadySelected) {
      removeProgramme(prog.id);
      info(`Removed ${college.short_code || college.name} (${prog.degree_type}) from comparison`);
      return;
    }

    if (selectedItems.length >= 3) {
      warning('You can compare up to 3 programmes. Remove one to add another.');
      return;
    }

    const newItem: SelectedCompareProgramme = {
      collegeId: college.id,
      collegeName: college.name,
      shortCode: college.short_code || college.name.substring(0, 6),
      programmeId: prog.id,
      programmeName: prog.name,
      degreeType: prog.degree_type,
      thumbnailUrl: college.logo_url || college.banner_url,
    };

    const added = addProgramme(newItem);
    if (added) {
      success(`Added ${newItem.shortCode} (${newItem.degreeType}) to comparison tray`);
    }
  };

  const handleRemoveSingle = (progId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const target = selectedItems.find((i) => i.programmeId === progId);
    removeProgramme(progId);
    if (target) {
      info(`Removed ${target.shortCode} from comparison`);
    }
  };

  const handleClearAll = () => {
    clearAll();
    info('Comparison tray cleared');
  };

  // Build valid target destination using URLSearchParams before fragment
  const compareHref = (() => {
    if (selectedItems.length === 0) return '/#compare';
    const params = new URLSearchParams();
    params.set('compare', selectedItems.map((i) => i.collegeId).join(','));
    params.set('programmes', selectedItems.map((i) => i.programmeId).join(','));
    return `/?${params.toString()}#compare`;
  })();

  return (
    <div className="space-y-6">
      {/* Top Horizontal Search, Filters & Sort Bar */}
      <div className="bg-white rounded-2xl border border-[#E2DDD2] p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs">
          <div className="lg:col-span-2 relative">
            <Search className="w-3.5 h-3.5 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search college or city..."
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#E2DDD2] outline-none focus:border-[#123C35]"
            />
          </div>
          <select
            value={selectedCity}
            onChange={(e) => setSelectedCity(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#E2DDD2] bg-white font-semibold"
          >
            <option value="All">City: Any</option>
            {cities.map((ct) => (
              <option key={ct} value={ct}>{ct}</option>
            ))}
          </select>
          <select
            value={selectedExam}
            onChange={(e) => setSelectedExam(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#E2DDD2] bg-white font-semibold"
          >
            <option value="All">Exam: Any</option>
            {['MAH MBA CET', 'CAT', 'XAT', 'CMAT', 'GMAT', 'MAT'].map((ex) => (
              <option key={ex} value={ex}>{ex}</option>
            ))}
          </select>
          <select
            value={feeCeiling}
            onChange={(e) => setFeeCeiling(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#E2DDD2] bg-white font-semibold"
          >
            <option value="All">Fee: Any</option>
            <option value="5">Under ₹5L</option>
            <option value="10">Under ₹10L</option>
            <option value="15">Under ₹15L</option>
            <option value="25">Under ₹25L</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="px-3 py-2 rounded-xl border border-[#E2DDD2] bg-white font-semibold"
          >
            <option value="curated">Sort: Curated</option>
            <option value="fee_asc">Sort: Fee ↑</option>
            <option value="avg_desc">Sort: Average ↓</option>
            <option value="roi_desc">Sort: ROI ↓</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#EFECE4] text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-bold text-[#556960] mr-1">{filteredColleges.length} colleges</span>
            {['All', 'MMS', 'PGDM', 'MBA'].map((course) => (
              <button
                key={course}
                type="button"
                onClick={() => setSelectedCourse(course)}
                className={`px-2.5 py-1 rounded-full font-bold border transition ${
                  selectedCourse === course
                    ? 'bg-[#123C35] text-white border-[#123C35]'
                    : 'bg-[#F7F5EF] text-[#556960] border-[#E2DDD2] hover:border-[#123C35]'
                }`}
              >
                {course === 'All' ? 'All Courses' : course}
              </button>
            ))}
          </div>
          {(searchTerm || selectedCity !== 'All' || selectedExam !== 'All' || feeCeiling !== 'All' || selectedCourse !== 'All' || sortBy !== 'curated') && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setSelectedCity('All');
                setSelectedExam('All');
                setFeeCeiling('All');
                setSelectedCourse('All');
                setSortBy('curated');
              }}
              className="text-[11px] font-bold text-[#E32636] hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Original 3-Column College Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredColleges.map((college) => {
          const primaryProg = college.programmes[0];
          const isComparing = selectedItems.some((i) => i.collegeId === college.id);
          const inCart = cartItems.some((i) => i.collegeId === college.id);

          return (
            <div key={college.id} className="relative group flex flex-col justify-between">
              <CollegeCard college={college} campaigns={activeCampaigns} />

              {/* Action Buttons beneath card */}
              <div className="mt-2.5 flex items-center justify-between gap-2 px-1">
                <button
                  type="button"
                  onClick={() => setPreviewCollege(college)}
                  className="flex-1 py-2 px-3 rounded-xl bg-white border border-[#E2DDD2] hover:bg-[#FAF8F5] text-xs font-bold text-[#123C35] flex items-center justify-center gap-1.5 transition-all shadow-xs active:scale-98"
                >
                  <Eye className="w-3.5 h-3.5 text-[#123C35]" />
                  <span>Quick View</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleToggleCompare(college, primaryProg)}
                  className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs active:scale-98 border ${
                    isComparing
                      ? 'bg-[#123C35] text-white border-[#123C35]'
                      : 'bg-white text-[#6B7280] border-[#E2DDD2] hover:text-[#123C35] hover:bg-[#FAF8F5]'
                  }`}
                  aria-label={isComparing ? 'Remove from comparison' : 'Add to comparison'}
                >
                  <Scale className="w-3.5 h-3.5" />
                  <span>{isComparing ? 'Selected' : 'Compare'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (inCart) {
                      removeFromCart(college.id);
                      info(`Removed ${college.short_code || college.name} from Cart`);
                    } else {
                      addToCart({
                        collegeId: college.id,
                        collegeName: college.name,
                        shortCode: college.short_code || college.name.slice(0, 8),
                        city: college.city,
                        programmeName: primaryProg?.degree_type,
                      });
                      success(`Added ${college.short_code || college.name} to Brightwayz Cart`);
                      setCartOpen(true);
                    }
                  }}
                  className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs active:scale-98 border ${
                    inCart
                      ? 'bg-[#D9F36D] text-[#123C35] border-[#123C35]'
                      : 'bg-[#123C35] text-white border-[#123C35] hover:bg-[#1B544B]'
                  }`}
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>{inCart ? 'In Cart' : 'Cart'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Floating Comparison Tray (Sticky persistent tray passing selected IDs with Motion) */}
      <AnimatePresence>
        {selectedItems.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.95 }}
            transition={{ type: 'spring', damping: 25, stiffness: 350 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-[#123C35] text-white rounded-2xl shadow-2xl border border-white/20 max-w-2xl w-[92vw] overflow-hidden"
          >
          {/* Header Row / Mobile Toggle */}
          <div className="px-5 py-3 flex items-center justify-between bg-black/20 border-b border-white/10">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#D9F36D] animate-pulse" />
              <span className="text-xs font-extrabold uppercase tracking-wider text-white">
                Comparing Programmes ({selectedItems.length}/3)
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={toggleTray}
                className="text-white/70 hover:text-white p-1 rounded sm:hidden"
                aria-label={isTrayCollapsed ? 'Expand comparison tray' : 'Collapse comparison tray'}
              >
                {isTrayCollapsed ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              <button
                onClick={handleClearAll}
                className="text-[11px] text-white/60 hover:text-[#D9F36D] underline font-medium transition-colors"
              >
                Clear all
              </button>
            </div>
          </div>

          {/* Tray Body */}
          {!isTrayCollapsed && (
            <div className="p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
              {/* Selected Items Chips */}
              <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto py-1 scrollbar-none">
                {selectedItems.map((item) => (
                  <div
                    key={item.programmeId}
                    className="flex items-center gap-2 bg-white/10 hover:bg-white/15 px-3 py-1.5 rounded-xl border border-white/15 text-xs flex-shrink-0 transition-colors"
                  >
                    <span className="font-bold text-[#D9F36D]">{item.shortCode}</span>
                    <span className="text-white/80 text-[11px]">({item.degreeType})</span>
                    <button
                      onClick={(e) => handleRemoveSingle(item.programmeId, e)}
                      className="ml-1 p-0.5 rounded-full hover:bg-white/20 text-white/70 hover:text-white transition-colors"
                      aria-label={`Remove ${item.shortCode}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}

                {selectedItems.length < 3 && (
                  <span className="text-[11px] text-white/40 italic px-2 hidden md:inline">
                    + Add {3 - selectedItems.length} more
                  </span>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 w-full sm:w-auto justify-end flex-shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/10">
                <Link
                  href={compareHref}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-[#D9F36D] text-[#123C35] font-extrabold text-xs flex items-center justify-center gap-1.5 hover:bg-[#c8e658] transition-colors shadow-sm"
                >
                  <span>Launch Comparison</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quick College Preview Drawer */}
      <QuickPreviewDrawer
        college={previewCollege}
        isOpen={Boolean(previewCollege)}
        onClose={() => setPreviewCollege(null)}
        onToggleCompare={(progId) => {
          if (previewCollege) {
            const p = previewCollege.programmes.find((x) => x.id === progId);
            handleToggleCompare(previewCollege, p);
          }
        }}
        isComparing={
          previewCollege ? selectedItems.some((i) => i.collegeId === previewCollege.id) : false
        }
      />
    </div>
  );
}
