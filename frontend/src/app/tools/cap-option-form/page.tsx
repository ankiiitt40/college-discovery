'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  GripVertical,
  Plus,
  Trash2,
  Download,
  Share2,
  Sparkles,
  Info,
  CheckCircle2,
  AlertTriangle,
  Building,
  Filter,
  FileSpreadsheet,
} from 'lucide-react';
import { useToast } from '@/components/Toast';

interface ProgrammeOption {
  id: string;
  collegeName: string;
  shortCode: string;
  programmeName: string;
  choiceCode: string;
  degreeType: string;
  cutoffPercentile: number;
  admissionYear: number;
  capRound: string;
  totalFees: number | null;
  avgCtc: number | null;
  city: string;
  quotaType: string;
  sourceDocument: string;
  suitability?: 'ambitious' | 'target' | 'safe' | null;
}

export default function CapOptionFormSimulatorPage() {
  const { success, info } = useToast();

  // Student Inputs
  const [percentile, setPercentile] = useState<string>('99.25');
  const [category, setCategory] = useState<string>('OPEN');
  const [seatType, setSeatType] = useState<string>('GOPENS');
  const [admissionYear, setAdmissionYear] = useState<string>('2024');
  const [capRound, setCapRound] = useState<string>('Round 1');
  const [homeUniversity, setHomeUniversity] = useState<string>('State Level');
  const [candidatureType, setCandidatureType] = useState<string>('Type A');

  // Dynamic Cutoff / Programme pool fetched from live database
  const [availablePool, setAvailablePool] = useState<ProgrammeOption[]>([]);
  const [loadingPool, setLoadingPool] = useState<boolean>(true);
  const [selectedList, setSelectedList] = useState<ProgrammeOption[]>([]);

  useEffect(() => {
    // Revalidate/clear selections when eligibility filters change
    setSelectedList([]);

    async function loadCutoffs() {
      setLoadingPool(true);
      try {
        const params = new URLSearchParams({
          exam: 'MAH-MBA-CET',
          admissionYear,
          capRound,
          category,
          seatType,
          candidatureType,
          homeUniversity,
          studentScore: percentile || '0',
        });
        const res = await fetch(`/api/cutoffs?${params.toString()}`);
        const result = await res.json();
        if (result.data && Array.isArray(result.data) && result.data.length > 0) {
          const formatted: ProgrammeOption[] = result.data.map((row: any) => ({
            id: row.id || `${row.choice_code}-${row.admission_year}-${row.cap_round}-${row.seat_type}`,
            collegeName: row.college_name || 'Not Available',
            shortCode: row.college_slug ? String(row.college_slug).toUpperCase() : `DTE-${String(row.choice_code).slice(0, 4)}`,
            programmeName: row.programme_name || 'Not Available',
            choiceCode: row.choice_code,
            degreeType: row.degree_type || 'Not Available',
            cutoffPercentile: Number(row.closing_percentile),
            admissionYear: Number(row.admission_year),
            capRound: row.cap_round,
            totalFees: row.total_fees !== null && row.total_fees !== undefined ? Number(row.total_fees) : null,
            avgCtc: row.average_package !== null && row.average_package !== undefined ? Number(row.average_package) : null,
            city: row.city || 'Not Available',
            quotaType: row.seat_type,
            sourceDocument: row.source_document || 'Not Available',
            suitability: row.suitability || null,
          }));
          setAvailablePool(formatted);
        } else {
          setAvailablePool([]);
        }
      } catch (err) {
        console.error('Failed to load cutoffs:', err);
        setAvailablePool([]);
      } finally {
        setLoadingPool(false);
      }
    }
    loadCutoffs();
  }, [category, seatType, admissionYear, capRound, homeUniversity, candidatureType, percentile]);

  const numericPercentile = parseFloat(percentile) || 0;

  // Add programme to option form
  const handleAddProgramme = (prog: ProgrammeOption) => {
    if (selectedList.some((p) => p.id === prog.id)) {
      info('This programme is already in your preference list!');
      return;
    }
    setSelectedList([...selectedList, prog]);
    success(`Added ${prog.shortCode} as Preference #${selectedList.length + 1}`);
  };

  // Remove from option form
  const handleRemove = (id: string) => {
    setSelectedList(selectedList.filter((p) => p.id !== id));
  };

  // Move up
  const moveUp = (index: number) => {
    if (index === 0) return;
    const updated = [...selectedList];
    const temp = updated[index - 1];
    updated[index - 1] = updated[index];
    updated[index] = temp;
    setSelectedList(updated);
  };

  // Move down
  const moveDown = (index: number) => {
    if (index === selectedList.length - 1) return;
    const updated = [...selectedList];
    const temp = updated[index + 1];
    updated[index + 1] = updated[index];
    updated[index] = temp;
    setSelectedList(updated);
  };

  // Categorize suitability
  const getSuitability = (cutoff: number) => {
    const diff = numericPercentile - cutoff;
    if (diff < -0.5) {
      return { label: 'Ambitious (Reach)', color: 'bg-purple-50 text-purple-700 border-purple-200' };
    }
    if (diff >= -0.5 && diff <= 1.0) {
      return { label: 'Target (Realistic)', color: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
    }
    return { label: 'Safe Benchmark', color: 'bg-blue-50 text-blue-700 border-blue-200' };
  };

  // Real Downloadable CSV/Excel Export Handler
  const handleExport = () => {
    if (selectedList.length === 0) {
      info('Your preference list is empty. Add programmes first!');
      return;
    }
    const csvRows = [
      ['Preference No', 'College Name', 'Programme', 'Choice Code', 'Degree', 'Admission Year', 'CAP Round', 'Closing Percentile', 'Seat Type', 'City', 'Avg CTC (LPA)', 'Total Fees (INR)', 'Official Source'],
      ...selectedList.map((p, idx) => [
        idx + 1,
        `"${p.collegeName}"`,
        `"${p.programmeName}"`,
        p.choiceCode,
        p.degreeType,
        p.admissionYear,
        p.capRound,
        p.cutoffPercentile,
        p.quotaType,
        `"${p.city}"`,
        p.avgCtc !== null ? p.avgCtc : 'Not Available',
        p.totalFees !== null ? p.totalFees : 'Not Available',
        `"${p.sourceDocument}"`,
      ])
    ];

    const csvContent = 'data:text/csv;charset=utf-8,' + csvRows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `TTP_CAP_Option_Form_${percentile}tile.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    success('Official Option Form preference sheet downloaded (CSV/Excel)!');
  };

  const handlePrintPDF = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-[#F7F5EF] text-[#172126] pt-28 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Navigation & Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-4 border-b border-[#E2DDD2]">
          <div className="space-y-1">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#123C35] hover:underline mb-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Home</span>
            </Link>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#E4EDE6] text-[#123C35]">
                DTE Maharashtra Centralized Admission Process
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-[#123C35] tracking-tight">
              CAP Option Form Simulator
            </h1>
            <p className="text-xs text-[#6B7280]">
              Simulate and organize your official Maharashtra CAP preference codes based on verified historical 7-decimal merit percentiles.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleExport}
              className="px-4 py-2.5 rounded-xl bg-white border border-[#E2DDD2] hover:bg-[#FAF8F5] text-xs font-bold text-[#172126] flex items-center gap-1.5 shadow-xs"
            >
              <Download className="w-3.5 h-3.5 text-[#123C35]" />
              <span>Download CSV/Excel</span>
            </button>
            <button
              onClick={handlePrintPDF}
              className="px-4 py-2.5 rounded-xl bg-[#123C35] text-white hover:bg-[#0c2924] text-xs font-bold flex items-center gap-1.5 shadow-xs"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#D9F36D]" />
              <span>Print / PDF Form</span>
            </button>
            <a
              href="https://wa.me/919999999999?text=Hello%20TTP%2C%20please%20review%20my%20CAP%20Option%20Form%20list"
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl bg-[#D9F36D] text-[#123C35] text-xs font-extrabold flex items-center gap-1.5 shadow-sm hover:bg-[#c8e358] transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share with Mentor</span>
            </a>
          </div>
        </div>

        {/* Candidature & Score Inputs Filter Bar */}
        <div className="bg-white rounded-3xl p-6 border border-[#E2DDD2] shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
          <div>
            <label className="block text-[11px] font-bold text-[#172126] uppercase tracking-wider mb-1.5">
              1. CET Percentile
            </label>
            <input
              type="number"
              step="0.01"
              value={percentile}
              onChange={(e) => setPercentile(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5CEBF] bg-[#FAF8F5] font-black text-sm text-[#123C35] focus:outline-none focus:border-[#123C35]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#172126] uppercase tracking-wider mb-1.5">
              2. Category
            </label>
            <select
              value={category}
              onChange={(e) => {
                const cat = e.target.value;
                setCategory(cat);
                const defaultSeat: Record<string, string> = {
                  OPEN: 'GOPENS',
                  OBC: 'GOBCS',
                  EWS: 'EWS',
                  SC: 'GSCS',
                  ST: 'GSTS',
                  TFWS: 'TFWS',
                };
                if (defaultSeat[cat]) setSeatType(defaultSeat[cat]);
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5CEBF] bg-[#FAF8F5] text-xs font-bold text-[#172126] focus:outline-none"
            >
              <option value="OPEN">OPEN / General</option>
              <option value="OBC">OBC</option>
              <option value="EWS">EWS</option>
              <option value="SC">SC</option>
              <option value="ST">ST</option>
              <option value="TFWS">TFWS</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#172126] uppercase tracking-wider mb-1.5">
              3. Seat Type
            </label>
            <select
              value={seatType}
              onChange={(e) => setSeatType(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5CEBF] bg-[#FAF8F5] text-xs font-bold text-[#172126] focus:outline-none"
            >
              <option value="GOPENS">GOPENS</option>
              <option value="GOPENH">GOPENH</option>
              <option value="GOPENO">GOPENO</option>
              <option value="GOBCS">GOBCS</option>
              <option value="EWS">EWS</option>
              <option value="GSCS">GSCS</option>
              <option value="GSTS">GSTS</option>
              <option value="TFWS">TFWS</option>
              <option value="AI">All India (AI)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#172126] uppercase tracking-wider mb-1.5">
              4. Home University
            </label>
            <select
              value={homeUniversity}
              onChange={(e) => setHomeUniversity(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5CEBF] bg-[#FAF8F5] text-xs font-bold text-[#172126] focus:outline-none"
            >
              <option value="State Level">State Level</option>
              <option value="Mumbai University">Mumbai University (HU)</option>
              <option value="Savitribai Phule Pune University">Pune University (HU)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#172126] uppercase tracking-wider mb-1.5">
              5. Candidature
            </label>
            <select
              value={candidatureType}
              onChange={(e) => setCandidatureType(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5CEBF] bg-[#FAF8F5] text-xs font-bold text-[#172126] focus:outline-none"
            >
              <option value="Type A">Maharashtra State (Type A)</option>
              <option value="Type B">Maharashtra State (Type B)</option>
              <option value="OMS">All India (OMS)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#172126] uppercase tracking-wider mb-1.5">
              6. Year & CAP Round
            </label>
            <div className="flex gap-1.5">
              <select
                value={admissionYear}
                onChange={(e) => setAdmissionYear(e.target.value)}
                className="w-1/2 px-2 py-2.5 rounded-xl border border-[#D5CEBF] bg-[#FAF8F5] text-xs font-bold text-[#172126] focus:outline-none"
              >
                <option value="2024">2024</option>
                <option value="2023">2023</option>
                <option value="2025">2025</option>
              </select>
              <select
                value={capRound}
                onChange={(e) => setCapRound(e.target.value)}
                className="w-1/2 px-2 py-2.5 rounded-xl border border-[#D5CEBF] bg-[#FAF8F5] text-xs font-bold text-[#172126] focus:outline-none"
              >
                <option value="Round 1">R1</option>
                <option value="Round 2">R2</option>
                <option value="Round 3">R3</option>
              </select>
            </div>
          </div>
        </div>

        {/* 2-Column Workspace: Left = My Option Form, Right = Available Benchmarks */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT: Preference Option Form Builder (7 Columns) */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-[#E2DDD2] shadow-sm space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#172126]">
                  My Preference Order List ({selectedList.length} Choices)
                </h2>
                <p className="text-xs text-[#6B7280]">
                  Order from highest personal aspiration (#1) downwards.
                </p>
              </div>

              <span className="text-xs font-bold text-[#123C35] bg-[#E4EDE6] px-3 py-1 rounded-full">
                Target: {numericPercentile.toFixed(2)}%
              </span>
            </div>

            {selectedList.length === 0 ? (
              <div className="py-16 text-center border-2 border-dashed border-[#E2DDD2] rounded-2xl space-y-2">
                <Building className="w-8 h-8 text-[#9CA3AF] mx-auto" />
                <p className="text-sm font-bold text-[#172126]">No choices in your option form yet</p>
                <p className="text-xs text-[#6B7280]">Click "+ Add to Option Form" from the right list to insert colleges.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {selectedList.map((item, index) => {
                  const suitability = getSuitability(item.cutoffPercentile);
                  return (
                    <div
                      key={item.id}
                      className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E2DDD2] flex items-center justify-between gap-3 hover:border-[#123C35] transition-all"
                    >
                      <div className="flex items-center gap-3">
                        {/* Preference Number Badge */}
                        <div className="w-8 h-8 rounded-xl bg-[#123C35] text-[#D9F36D] font-extrabold text-xs flex items-center justify-center flex-shrink-0">
                          #{index + 1}
                        </div>

                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-bold text-xs text-[#172126]">{item.collegeName}</h3>
                          </div>
                          <p className="text-[11px] text-[#6B7280] mt-0.5">
                            {item.programmeName} • Choice Code: <code className="font-mono font-bold text-[#123C35]">{item.choiceCode}</code>
                          </p>
                          <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[10px]">
                            <span className="font-bold text-[#123C35]">{item.admissionYear} {item.capRound} Cutoff: {item.cutoffPercentile}%</span>
                            <span>•</span>
                            <span className="text-[#6B7280]">Avg CTC: {item.avgCtc !== null ? `₹${item.avgCtc} LPA` : 'Not Available'}</span>
                            <span>•</span>
                            <span className="text-[#6B7280]">Fees: {item.totalFees !== null ? `₹${item.totalFees.toLocaleString('en-IN')}` : 'Not Available'}</span>
                            <span>•</span>
                            <span className={`px-2 py-0.5 rounded font-bold border ${suitability.color}`}>
                              {suitability.label}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Move Up/Down & Remove Buttons */}
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <button
                          onClick={() => moveUp(index)}
                          disabled={index === 0}
                          className="p-1.5 rounded-lg hover:bg-white text-xs disabled:opacity-30"
                          title="Move up"
                        >
                          ▲
                        </button>
                        <button
                          onClick={() => moveDown(index)}
                          disabled={index === selectedList.length - 1}
                          className="p-1.5 rounded-lg hover:bg-white text-xs disabled:opacity-30"
                          title="Move down"
                        >
                          ▼
                        </button>
                        <button
                          onClick={() => handleRemove(item.id)}
                          className="p-1.5 rounded-lg hover:bg-red-50 text-red-500"
                          title="Remove choice"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="p-4 rounded-2xl bg-[#E4EDE6] text-[#123C35] text-xs flex items-start gap-2.5">
              <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <p className="leading-relaxed text-[11px]">
                <span className="font-bold">Official CAP Guideline:</span> DTE does not penalize you for placing ambitious options at Preference 1. Always list your dream college first—if not allotted, the portal moves seamlessly to Preference 2.
              </p>
            </div>
          </div>

          {/* RIGHT: Available Maharashtra Institutes Pool (5 Columns) */}
          <div className="lg:col-span-5 bg-white rounded-3xl p-6 sm:p-8 border border-[#E2DDD2] shadow-sm space-y-6">
            <div>
              <h2 className="text-lg font-bold text-[#172126]">Maharashtra Benchmark Pool</h2>
              <p className="text-xs text-[#6B7280]">
                Verified government-aided and autonomous institutes accepting MAH MBA CET.
              </p>
            </div>

            <div className="space-y-3">
              {loadingPool ? (
                <div className="p-8 text-center text-xs text-[#556960]">
                  Loading official cutoffs from live database...
                </div>
              ) : availablePool.length === 0 ? (
                <div className="p-8 text-center border-2 border-dashed border-[#E2DDD2] rounded-2xl space-y-2">
                  <AlertTriangle className="w-6 h-6 text-amber-500 mx-auto" />
                  <p className="text-xs font-bold text-[#172126]">Official Cutoffs Awaiting Import</p>
                  <p className="text-[11px] text-[#6B7280]">
                    Zero synthetic cutoff records are permitted. Use the Admin Data Import Centre to load official CET Cell cutoff merit lists.
                  </p>
                </div>
              ) : (
                availablePool.map((poolItem) => {
                  const isAdded = selectedList.some((s) => s.id === poolItem.id);
                  const suitability = getSuitability(poolItem.cutoffPercentile);
                  return (
                    <div
                      key={poolItem.id}
                      className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E2DDD2] space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[10px] font-bold text-[#123C35] bg-white border border-[#E2DDD2] px-2 py-0.5 rounded">
                            {poolItem.shortCode}
                          </span>
                          <h4 className="font-bold text-xs text-[#172126] mt-1">{poolItem.collegeName}</h4>
                        </div>
                        <span className={`text-[10px] px-2 py-0.5 rounded font-bold border ${suitability.color}`}>
                          {suitability.label}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs pt-1">
                        <div>
                          <span className="text-[10px] text-[#6B7280] block">{poolItem.admissionYear} {poolItem.capRound} Cutoff</span>
                          <span className="font-black text-[#123C35]">{poolItem.cutoffPercentile}%</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[#6B7280] block">Avg CTC</span>
                          <span className="font-black text-[#172126]">
                            {poolItem.avgCtc !== null ? `₹${poolItem.avgCtc} LPA` : 'Not Available'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[#6B7280] block">Choice Code</span>
                          <span className="font-mono text-[11px] font-bold text-[#123C35]">{poolItem.choiceCode}</span>
                        </div>
                      </div>

                      <button
                        onClick={() => handleAddProgramme(poolItem)}
                        disabled={isAdded}
                        className={`w-full py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                          isAdded
                            ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                            : 'bg-[#123C35] text-white hover:bg-[#1B544B]'
                        }`}
                      >
                        {isAdded ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                            <span>Added to Preference Form</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5 text-[#D9F36D]" />
                            <span>+ Add to Option Form</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
