'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  Search,
  Building,
  GraduationCap,
  Calendar,
  Compass,
  FileSpreadsheet,
  Shield,
  ArrowRight,
  X,
  History,
  Sparkles,
  Loader2,
} from 'lucide-react';

interface CommandItem {
  id: string;
  title: string;
  category: 'Colleges' | 'Programmes' | 'Tools & Guides' | 'Navigation';
  href: string;
  description?: string;
  badge?: string;
}

const STATIC_TOOLS_AND_NAV: CommandItem[] = [
  {
    id: 'cap-option-form',
    title: 'CAP Option Form Preference Simulator',
    category: 'Tools & Guides',
    href: '/tools/cap-option-form',
    description: 'Simulate CAP Rounds 1, 2, and 3 option preference list',
    badge: 'Interactive',
  },
  {
    id: 'roi-calculator',
    title: 'MBA ROI & Payback Period Calculator',
    category: 'Tools & Guides',
    href: '/tools/roi-calculator',
    description: 'Compare fees versus placement salaries across institutions',
    badge: 'Calculator',
  },
  {
    id: 'cap-hub',
    title: 'Maharashtra CAP Admissions Hub',
    category: 'Tools & Guides',
    href: '/cap-admissions',
    description: 'Round cutoffs, eligibility criteria, and quota seat matrix',
  },
  {
    id: 'deadlines',
    title: 'Live Application Deadlines & Cycle Tracker',
    category: 'Tools & Guides',
    href: '/open-applications',
    description: 'Upcoming admission cycle deadlines for 2025-2027',
  },
  {
    id: 'all-colleges',
    title: 'All Colleges Directory',
    category: 'Navigation',
    href: '/colleges',
    description: 'Explore full database of verified institutions',
  },
  {
    id: 'student-dashboard',
    title: 'Student Dashboard',
    category: 'Navigation',
    href: '/dashboard',
    description: 'View your applications, preferences, and saved shortlists',
  },
  {
    id: 'shortlists',
    title: 'Saved Shortlists & Comparisons',
    category: 'Navigation',
    href: '/dashboard/shortlist',
    description: 'Manage and share your custom college shortlists',
  },
];

