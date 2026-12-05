import React from 'react';
import { getColleges } from '@/lib/data/colleges';
import { DiscoveryFilters } from '@/components/DiscoveryFilters';
import { CollegesDirectory } from './CollegesDirectory';
import { CollegeWithDetails } from '@shared/types/database.types';

interface CollegesPageProps {
  searchParams: {
    type?: string;
    city?: string;
    sort?: string;
    q?: string;
    maxFees?: string;
  };
}

export default async function CollegesPage({ searchParams }: CollegesPageProps) {
  const allColleges = await getColleges();

  // Extract unique cities
  const uniqueCities = Array.from(new Set(allColleges.map((c) => c.city)));

  const requestedType = searchParams.type?.toLowerCase() || 'all';
  const maxFeesLimit = searchParams.maxFees ? parseFloat(searchParams.maxFees) : null;

  // Helper: Find programme within college that strictly matches active filter
  const getMatchingProgramme = (college: CollegeWithDetails): any => {
    if (requestedType === 'mms') {
      return college.programmes.find((p) => p.degree_type === 'MMS');
    }
    if (requestedType === 'pgdm') {
      return college.programmes.find((p) => p.degree_type === 'PGDM');
    }
    if (requestedType === 'mba') {
      return college.programmes.find((p) => p.degree_type === 'MBA');
    }
    if (requestedType === 'cap') {
      return college.programmes.find((p) => p.admission_route === 'CAP');
    }
    return college.programmes[0];
  };

  // Filter & Search Logic
  let filtered = allColleges.filter((college) => {
    // 1. Text Search
    if (searchParams.q) {
      const query = searchParams.q.toLowerCase();
      const matchName = college.name.toLowerCase().includes(query);
      const matchCity = college.city.toLowerCase().includes(query);
      const matchCode = college.short_code?.toLowerCase().includes(query);
      const matchProg = college.programmes.some(
        (p) => p.name.toLowerCase().includes(query) || p.degree_type.toLowerCase().includes(query)
      );
      if (!matchName && !matchCity && !matchCode && !matchProg) return false;
    }

    // 2. City Filter
    if (searchParams.city && searchParams.city !== 'all') {
      if (college.city.toLowerCase() !== searchParams.city.toLowerCase()) return false;
    }

    // 3. Programme-Specific Degree & Route Filter
    if (requestedType !== 'all') {
      const hasMatchingProg = college.programmes.some((p) => {
        if (requestedType === 'mms') return p.degree_type === 'MMS';
        if (requestedType === 'pgdm') return p.degree_type === 'PGDM';
        if (requestedType === 'mba') return p.degree_type === 'MBA';
        if (requestedType === 'cap') return p.admission_route === 'CAP';
        return true;
      });
      if (!hasMatchingProg) return false;
    }

    // 4. Max Fees Filter applied strictly to the relevant programme
    if (maxFeesLimit) {
      const targetProg = getMatchingProgramme(college);
      if (!targetProg || (targetProg.total_fees_inr && targetProg.total_fees_inr > maxFeesLimit)) {
        return false;
      }
    }

    return true;
  });

  return (
    <div className="min-h-screen bg-[#F7F5EF] text-[#172126] py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Editorial Directory Header */}
        <div className="space-y-2 border-b border-[#E2DDD2] pb-6">
          <span className="text-xs uppercase font-bold text-[#123C35] tracking-wider">
            Directory & Cutoffs
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#172126] tracking-tight">
            Explore Maharashtra MBA Colleges
          </h1>
          <p className="text-sm text-[#6B7280] max-w-2xl">
            Compare verified MMS vs PGDM fees, CAP Round 1 cutoffs, and placement reports for top institutions across Mumbai and Pune.
          </p>
        </div>

        {/* Filters */}
        <DiscoveryFilters cities={uniqueCities} />

        {/* Directory Counter */}
        <div className="flex items-center justify-between text-xs font-semibold text-[#6B7280]">
          <span>Showing {filtered.length} verified institutions</span>
          <span className="text-[#123C35] font-bold">Updated for CET 2024-25</span>
        </div>

        {/* Cards Grid & Quick Preview Drawer */}
        {filtered.length > 0 ? (
          <CollegesDirectory colleges={filtered} />
        ) : (
          <div className="rounded-2xl border border-[#E2DDD2] bg-white p-12 text-center space-y-3 max-w-md mx-auto my-12">
            <h3 className="font-bold text-[#172126] text-base">No matching institutions found</h3>
            <p className="text-xs text-[#6B7280]">
              Try clearing your active search filters or selecting all locations.
            </p>
          </div>
        )}

      </div>
    </div>
  );
}
