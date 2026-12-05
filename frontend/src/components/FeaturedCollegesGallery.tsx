'use client';

import React, { useRef, useState, useCallback } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import Link from 'next/link';
import { formatCetPercentile, formatMissingCutoffLabel } from '@/lib/formatters';
import { CollegeWithDetails } from '@shared/types/database.types';
import {
  MapPin,
  RotateCw,
  RotateCcw,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Bookmark,
  ShieldCheck,
} from 'lucide-react';
import { getIsolatedPlacementReport, getVerifiedCutoff } from '@/lib/verifiedDataSelectors';

interface FeaturedCollegesGalleryProps {
  colleges: CollegeWithDetails[];
}

export function FeaturedCollegesGallery({ colleges }: FeaturedCollegesGalleryProps) {
  const [flippedCards, setFlippedCards] = useState<Record<string, boolean>>({});
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(true);

  const toggleFlip = (id: string) => {
    setFlippedCards((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: false, align: 'start', dragFree: true });
  const scrollPrev = useCallback(() => {
    if (emblaApi) emblaApi.scrollPrev();
  }, [emblaApi]);
  const scrollNext = useCallback(() => {
    if (emblaApi) emblaApi.scrollNext();
  }, [emblaApi]);

  React.useEffect(() => {
    if (!emblaApi) return;
    const onSelect = () => {
      setCanScrollPrev(emblaApi.canScrollPrev());
      setCanScrollNext(emblaApi.canScrollNext());
    };
    onSelect();
    emblaApi.on('select', onSelect);
    emblaApi.on('reInit', onSelect);
    return () => {
      emblaApi.off('select', onSelect);
      emblaApi.off('reInit', onSelect);
    };
  }, [emblaApi]);

  const formatLakhs = (val: number | null | undefined) => (val ? `₹${(val / 100000).toFixed(1)} L` : '—');
  const formatLpa = (val: number | null | undefined) => (val ? `₹${val} LPA` : '—');

  const campusImages: Record<string, string> = {
    'jbims-mumbai': 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&q=80',
    'simsree-mumbai': 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=800&q=80',
    'welingkar-weschool-mumbai': 'https://images.unsplash.com/photo-1498243691581-b145c3f54a5a?w=800&q=80',
    'nl-dalmia-mumbai': 'https://images.unsplash.com/photo-1525921429624-479b6a26d84d?w=800&q=80',
    'pumba-pune': 'https://images.unsplash.com/photo-1562774053-701939374585?w=800&q=80',
  };

  return (
    <div className="relative space-y-6">
      
      {/* Scroll Navigation Arrows */}
      <div className="flex items-center justify-end gap-2 pr-2">
        <button
          type="button"
          onClick={scrollPrev}
          disabled={!canScrollPrev}
          className="p-2.5 rounded-full bg-white border border-[#E2DDD2] hover:bg-[#FAF8F5] text-[#172126] transition-colors shadow-xs disabled:opacity-40 disabled:cursor-not-allowed"
          aria-label="Scroll left"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={scrollNext}
          disabled={!canScrollNext}
          className="p-2.5 rounded-full bg-[#123C35] text-white hover:bg-[#1B544B] transition-colors shadow-xs disabled:opacity-40 disabled:cursor-not-allowed"
          aria-label="Scroll right"
        >
          <ChevronRight className="w-4 h-4 text-[#D9F36D]" />
        </button>
      </div>

      {/* Horizontal Carousel Viewport + Inner Flex Track */}
      <div
        ref={emblaRef}
        className="overflow-hidden pb-6 pt-2"
      >
        <div className="flex items-stretch gap-6">
          {colleges.map((college) => {
          const isFlipped = !!flippedCards[college.id];
          const primaryProgramme = college.programmes[0];
          const isolatedPlacement = primaryProgramme
            ? getIsolatedPlacementReport(primaryProgramme.placement_report, college.placements, primaryProgramme.id, true)
            : { placement: null, label: 'Not Available', isProgrammeSpecific: false, isVerified: false };
          const placement = isolatedPlacement.placement;

          const verifiedCutoff = primaryProgramme
            ? getVerifiedCutoff(primaryProgramme.cutoffs, {
                programmeId: primaryProgramme.id,
                entranceExam: 'MAH MBA CET',
                capRound: 1,
                category: 'OPEN',
              })
            : null;
          const heroImage = college.banner_url || campusImages[college.slug] || campusImages['jbims-mumbai'];

          return (
            <div
              key={college.id}
              className="perspective-1000 w-[340px] sm:w-[380px] flex-shrink-0 snap-start flex"
            >
              <div
                className={`relative w-full transition-transform duration-700 transform-style-3d flex flex-col ${
                  isFlipped ? 'rotate-y-180' : ''
                }`}
              >
                {/* FRONT SIDE */}
                <div className="backface-hidden w-full flex-1 rounded-3xl bg-white border border-[#E2DDD2] shadow-card hover:shadow-card-hover transition-all flex flex-col justify-between overflow-hidden">
                  <div>
                    {/* Top Portion: Real Campus Photography */}
                    <div className="relative h-48 w-full bg-[#172126] overflow-hidden group">
                      <img
                        src={heroImage}
                        alt={college.name}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                      {/* Official Logo & City */}
                      <div className="absolute top-3.5 left-3.5 flex items-center gap-2">
                        <div className="w-10 h-10 rounded-xl bg-white shadow-md p-1.5 flex items-center justify-center font-bold text-[#123C35] text-xs">
                          {college.short_code || college.name.substring(0, 4)}
                        </div>
                      </div>

                      {/* Location */}
                      <div className="absolute bottom-3 left-3.5 flex items-center gap-1 text-white text-xs font-medium">
                        <MapPin className="w-3.5 h-3.5 text-[#D9F36D]" />
                        <span>{college.city}, Maharashtra</span>
                      </div>
                    </div>

                    {/* Middle Portion: Full Name, Programme & Routes */}
                    <div className="p-6 pb-3 space-y-3">
                      <div>
                        <h3 className="font-bold text-[#172126] text-lg leading-snug line-clamp-2">
                          {college.name}
                        </h3>
                        <p className="text-xs text-[#6B7280] mt-0.5">
                          {primaryProgramme?.name || 'MMS Programme'}
                        </p>
                      </div>

                      {/* Route Tag */}
                      <div>
                        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#E4EDE6] text-[#123C35]">
                          {primaryProgramme?.degree_type} • {primaryProgramme?.admission_route === 'CAP' ? 'CAP Route' : 'Direct PGDM'}
                        </span>
                      </div>

                      {/* Metrics Row */}
                      <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-[#FAF8F5] border border-[#EFECE4] text-center pt-2">
                        <div className="space-y-0.5">
                          <span className="text-[9px] uppercase font-bold text-[#6B7280] block">Avg Placement</span>
                          <span className="text-sm font-black text-[#123C35] block">
                            {formatLpa(placement?.avg_salary_lpa)}
                          </span>
                        </div>
                        <div className="space-y-0.5 border-x border-[#E2DDD2]">
                          <span className="text-[9px] uppercase font-bold text-[#6B7280] block">Course Fees</span>
                          <span className="text-sm font-black text-[#172126] block">
                            {formatLakhs(primaryProgramme?.total_fees_inr)}
                          </span>
                        </div>
                        <div className="space-y-0.5">
                          <span className="text-[9px] uppercase font-bold text-[#6B7280] block">CET Cutoff</span>
                          <span className="text-sm font-black text-[#123C35] block">
                            {verifiedCutoff?.percentile_cutoff
                              ? formatCetPercentile(verifiedCutoff.percentile_cutoff)
                              : formatMissingCutoffLabel(primaryProgramme?.admission_route)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Bottom: TTP Verdict Flip & Profile Link */}
                  <div className="p-6 pt-3 border-t border-[#EFECE4] flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => toggleFlip(college.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#123C35] hover:text-[#1B544B]"
                    >
                      <span>TTP Verdict</span>
                      <RotateCw className="w-3.5 h-3.5 text-[#6B7280]" />
                    </button>

                    <Link
                      href={`/colleges/${college.slug}`}
                      className="px-4 py-2 rounded-xl bg-[#123C35] text-white text-xs font-bold hover:bg-[#1B544B] transition-colors flex items-center gap-1"
                    >
                      <span>Explore College</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#D9F36D]" />
                    </Link>
                  </div>
                </div>

                {/* BACK SIDE (TTP Verdict Editorial Flip) */}
                <div className="rotate-y-180 backface-hidden absolute inset-0 w-full h-full rounded-3xl bg-[#123C35] text-white p-6 flex flex-col justify-between shadow-forest-elevated">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-white/10">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#D9F36D] text-[#123C35] uppercase tracking-wider">
                        TTP Editorial Take
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleFlip(college.id)}
                        className="p-1 rounded text-white/70 hover:text-white"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-[10px] uppercase font-bold text-[#D9F36D]">Why Consider It</span>
                      <ul className="space-y-1 text-xs text-slate-200">
                        {college.ttp_take_strengths?.map((str, idx) => (
                          <li key={idx} className="flex items-start gap-1.5">
                            <span className="text-[#D9F36D] font-bold">✓</span>
                            <span>{str}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-[10px] uppercase font-bold text-amber-300">Keep in Mind</span>
                      <ul className="space-y-1 text-xs text-slate-300">
                        {college.ttp_take_considerations?.map((con, idx) => (
                          <li key={idx} className="flex items-start gap-1.5">
                            <span className="text-amber-300 font-bold">•</span>
                            <span>{con}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => toggleFlip(college.id)}
                      className="text-xs font-semibold text-white/70 hover:text-white"
                    >
                      Back
                    </button>
                    <Link
                      href={`/colleges/${college.slug}`}
                      className="px-4 py-2 rounded-xl bg-white text-[#123C35] text-xs font-bold hover:bg-[#D9F36D] transition-colors"
                    >
                      Full Details
                    </Link>
                  </div>
                </div>

              </div>
            </div>
          );
          })}
        </div>
      </div>

    </div>
  );
}
