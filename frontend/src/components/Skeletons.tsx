import React from 'react';

export function CollegeCardSkeleton() {
  return (
    <div className="w-full min-h-[500px] rounded-2xl bg-white border border-[#E2DDD2] shadow-card p-4 space-y-4 animate-pulse">
      <div className="h-44 w-full bg-[#EAE6DD] rounded-xl" />
      <div className="space-y-2">
        <div className="h-4 bg-[#EAE6DD] rounded w-1/4" />
        <div className="h-6 bg-[#EAE6DD] rounded w-3/4" />
        <div className="h-3 bg-[#EAE6DD] rounded w-1/2" />
      </div>
      <div className="grid grid-cols-3 gap-2 pt-4 border-t border-[#EFECE4]">
        <div className="h-12 bg-[#EAE6DD] rounded-xl" />
        <div className="h-12 bg-[#EAE6DD] rounded-xl" />
        <div className="h-12 bg-[#EAE6DD] rounded-xl" />
      </div>
      <div className="h-10 bg-[#EAE6DD] rounded-xl mt-4" />
    </div>
  );
}

export function DirectoryGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <CollegeCardSkeleton key={i} />
      ))}
    </div>
  );
}
