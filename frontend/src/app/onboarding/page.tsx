'use client';

import { ADMISSION_YEAR_OPTIONS, CURRENT_ADMISSION_YEAR } from '@/lib/formatters';
import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Check, Sparkles } from 'lucide-react';

export default function OnboardingPage() {
  const router = useRouter();

  const [admissionYear, setAdmissionYear] = useState(String(CURRENT_ADMISSION_YEAR));
  const [selectedExams, setSelectedExams] = useState<string[]>(['MAH MBA CET']);
  const [percentile, setPercentile] = useState('');
  const [selectedLocations, setSelectedLocations] = useState<string[]>(['Mumbai']);
  const [programmeType, setProgrammeType] = useState<string[]>(['MMS']);
  const [budgetRange, setBudgetRange] = useState('₹2–5 Lakhs');
  const [saving, setSaving] = useState(false);

  const toggleArrayItem = (list: string[], setList: (v: string[]) => void, item: string) => {
    if (list.includes(item)) {
      setList(list.filter((x) => x !== item));
    } else {
      setList([...list, item]);
    }
  };

  const handleSavePreferences = async (skip: boolean = false) => {
    setSaving(true);
    try {
      if (!skip) {
        await fetch('/api/student/preferences', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            admissionYear: parseInt(admissionYear) || CURRENT_ADMISSION_YEAR,
            exams: selectedExams,
            percentile: parseFloat(percentile) || null,
            locations: selectedLocations,
            programmes: programmeType,
            budgetRange,
          }),
        });
      }
      router.push('/dashboard');
      router.refresh();
    } catch {
      router.push('/dashboard');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F5EF] py-16 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      
      {/* Background Dot Matrix */}
      <div 
        className="absolute inset-0 pointer-events-none opacity-40" 
        style={{ 
          backgroundImage: 'radial-gradient(#123C35 0.75px, transparent 0.75px)', 
          backgroundSize: '24px 24px' 
        }} 
      />

      <div className="relative max-w-2xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E4EDE6] text-[#123C35] text-[11px] font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-[#123C35]" />
            <span>OPTIONAL STUDENT ONBOARDING</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#172126] tracking-tight">
            Let's find your kind of college.
          </h1>
          <p className="text-sm font-serif italic text-[#123C35] max-w-md mx-auto">
            Personalise your Maharashtra MBA discovery, cutoff recommendations and deadline alerts.
          </p>
        </div>

        {/* Questionnaire Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-[#E2DDD2] shadow-xl space-y-8">
          
          {/* Target Year */}
          <div className="space-y-3">
            <label className="text-xs font-bold text-[#172126] uppercase tracking-wider">
              1. Target Admission Year
            </label>
            <div className="flex gap-3">
              {ADMISSION_YEAR_OPTIONS.map((y) => String(y)).map((year) => (
                <button
                  key={year}
                  type="button"
                  onClick={() => setAdmissionYear(year)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border ${
                    admissionYear === year
                      ? 'bg-[#123C35] text-white border-[#123C35]'
                      : 'bg-[#FAF8F5] text-[#172126] border-[#E2DDD2] hover:border-[#123C35]'
                  }`}
                >
                  {year} Batch
                </button>
              ))}
            </div>
          </div>

          {/* Entrance Exams */}
          <div className="space-y-3">
            <label className="text-xs font-bold text-[#172126] uppercase tracking-wider">
              2. Entrance Exams you are taking
            </label>
            <div className="flex flex-wrap gap-2">
              {['MAH MBA CET', 'CAT', 'CMAT', 'XAT', 'ATMA', 'MAT'].map((exam) => {
                const active = selectedExams.includes(exam);
                return (
                  <button
                    key={exam}
                    type="button"
                    onClick={() => toggleArrayItem(selectedExams, setSelectedExams, exam)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all border flex items-center gap-1.5 ${
                      active
                        ? 'bg-[#123C35] text-white border-[#123C35]'
                        : 'bg-[#FAF8F5] text-[#172126] border-[#E2DDD2]'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5 text-[#D9F36D]" />}
                    <span>{exam}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Percentile */}
          <div className="space-y-3">
            <label className="text-xs font-bold text-[#172126] uppercase tracking-wider">
              3. Expected or Actual Percentile
            </label>
            <div className="max-w-xs">
              <input
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={percentile}
                onChange={(e) => setPercentile(e.target.value)}
                placeholder="e.g. 99.45"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5CEBF] bg-[#FAF8F5] focus:bg-white text-xs font-bold text-[#172126] focus:outline-none focus:border-[#123C35]"
              />
              <span className="text-[10px] text-[#6B7280] mt-1 block">
                Leave empty if taking the exam later
              </span>
            </div>
          </div>

          {/* Preferred Locations */}
          <div className="space-y-3">
            <label className="text-xs font-bold text-[#172126] uppercase tracking-wider">
              4. Preferred Maharashtra Cities
            </label>
            <div className="flex flex-wrap gap-2">
              {['Mumbai & MMR', 'Pune', 'Nagpur', 'Nashik', 'Aurangabad'].map((loc) => {
                const active = selectedLocations.includes(loc);
                return (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => toggleArrayItem(selectedLocations, setSelectedLocations, loc)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all border flex items-center gap-1.5 ${
                      active
                        ? 'bg-[#123C35] text-white border-[#123C35]'
                        : 'bg-[#FAF8F5] text-[#172126] border-[#E2DDD2]'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5 text-[#D9F36D]" />}
                    <span>{loc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Programmes */}
          <div className="space-y-3">
            <label className="text-xs font-bold text-[#172126] uppercase tracking-wider">
              5. Programme Preference
            </label>
            <div className="flex flex-wrap gap-2">
              {['MMS (Govt CAP Route)', 'Autonomous PGDM', 'University MBA'].map((prog) => {
                const active = programmeType.includes(prog);
                return (
                  <button
                    key={prog}
                    type="button"
                    onClick={() => toggleArrayItem(programmeType, setProgrammeType, prog)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all border flex items-center gap-1.5 ${
                      active
                        ? 'bg-[#123C35] text-white border-[#123C35]'
                        : 'bg-[#FAF8F5] text-[#172126] border-[#E2DDD2]'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5 text-[#D9F36D]" />}
                    <span>{prog}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Actions */}
          <div className="pt-6 border-t border-[#EFECE4] flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => handleSavePreferences(true)}
              className="text-xs font-semibold text-[#6B7280] hover:text-[#172126] underline underline-offset-2"
            >
              Skip for now
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => handleSavePreferences(false)}
              className="px-6 py-3 rounded-xl bg-[#123C35] hover:bg-[#1B544B] text-white text-xs font-bold flex items-center gap-2 shadow-sm transition-all"
            >
              <span>{saving ? 'Saving...' : 'Go to My Dashboard'}</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#D9F36D]" />
            </button>
          </div>

        </div>

      </div>
    </div>
  );
}
