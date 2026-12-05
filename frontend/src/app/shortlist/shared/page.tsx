'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Bookmark,
  Building2,
  Share2,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';

interface SharedProgramme {
  preferenceRank: number;
  collegeId?: string;
  collegeName: string;
  city?: string;
  institutionType?: string;
  avgCtc?: number | null;
}

function SharedShortlistContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const [title, setTitle] = useState<string>('Target Maharashtra MBA Shortlist');
  const [shortlist, setShortlist] = useState<SharedProgramme[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    async function loadShared() {
      if (!token) {
        setErrorMsg('No shortlist share token provided.');
        setLoading(false);
        return;
      }

      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch(`/api/shortlist/shared?token=${encodeURIComponent(token)}`);
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data.error || 'This shared shortlist is invalid, expired, or revoked.');
          setShortlist([]);
        } else {
          if (data.title) setTitle(data.title);
          setShortlist(Array.isArray(data.programmes) ? data.programmes : []);
        }
      } catch {
        setErrorMsg('Failed to load shared shortlist. Please try again.');
      } finally {
        setLoading(false);
      }
    }
    loadShared();
  }, [token]);

  return (
    <div className="min-h-screen bg-[#F7F5EF] pt-32 pb-24 text-[#172126]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        {/* Banner */}
        <div className="bg-[#123C35] text-white rounded-3xl p-6 sm:p-8 shadow-xl mb-8 relative overflow-hidden">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[#D9F36D] text-xs font-bold uppercase tracking-wider mb-3">
            <Share2 className="w-3.5 h-3.5" />
            <span>Shared Student Preference List</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
            {title}
          </h1>
          <p className="text-xs sm:text-sm text-white/80 mt-2 max-w-xl">
            This candidate shortlist has been curated on The Top Percentile. Private student contact details, exam scores, and personal notes are kept strictly confidential.
          </p>
        </div>

        {/* Shortlist Table */}
        <div className="bg-white border border-[#E2DDD2] rounded-3xl p-6 sm:p-8 shadow-xs">
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-[#EFECE4]">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#123C35] flex items-center gap-2">
              <Bookmark className="w-4 h-4 text-[#123C35]" />
              <span>Target Programmes Preference Order ({shortlist.length})</span>
            </h2>
            <span className="text-[11px] font-semibold text-[#556960]">
              Verified Database Snapshot
            </span>
          </div>

          {loading ? (
            <p className="text-xs text-center py-8 text-[#556960]">Loading shared shortlist...</p>
          ) : errorMsg ? (
            <div className="py-10 text-center space-y-3">
              <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto" />
              <p className="text-sm font-bold text-[#123C35]">{errorMsg}</p>
              <Link
                href="/colleges"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#123C35] hover:underline"
              >
                <span>Explore Maharashtra MBA Colleges</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : shortlist.length === 0 ? (
            <p className="text-xs text-center py-8 text-[#556960]">No programmes found in this shortlist.</p>
          ) : (
            <div className="space-y-3.5">
              {shortlist.map((item) => (
                <div
                  key={item.preferenceRank}
                  className="p-4 rounded-2xl border border-[#E2DDD2] bg-[#FAF8F5] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="w-8 h-8 rounded-xl bg-[#123C35] text-[#D9F36D] font-black text-xs flex items-center justify-center shrink-0">
                      #{item.preferenceRank}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[#123C35]">{item.collegeName}</h3>
                      <p className="text-xs text-[#556960] font-medium">
                        {item.city || 'Not Available'} • {item.institutionType || 'Not Available'}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[11px] font-semibold text-[#64748B]">
                        <span>
                          Avg CTC: {item.avgCtc !== null && item.avgCtc !== undefined ? `₹${item.avgCtc} LPA` : 'Not Available'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-[#EFECE4] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs text-[#556960]">
              <Building2 className="w-4 h-4 text-[#123C35]" />
              <span>Want to build your own personalised Maharashtra MBA shortlist?</span>
            </div>
            <Link
              href="/colleges"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#123C35] text-[#D9F36D] text-xs font-bold hover:bg-[#0c2924] transition-colors"
            >
              <span>Explore Colleges</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SharedShortlistPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F7F5EF] pt-32 text-center text-xs text-[#556960]">Loading shortlist...</div>}>
      <SharedShortlistContent />
    </Suspense>
  );
}