export function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const router = useRouter();

  // Load recent searches from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('ttp_recent_searches');
      if (saved) setRecentSearches(JSON.parse(saved).slice(0, 4));
    } catch {}
  }, []);

  const saveRecentSearch = (term: string) => {
    try {
      const updated = [term, ...recentSearches.filter((s) => s !== term)].slice(0, 4);
      setRecentSearches(updated);
      localStorage.setItem('ttp_recent_searches', JSON.stringify(updated));
    } catch {}
  };

  // Debounced search query fetching via TanStack Query v5 with automatic request deduplication and caching
  const [debouncedQuery, setDebouncedQuery] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 150);
    return () => clearTimeout(timer);
  }, [query]);

  const { data: searchResponse, isLoading } = useQuery({
    queryKey: ['global-search', debouncedQuery],
    queryFn: async ({ signal }) => {
      const res = await fetch(`/api/public/search?q=${encodeURIComponent(debouncedQuery)}`, {
        signal,
      });
      if (!res.ok) throw new Error('Search failed');
      return res.json();
    },
    enabled: isOpen && debouncedQuery.length > 0,
    staleTime: 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });

  const dbResults: CommandItem[] = useMemo(() => {
    return (searchResponse?.results as CommandItem[]) || [];
  }, [searchResponse]);

  // Merge static navigation with dynamic database results
  const items = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (!q) {
      return [...dbResults.slice(0, 8), ...STATIC_TOOLS_AND_NAV];
    }
    const matchingStatic = STATIC_TOOLS_AND_NAV.filter(
      (s) => s.title.toLowerCase().includes(q) || s.description?.toLowerCase().includes(q)
    );
    return [...dbResults, ...matchingStatic].slice(0, 20);
  }, [query, dbResults]);

  // Keyboard shortcut listener (Ctrl+K or Cmd+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (e.key === 'Escape' && isOpen) {
        e.preventDefault();
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const handleSelect = useCallback(
    (item: CommandItem) => {
      if (query.trim()) saveRecentSearch(query.trim());
      setIsOpen(false);
      setQuery('');
      router.push(item.href);
    },
    [query, router]
  );

  const handleInputKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % (items.length || 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + (items.length || 1)) % (items.length || 1));
    } else if (e.key === 'Enter' && items[selectedIndex]) {
      e.preventDefault();
      handleSelect(items[selectedIndex]);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] bg-black/50 backdrop-blur-sm flex items-start justify-center pt-16 sm:pt-24 px-4 animate-in fade-in duration-200"
      onClick={() => setIsOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Global Admissions Search"
    >
      <div
        className="w-full max-w-xl bg-white rounded-2xl border border-[#E2DDD2] shadow-2xl overflow-hidden flex flex-col max-h-[75vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Header */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#EFECE4] bg-[#FAF8F5]">
          {isLoading ? (
            <Loader2 className="w-5 h-5 text-[#123C35] animate-spin flex-shrink-0" />
          ) : (
            <Search className="w-5 h-5 text-[#6B7280] flex-shrink-0" />
          )}
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder="Live search colleges, MMS/PGDM, CAP tools, fees..."
            className="flex-1 bg-transparent text-sm text-[#172126] placeholder-[#9CA3AF] focus:outline-none"
          />
          <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#6B7280] bg-white px-2 py-0.5 rounded border border-[#E2DDD2]">
            <span>ESC</span>
          </div>
        </div>

        {/* Recent Searches Pills */}
        {!query && recentSearches.length > 0 && (
          <div className="px-4 py-2 bg-[#FAF8F5]/60 border-b border-[#EFECE4] flex items-center gap-2 overflow-x-auto text-[11px]">
            <span className="text-[#6B7280] font-semibold flex items-center gap-1 flex-shrink-0">
              <History className="w-3 h-3 text-[#123C35]" />
              Recent:
            </span>
            {recentSearches.map((term, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setQuery(term)}
                className="px-2 py-0.5 rounded-full bg-white border border-[#E2DDD2] text-[#172126] hover:bg-[#123C35] hover:text-white transition-colors"
              >
                {term}
              </button>
            ))}
          </div>
        )}

        {/* Results List */}
        <div className="flex-1 overflow-y-auto p-2 divide-y divide-gray-50">
          {items.length === 0 && !isLoading ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-xs text-[#6B7280]">
                No verified records found for <strong className="text-[#172126]">"{query}"</strong>
              </p>
              <p className="text-[11px] text-[#9CA3AF]">
                Try searching for "JBIMS", "SIMSREE", "PGDM", "CAP Simulator", or "Fees"
              </p>
            </div>
          ) : (
            items.map((item, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <div
                  key={item.id}
                  onClick={() => handleSelect(item)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`flex items-center justify-between p-3 rounded-xl cursor-pointer transition-colors ${
                    isSelected ? 'bg-[#123C35] text-white' : 'hover:bg-[#FAF8F5] text-[#172126]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 pr-2">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                        isSelected ? 'bg-white/10 text-[#D9F36D]' : 'bg-[#E4EDE6] text-[#123C35]'
                      }`}
                    >
                      {item.category === 'Colleges' && <Building className="w-4 h-4" />}
                      {item.category === 'Programmes' && <GraduationCap className="w-4 h-4" />}
                      {item.category === 'Tools & Guides' && <Compass className="w-4 h-4" />}
                      {item.category === 'Navigation' && <Sparkles className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold truncate">{item.title}</span>
                        {item.badge && (
                          <span
                            className={`text-[9px] font-black px-1.5 py-0.2 rounded ${
                              isSelected ? 'bg-[#D9F36D] text-[#123C35]' : 'bg-[#E4EDE6] text-[#123C35]'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </div>
                      {item.description && (
                        <p
                          className={`text-[10px] truncate ${
                            isSelected ? 'text-white/80' : 'text-[#6B7280]'
                          }`}
                        >
                          {item.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <ArrowRight
                    className={`w-3.5 h-3.5 flex-shrink-0 transition-transform ${
                      isSelected ? 'text-[#D9F36D] translate-x-0.5' : 'text-gray-300'
                    }`}
                  />
                </div>
              );
            })
          )}
        </div>

        {/* Footer info bar */}
        <div className="px-4 py-2 border-t border-[#EFECE4] bg-[#FAF8F5] flex items-center justify-between text-[10px] text-[#6B7280]">
          <span>Live Database Search • ↑ ↓ to navigate • ↵ to select</span>
          <span className="font-semibold text-ttp-forest">The Top Percentile</span>
        </div>
      </div>
    </div>
  );
}
