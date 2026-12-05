'use client';

import React from 'react';
import { CollegeWithDetails, Programme } from '@shared/types/database.types';
import { useApplicationDrawerStore, resolveProgrammeCta } from '@/lib/stores/useApplicationDrawerStore';
import { ArrowUpRight } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';

export function ProgrammeApplyButton({
  college,
  programme,
  placement = 'college_profile',
}: {
  college: CollegeWithDetails;
  programme: Programme;
  placement?: string;
}) {
  const openDrawer = useApplicationDrawerStore((s) => s.openDrawer);

  const { data } = useQuery({
    queryKey: ['public-campaigns', college.id],
    queryFn: async () => {
      const res = await fetch(`/api/public/campaigns?collegeId=${encodeURIComponent(college.id)}`);
      return res.json();
    },
    staleTime: 2 * 60 * 1000,
  });

  const cta = resolveProgrammeCta(programme, data?.campaigns || []);

  return (
    <button
      type="button"
      disabled={cta.disabled}
      onClick={() => {
        if (cta.variant === 'external' && cta.campaign?.official_apply_url) {
          window.open(cta.campaign.official_apply_url, '_blank', 'noopener,noreferrer');
          return;
        }
        openDrawer({
          college,
          programme,
          campaign: cta.campaign,
          ctaPlacement: placement,
          sourcePage: `/colleges/${college.slug}`,
        });
      }}
      className={`w-full py-2.5 px-4 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-all active:scale-98 ${
        cta.disabled
          ? 'bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed'
          : cta.variant === 'cap'
          ? 'bg-[#123C35] text-white hover:bg-[#1B544B]'
          : 'bg-[#D9F36D] text-[#123C35] hover:bg-[#cce856] border border-[#123C35]/15'
      }`}
    >
      <span>{cta.label}</span>
      {!cta.disabled && <ArrowUpRight className="w-3.5 h-3.5" />}
    </button>
  );
}
