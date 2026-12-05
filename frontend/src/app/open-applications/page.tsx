'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { CURRENT_ADMISSION_CYCLE } from '@/lib/formatters';
import { 
  Calendar, 
  ExternalLink, 
  Search, 
  Filter, 
  CheckCircle2, 
  Clock, 
  Building2,
  Sparkles,
  ArrowRight
} from 'lucide-react';

interface AdmissionCycle {
  programmeId: string;
  programmeName: string;
  degreeType: string;
  admissionRoute: string;
  totalFees: number;
  intake: number;
  college: string;
  collegeSlug: string;
  city: string;
  cycleStatus: string;
  closingDate: string;
  officialApplicationUrl: string;
}

export default function PublicApplicationsPage() {
  const [cycles, setCycles] = useState<AdmissionCycle[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRoute, setSelectedRoute] = useState<'ALL' | 'CAP' | 'Non-CAP'>('ALL');

  useEffect(() => {
    fetch('/api/public/application-cycles')
      .then((res) => res.json())
      .then((data) => {
        if (data.cycles) setCycles(data.cycles);
      })
      .catch((e) => console.error(e))
      .finally(() => setLoading(false));
  }, []);

  const filteredCycles = cycles.filter((c) => {
    const matchesSearch = c.college.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          c.programmeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          c.city.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRoute = selectedRoute === 'ALL' || c.admissionRoute === selectedRoute;
    return matchesSearch && matchesRoute;
  });

  return (
    <div className="min-h-screen bg-[#F7F5EF] pt-32 pb-24 text-[#172126]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">

        {/* Header */}
        <div className="max-w-3xl mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E4EDE6] border border-[#123C35]/15 text-[#123C35] text-xs font-bold uppercase tracking-wider mb-3">
            <Calendar className="w-3.5 h-3.5" />
            <span>Official Admissions Wire {CURRENT_ADMISSION_CYCLE}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#123C35]">
            Maharashtra MBA Application Cycles & Deadlines
          </h1>
          <p className="mt-3 text-base sm:text-lg text-[#556960] font-normal leading-relaxed">
            Track official application opening dates, closing deadlines, and direct verification links across Maharashtra CAP and autonomous PGDM institutions.
          </p>
        </div>

        {/* Filter Bar */}
        <div className="bg-white border border-[#E2DDD2] rounded-3xl p-5 shadow-xs mb-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-96">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#556960]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by college, city, or programme..."
              className="w-full pl-10 pr-4 py-2.5 rounded-full border border-[#E2DDD2] bg-[#FAF8F5] text-xs focus:outline-none focus:ring-2 focus:ring-[#123C35]/20 focus:border-[#123C35]"
            />
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="text-xs font-bold text-[#556960] mr-1">Route:</span>
            <button
              onClick={() => setSelectedRoute('ALL')}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                selectedRoute === 'ALL'
                  ? 'bg-[#123C35] text-white'
                  : 'bg-[#FAF8F5] text-[#556960] hover:bg-white border border-[#E2DDD2]'
              }`}
            >
              All Routes
            </button>
            <button
              onClick={() => setSelectedRoute('CAP')}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                selectedRoute === 'CAP'
                  ? 'bg-[#123C35] text-[#D9F36D]'
                  : 'bg-[#FAF8F5] text-[#556960] hover:bg-white border border-[#E2DDD2]'
              }`}
            >
              DTE CAP Only
            </button>
            <button
              onClick={() => setSelectedRoute('Non-CAP')}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                selectedRoute === 'Non-CAP'
                  ? 'bg-[#123C35] text-[#D9F36D]'
                  : 'bg-[#FAF8F5] text-[#556960] hover:bg-white border border-[#E2DDD2]'
              }`}
            >
              Autonomous PGDM
            </button>
          </div>
        </div>

        {/* Cycles List */}
        {loading ? (
          <div className="bg-white border border-[#E2DDD2] rounded-3xl p-12 text-center text-xs text-[#556960]">
            Loading verified application cycles from database...
          </div>
        ) : filteredCycles.length === 0 ? (
          <div className="bg-white border border-[#E2DDD2] rounded-3xl p-12 text-center text-xs text-[#556960]">
            No application cycles match your filter criteria.
          </div>
        ) : (
          <div className="space-y-3.5">
            {filteredCycles.map((cycle) => (
              <div
                key={cycle.programmeId}
                className="bg-white border border-[#E2DDD2] rounded-2xl p-5 shadow-xs hover:border-[#123C35]/30 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-base font-extrabold text-[#123C35]">{cycle.college}</h3>
                    <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-[#E4EDE6] text-[#123C35]">
                      {cycle.city}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                      cycle.admissionRoute === 'CAP'
                        ? 'bg-emerald-100 text-emerald-900'
                        : 'bg-blue-100 text-blue-900'
                    }`}>
                      {cycle.admissionRoute}
                    </span>
                  </div>

                  <p className="text-xs font-bold text-[#172126] mt-1">{cycle.programmeName} ({cycle.degreeType})</p>
                  <p className="text-xs text-[#556960] mt-0.5">
                    Total Regulated Fees: <strong>₹{(cycle.totalFees / 100000).toFixed(2)} Lakhs</strong> • Intake: <strong>{cycle.intake} seats</strong>
                  </p>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#556960] block">Target Deadline</span>
                    <span className="text-xs font-black text-[#123C35] flex items-center justify-end gap-1">
                      <Clock className="w-3.5 h-3.5 text-amber-600" />
                      <span>{cycle.closingDate}</span>
                    </span>
                  </div>

                  <a
                    href={cycle.officialApplicationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#123C35] text-white text-xs font-bold hover:bg-[#0c2924] transition-colors shadow-xs"
                  >
                    <span>Apply / Official Source</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  );
}
