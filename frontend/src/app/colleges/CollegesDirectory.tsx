'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CollegeWithDetails, Programme } from '@shared/types/database.types';
import { CollegeCard } from '@/components/CollegeCard';
import { QuickPreviewDrawer } from '@/components/QuickPreviewDrawer';
import { ArrowRight, Eye, Scale, X, ChevronUp, ChevronDown } from 'lucide-react';
import { useToast } from '@/components/Toast';
import { useCompareStore, SelectedCompareProgramme } from '@/lib/stores/useCompareStore';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';

interface CollegesDirectoryProps {
  colleges: CollegeWithDetails[];
}

export function CollegesDirectory({ colleges }: CollegesDirectoryProps) {
  const [previewCollege, setPreviewCollege] = useState<CollegeWithDetails | null>(null);
  const { warning, info, success } = useToast();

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
      {/* College Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {colleges.map((college) => {
          const primaryProg = college.programmes[0];
          const isComparing = selectedItems.some((i) => i.collegeId === college.id);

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
                  className={`py-2 px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs active:scale-98 border ${
                    isComparing
                      ? 'bg-[#123C35] text-white border-[#123C35]'
                      : 'bg-white text-[#6B7280] border-[#E2DDD2] hover:text-[#123C35] hover:bg-[#FAF8F5]'
                  }`}
                  aria-label={isComparing ? 'Remove from comparison' : 'Add to comparison'}
                >
                  <Scale className="w-3.5 h-3.5" />
                  <span>{isComparing ? 'Selected' : 'Compare'}</span>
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
