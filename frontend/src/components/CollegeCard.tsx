'use client';

import React, { useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import { formatCetPercentile } from '@/lib/formatters';
import { CollegeWithDetails } from '@shared/types/database.types';
import { useCollegeCartStore } from '@/lib/stores/useCollegeCartStore';
import {
  MapPin,
  ShoppingBag,
  RotateCw,
  RotateCcw,
  ArrowRight,
  TrendingUp,
  Wallet,
  ShieldCheck,
  Building,
  Bookmark,
  Share2,
  Check,
} from 'lucide-react';
import { useToast } from '@/components/Toast';
import { getIsolatedPlacementReport, getVerifiedCutoff } from '@/lib/verifiedDataSelectors';
import { useCompareStore } from '@/lib/stores/useCompareStore';
import { useApplicationDrawerStore, resolveProgrammeCta } from '@/lib/stores/useApplicationDrawerStore';
import { Scale, ArrowUpRight } from 'lucide-react';
import { ApplicationCampaign } from '@shared/types/application.types';

interface CollegeCardProps {
  college: CollegeWithDetails;
  campaigns?: ApplicationCampaign[];
  onOpenLeadModal?: (college: CollegeWithDetails) => void;
  isBookmarked?: boolean;
  onToggleBookmark?: (collegeId: string) => void;
}

export function CollegeCard({
  college,
  campaigns = [],
  onOpenLeadModal,
  isBookmarked = false,
  onToggleBookmark,
}: CollegeCardProps) {
  const openApplicationDrawer = useApplicationDrawerStore((state) => state.openDrawer);
  // Target the Non-CAP/Direct programme for direct application CTA when dual-track exists, else primary programme
  const directOrPrimaryProg =
    college.programmes.find((p) => p.admission_route === 'Non-CAP' || p.admission_route === 'Both') ||
    college.programmes[0];
  const ctaConfig = resolveProgrammeCta(directOrPrimaryProg, campaigns);
  const [isFlipped, setIsFlipped] = useState(false);
  const [copied, setCopied] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const [transformStyle, setTransformStyle] = useState('');
  const { success, info } = useToast();
  const { selectedItems, addProgramme, removeProgramme } = useCompareStore();

  const primaryProgramme = college.programmes[0];
  const secondaryProgramme = college.programmes[1];
  const isDualTrack = college.programmes.length > 1;

  const formatLakhs = (val: number | null | undefined) => {
    if (!val) return '—';
    return `₹${(val / 100000).toFixed(1)} L`;
  };

  const formatLpa = (val: number | null | undefined) => {
    if (!val) return '—';
    return `₹${val} LPA`;
  };

  const isolatedPlacementResult = primaryProgramme
    ? getIsolatedPlacementReport(primaryProgramme.placement_report, college.placements, primaryProgramme.id, true)
    : { placement: null, label: 'Not Available', isProgrammeSpecific: false, isVerified: false };
  const placement = isolatedPlacementResult.placement;

  const verifiedCutoff = primaryProgramme
    ? getVerifiedCutoff(primaryProgramme.cutoffs, {
        programmeId: primaryProgramme.id,
        entranceExam: 'MAH MBA CET',
        capRound: 1,
        category: 'OPEN',
      })
    : null;
  const openCutoff = verifiedCutoff ? formatCetPercentile(verifiedCutoff.percentile_cutoff).replace('%', '') : null;

  // Real campus photography fallback mapping
  const campusImages: Record<string, string> = {
    'jbims-mumbai': 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&q=80',
    'simsree-mumbai': 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=800&q=80',
    'welingkar-weschool-mumbai': 'https://images.unsplash.com/photo-1498243691581-b145c3f54a5a?w=800&q=80',
    'nl-dalmia-mumbai': 'https://images.unsplash.com/photo-1525921429624-479b6a26d84d?w=800&q=80',
    'pumba-pune': 'https://images.unsplash.com/photo-1562774053-701939374585?w=800&q=80',
  };

  const heroImage =
    college.banner_url ||
    campusImages[college.slug] ||
    'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&q=80';

  const rafId = useRef<number | null>(null);

  // Smooth Cursor-Responsive 3D Tilt with requestAnimationFrame & reduced-motion awareness
  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const card = cardRef.current;
    if (!card) return;

    if (rafId.current) cancelAnimationFrame(rafId.current);

    rafId.current = requestAnimationFrame(() => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const rotateX = ((y - centerY) / centerY) * -5.0; // Subtle, elegant tilt
      const rotateY = ((x - centerX) / centerX) * 5.0;
      card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.01, 1.01, 1.01)`;
    });
  }, []);

  const handleMouseLeave = useCallback(() => {
    if (rafId.current) cancelAnimationFrame(rafId.current);
    const card = cardRef.current;
    if (card) {
      card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
    }
  }, []);

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (typeof window !== 'undefined') {
      const url = `${window.location.origin}/colleges/${college.slug}`;
      try {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        success(`Copied share link for ${college.short_code || college.name}`);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        // Fallback or permission rejection
        setCopied(false);
      }
    }
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ transition: 'transform 0.15s ease-out' }}
      className="perspective-1000 w-full min-h-[500px] flex will-change-transform"
    >
      <div
        className={`relative w-full transition-transform duration-700 transform-style-3d flex flex-col ${
          isFlipped ? 'rotate-y-180' : ''
        }`}
      >
        {/* ================================================================= */}
        {/* FRONT SIDE (Editorial, Photography-Led, High-Density Intelligence) */}
        {/* ================================================================= */}
        <div className="card-shine backface-hidden w-full flex-1 rounded-2xl bg-white border border-[#E2DDD2] shadow-card hover:shadow-card-hover hover:border-[#123C35]/40 transition-all flex flex-col justify-between overflow-hidden">
          <div>
            {/* 1. Real Campus Photography Header */}
            <div className="relative h-44 w-full bg-[#172126] overflow-hidden group">
              <img
                src={heroImage}
                alt={college.name}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#172126]/80 via-transparent to-black/20" />

              {/* Institution Logo & Shortcode (Fixed overflow clamping) */}
              <div className="absolute top-3.5 left-3.5 flex items-center gap-2">
                <div className="min-w-[2.5rem] max-w-[115px] px-2.5 h-9 rounded-xl bg-white shadow-md flex items-center justify-center font-bold text-ttp-forest text-[11px] border border-gray-100 truncate">
                  {college.short_code || college.name.substring(0, 6)}
                </div>
              </div>

              {/* Top Right Actions: Verified Pill & Elastic Share/Bookmark */}
              <div className="absolute top-3.5 right-3.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleShare}
                  aria-label="Share college"
                  className="w-8 h-8 rounded-full bg-black/40 backdrop-blur-md text-white/90 hover:text-white hover:bg-black/60 transition-all flex items-center justify-center border border-white/20 active:scale-95"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-[#D9F36D]" /> : <Share2 className="w-3.5 h-3.5" />}
                </button>

                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#123C35] text-white border border-white/20 shadow-sm">
                  <ShieldCheck className="w-3 h-3 text-[#D9F36D]" />
                  Verified
                </span>
              </div>

              {/* Location Badge on Image */}
              <div className="absolute bottom-3 left-3.5 flex items-center gap-1 text-white/90 text-xs font-medium">
                <MapPin className="w-3.5 h-3.5 text-[#D9F36D]" />
                <span>{college.city}, Maharashtra</span>
              </div>
            </div>

            {/* 2. College Name & Degree Badges */}
            <div className="p-5 pb-3 space-y-3">
              <div>
                <h3 className="font-bold text-[#172126] text-lg leading-snug line-clamp-2">
                  {college.name}
                </h3>
                {college.accreditation && (
                  <p className="text-[11px] text-ttp-muted mt-0.5 truncate">{college.accreditation}</p>
                )}
              </div>

              {/* Programme Routes (MMS vs PGDM) */}
              <div className="flex flex-wrap items-center gap-1.5">
                {college.programmes.map((p) => (
                  <span
                    key={p.id}
                    className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                      p.admission_route === 'CAP'
                        ? 'bg-[#E4EDE6] text-[#123C35]'
                        : 'bg-[#F7F5EF] text-[#6B7280] border border-[#E2DDD2]'
                    }`}
                  >
                    {p.degree_type} • {p.admission_route === 'CAP' ? 'CAP Route' : 'Direct'}
                  </span>
                ))}
              </div>

              {/* 3. Essential Metrics Deck with Tabular Numerals */}
              <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-[#FAF8F5] border border-[#EFECE4] text-center font-tabular">
                <div className="space-y-0.5">
                  <span className="text-[10px] uppercase font-bold text-ttp-muted tracking-wider block">
                    Avg CTC
                  </span>
                  <span className="text-sm font-black text-ttp-forest block">
                    {formatLpa(placement?.avg_salary_lpa)}
                  </span>
                  <span className="text-[9px] text-ttp-muted">Batch 2024</span>
                </div>

                <div className="space-y-0.5 border-x border-[#E2DDD2]">
                  <span className="text-[10px] uppercase font-bold text-ttp-muted tracking-wider block">
                    Total Fees
                  </span>
                  <span className="text-sm font-black text-[#172126] block">
                    {formatLakhs(primaryProgramme?.total_fees_inr)}
                  </span>
                  <span className="text-[9px] text-ttp-muted">{primaryProgramme?.degree_type}</span>
                </div>

                <div className="space-y-0.5">
                  <span className="text-[10px] uppercase font-bold text-ttp-muted tracking-wider block">
                    Round 1
                  </span>
                  <span className="text-sm font-black text-ttp-forest block">
                    {openCutoff ? `${openCutoff}%` : 'Profile'}
                  </span>
                  <span className="text-[9px] text-ttp-muted">OPEN Cutoff</span>
                </div>
              </div>

              {/* Dual-Track MMS vs PGDM Callout if Applicable */}
              {isDualTrack && secondaryProgramme && (
                <div className="text-[11px] p-2.5 rounded-lg bg-[#F7F5EF] border border-[#E2DDD2] flex items-center justify-between text-[#172126]">
                  <span className="font-medium text-ttp-muted">
                    Also offers <strong className="text-[#172126]">{secondaryProgramme.degree_type}</strong>
                  </span>
                  <span className="font-bold text-ttp-forest">{formatLakhs(secondaryProgramme.total_fees_inr)}</span>
                </div>
              )}
            </div>
          </div>

          {/* 4. Action Row with Flip Trigger */}
          <div className="p-5 pt-3 border-t border-[#EFECE4] flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setIsFlipped(true)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-ttp-forest hover:text-ttp-forestLight transition-colors"
            >
              <span>Editorial verdict</span>
              <RotateCw className="w-3.5 h-3.5 text-ttp-muted" />
            </button>

            <div className="flex items-center gap-1.5 flex-wrap justify-end">
              {primaryProgramme && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    const isSelected = selectedItems.some((i) => i.programmeId === primaryProgramme.id);
                    if (isSelected) {
                      removeProgramme(primaryProgramme.id);
                      info(`Removed ${primaryProgramme.degree_type} from compare tray`);
                    } else {
                      const added = addProgramme({
                        collegeId: college.id,
                        collegeName: college.name,
                        shortCode: college.short_code || college.name,
                        programmeId: primaryProgramme.id,
                        programmeName: primaryProgramme.name,
                        degreeType: primaryProgramme.degree_type,
                        thumbnailUrl: college.logo_url || college.banner_url,
                      });
                      if (added) {
                        success(`Added ${college.short_code || college.name} to comparison tray`);
                      } else {
                        info('Comparison limit reached (max 3 programmes)');
                      }
                    }
                  }}
                  className={`p-2 rounded-lg text-xs font-semibold border transition-all active:scale-95 inline-flex items-center gap-1 ${
                    selectedItems.some((i) => i.programmeId === primaryProgramme.id)
                      ? 'bg-[#123C35] text-white border-[#123C35]'
                      : 'bg-[#FAF8F5] text-[#123C35] border-[#E2DDD2] hover:bg-[#EFECE4]'
                  }`}
                  title="Compare this college"
                >
                  <Scale className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  const { items, addItem, removeItem, setOpen } = useCollegeCartStore.getState();
                  const inCart = items.some((i) => i.collegeId === college.id);
                  if (inCart) {
                    removeItem(college.id);
                    info(`Removed ${college.short_code || college.name} from Cart`);
                  } else {
                    addItem({
                      collegeId: college.id,
                      collegeName: college.name,
                      shortCode: college.short_code || college.name.slice(0, 8),
                      city: college.city,
                      programmeName: primaryProgramme?.degree_type,
                    });
                    success(`Added ${college.short_code || college.name} to Brightwayz Cart`);
                    setOpen(true);
                  }
                }}
                className="px-2.5 py-2 rounded-lg bg-[#D9F36D] text-[#123C35] border border-[#123C35]/20 text-xs font-extrabold hover:bg-[#c8e358] transition-all active:scale-95 inline-flex items-center gap-1"
                title="Add to Brightwayz Cart"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>+ Cart</span>
              </button>
              <Link
                href={`/colleges/${college.slug}`}
                className="px-3 py-2 rounded-lg bg-[#FAF8F5] border border-[#E2DDD2] text-[#123C35] text-xs font-semibold hover:bg-[#EFECE4] transition-all active:scale-95 inline-flex items-center gap-1"
              >
                <span>Details</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
              <button
                type="button"
                disabled={ctaConfig.disabled}
                onClick={(e) => {
                  e.stopPropagation();
                  if (ctaConfig.variant === 'external' && ctaConfig.campaign?.official_apply_url) {
                    window.open(ctaConfig.campaign.official_apply_url, '_blank', 'noopener,noreferrer');
                    return;
                  }
                  if (ctaConfig.variant === 'cap' && !ctaConfig.campaign) {
                    openApplicationDrawer({
                      college,
                      programme: directOrPrimaryProg,
                      campaign: null,
                      ctaPlacement: 'card_cap_assistance',
                      sourcePage: typeof window !== 'undefined' ? window.location.pathname : 'colleges',
                    });
                    return;
                  }
                  openApplicationDrawer({
                    college,
                    programme: directOrPrimaryProg,
                    campaign: ctaConfig.campaign,
                    ctaPlacement: 'card_apply_cta',
                    sourcePage: typeof window !== 'undefined' ? window.location.pathname : 'colleges',
                  });
                }}
                className={`px-3 py-2 rounded-lg text-xs font-extrabold transition-all active:scale-95 inline-flex items-center gap-1 shadow-xs ${
                  ctaConfig.disabled
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200'
                    : ctaConfig.variant === 'cap'
                    ? 'bg-[#123C35] text-white hover:bg-[#1B544B]'
                    : 'bg-[#D9F36D] text-[#123C35] hover:bg-[#cce856] border border-[#123C35]/15'
                }`}
              >
                <span>{ctaConfig.label === 'View CAP Process' ? 'CAP Guide' : ctaConfig.label}</span>
                {!ctaConfig.disabled && <ArrowUpRight className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>

        {/* ================================================================= */}
        {/* BACK SIDE (Editorial Insights, Unbiased Strengths & Watchouts)   */}
        {/* ================================================================= */}
        <div className="rotate-y-180 backface-hidden absolute inset-0 w-full h-full rounded-2xl bg-[#123C35] text-white p-6 flex flex-col justify-between shadow-forest-elevated">
          <div className="space-y-5">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#D9F36D] text-[#123C35] uppercase tracking-wider">
                  Editorial Review
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsFlipped(false)}
                className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors"
                title="Flip back"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>

            {/* Core Strengths */}
            <div className="space-y-1.5">
              <h4 className="text-[11px] uppercase tracking-wider font-bold text-[#D9F36D]">
                Why Consider {college.short_code || college.name}
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-200">
                {college.ttp_take_strengths?.map((str, idx) => (
                  <li key={idx} className="flex items-start gap-2 leading-relaxed">
                    <span className="text-[#D9F36D] font-bold">✓</span>
                    <span>{str}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Considerations */}
            <div className="space-y-1.5">
              <h4 className="text-[11px] uppercase tracking-wider font-bold text-amber-300">
                Points to Keep in Mind
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-300">
                {college.ttp_take_considerations?.map((con, idx) => (
                  <li key={idx} className="flex items-start gap-2 leading-relaxed">
                    <span className="text-amber-300 font-bold">•</span>
                    <span>{con}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Flip Back & Explore Link */}
          <div className="pt-4 border-t border-white/10 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setIsFlipped(false)}
              className="text-xs font-semibold text-white/70 hover:text-white"
            >
              Back to metrics
            </button>

            <Link
              href={`/colleges/${college.slug}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white text-[#123C35] font-bold text-xs hover:bg-[#D9F36D] transition-colors"
            >
              <span>Explore Cutoffs</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
