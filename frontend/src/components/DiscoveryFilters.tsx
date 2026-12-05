'use client';

import React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, MapPin, X, RotateCcw } from 'lucide-react';

interface DiscoveryFiltersProps {
  cities: string[];
}

export function DiscoveryFilters({ cities }: DiscoveryFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const currentType = searchParams.get('type') || 'all';
  const currentCity = searchParams.get('city') || 'all';
  const currentQuery = searchParams.get('q') || '';

  const updateFilter = (key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value && value !== 'all') {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    router.push(`/colleges?${params.toString()}`);
  };

  const clearAll = () => {
    router.push('/colleges');
  };

  const hasActiveFilters = currentType !== 'all' || currentCity !== 'all' || !!currentQuery;

  const programmeTabs = [
    { id: 'all', label: 'All Programmes' },
    { id: 'mms', label: 'MMS (Govt CAP)' },
    { id: 'pgdm', label: 'PGDM (Direct)' },
    { id: 'mba', label: 'MBA (University)' },
    { id: 'cap', label: '100% CAP Route' },
  ];

  return (
    <div className="bg-white rounded-2xl border border-[#E2DDD2] p-6 space-y-5 shadow-card">
      
      {/* Search & Location Bar */}
      <div className="flex flex-col md:flex-row items-center gap-3">
        
        {/* Search Input */}
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-ttp-muted absolute left-4 top-3.5" />
          <input
            type="text"
            placeholder="Search by college name, city (Mumbai, Pune), or exam..."
            defaultValue={currentQuery}
            onChange={(e) => {
              const val = e.target.value;
              const timeout = setTimeout(() => {
                updateFilter('q', val.trim() || null);
              }, 300);
              return () => clearTimeout(timeout);
            }}
            className="w-full pl-11 pr-10 py-3 bg-[#FAF8F5] border border-[#E2DDD2] rounded-xl text-[#172126] text-sm placeholder:text-ttp-muted focus:outline-none focus:border-ttp-forest transition-colors"
          />
          {currentQuery && (
            <button
              onClick={() => updateFilter('q', null)}
              className="absolute right-3.5 top-3.5 text-ttp-muted hover:text-ttp-ink"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Location Dropdown */}
        <div className="relative w-full md:w-56">
          <MapPin className="w-4 h-4 text-ttp-forest absolute left-3.5 top-3.5 pointer-events-none" />
          <select
            value={currentCity}
            onChange={(e) => updateFilter('city', e.target.value)}
            className="w-full pl-10 pr-8 py-3 bg-[#FAF8F5] border border-[#E2DDD2] rounded-xl text-[#172126] text-xs font-semibold focus:outline-none focus:border-ttp-forest appearance-none cursor-pointer"
          >
            <option value="all">All Locations (Maharashtra)</option>
            {cities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
          <div className="absolute right-3.5 top-3.5 pointer-events-none text-ttp-muted text-xs">▼</div>
        </div>

      </div>

      {/* Programme Degree Segmented Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#EFECE4]">
        <div className="flex flex-wrap items-center gap-1.5">
          {programmeTabs.map((tab) => {
            const isSelected = currentType === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => updateFilter('type', tab.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  isSelected
                    ? 'bg-[#123C35] text-white shadow-sm'
                    : 'bg-[#F7F5EF] text-[#6B7280] hover:text-[#172126] hover:bg-[#E4EDE6]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {hasActiveFilters && (
          <button
            onClick={clearAll}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ttp-red hover:underline"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset filters</span>
          </button>
        )}
      </div>

    </div>
  );
}
