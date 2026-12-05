'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Briefcase, 
  ArrowLeft, 
  Plus, 
  Calendar, 
  IndianRupee, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  FileText
} from 'lucide-react';

interface ApplicationItem {
  id: string;
  college_name: string;
  programme: string;
  application_fee: number;
  status: 'draft' | 'submitted' | 'interview_scheduled' | 'admitted' | 'rejected';
  deadline_date?: string;
  interview_date?: string;
  notes?: string;
}

export default function StudentApplicationsPage() {
  const [applications, setApplications] = useState<ApplicationItem[]>([
    {
      id: 'app-1',
      college_name: 'Prin. L. N. Welingkar Institute (WeSchool)',
      programme: 'PGDM Phase 2',
      application_fee: 3000,
      status: 'submitted',
      deadline_date: '2025-01-31',
      interview_date: '2025-02-14',
      notes: 'GD/PI round preparation with TTP mentor scheduled.',
    },
    {
      id: 'app-2',
      college_name: 'N. L. Dalmia Institute of Management Studies',
      programme: 'PGDM Finance',
      application_fee: 2500,
      status: 'draft',
      deadline_date: '2025-02-28',
      notes: 'Need to upload graduation semester 6 marksheet.',
    },
    {
      id: 'app-3',
      college_name: 'DTE Maharashtra Centralised Admission Process (CAP)',
      programme: 'MMS - State Level Option Form',
      application_fee: 1000,
      status: 'draft',
      deadline_date: '2025-06-30',
      notes: 'CAP Round 1 choice code preference list being prepared on TTP simulator.',
    }
  ]);

  const [showAddModal, setShowAddModal] = useState(false);
  const [newCollege, setNewCollege] = useState('');
  const [newProg, setNewProg] = useState('');
  const [newFee, setNewFee] = useState('2000');
  const [newDeadline, setNewDeadline] = useState('');

  const totalSpent = applications.reduce((sum, a) => sum + (a.status !== 'draft' ? a.application_fee : 0), 0);
  const totalBudgeted = applications.reduce((sum, a) => sum + a.application_fee, 0);

  const handleAddApplication = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCollege) return;
    const item: ApplicationItem = {
      id: `app-${Date.now()}`,
      college_name: newCollege,
      programme: newProg || 'PGDM / MMS',
      application_fee: parseInt(newFee) || 0,
      status: 'submitted',
      deadline_date: newDeadline,
    };
    setApplications([...applications, item]);
    setShowAddModal(false);
    setNewCollege('');
    setNewProg('');
  };

  return (
    <div className="min-h-screen bg-[#F7F5EF] pt-28 pb-20 text-[#172126]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">

        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs font-semibold text-[#556960] mb-4">
          <Link href="/dashboard" className="hover:text-[#123C35] flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>My MBA Journey</span>
          </Link>
          <span>/</span>
          <span className="text-[#123C35] font-bold">Applications & Expense Tracker</span>
        </div>

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E4EDE6] text-[#123C35] text-xs font-bold uppercase tracking-wider mb-2">
              <Briefcase className="w-3.5 h-3.5" />
              <span>Personal Admission Pipeline</span>
            </div>
            <h1 className="text-3xl font-extrabold text-[#123C35] tracking-tight">
              My Applications & Expenses
            </h1>
            <p className="text-sm text-[#556960] mt-1">
              Track submitted forms, upcoming interview dates, and monitor your exact financial spending on entrance forms.
            </p>
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#123C35] text-[#D9F36D] text-xs font-bold hover:bg-[#0c2924] shadow-md transition-colors self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Log New Application</span>
          </button>
        </div>

        {/* Expense Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="bg-white border border-[#E2DDD2] rounded-2xl p-5 shadow-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-[#556960]">Actual Spent so far</span>
            <p className="text-2xl font-black text-[#123C35] mt-1">₹{totalSpent.toLocaleString('en-IN')}</p>
            <p className="text-[11px] text-[#556960] mt-0.5">Paid for submitted applications</p>
          </div>

          <div className="bg-white border border-[#E2DDD2] rounded-2xl p-5 shadow-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-[#556960]">Total Planned Budget</span>
            <p className="text-2xl font-black text-[#123C35] mt-1">₹{totalBudgeted.toLocaleString('en-IN')}</p>
            <p className="text-[11px] text-[#556960] mt-0.5">Across all {applications.length} target forms</p>
          </div>

          <div className="bg-white border border-[#E2DDD2] rounded-2xl p-5 shadow-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-[#556960]">Active Pipelines</span>
            <p className="text-2xl font-black text-[#123C35] mt-1">{applications.filter(a => a.status !== 'rejected').length}</p>
            <p className="text-[11px] text-[#556960] mt-0.5">Forms under active consideration</p>
          </div>
        </div>

        {/* Applications List */}
        <div className="space-y-4">
          {applications.map((app) => (
            <div key={app.id} className="bg-white border border-[#E2DDD2] rounded-2xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-extrabold text-[#123C35]">{app.college_name}</h3>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                    app.status === 'submitted'
                      ? 'bg-blue-100 text-blue-800'
                      : app.status === 'interview_scheduled'
                      ? 'bg-purple-100 text-purple-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}>
                    {app.status.replace('_', ' ')}
                  </span>
                </div>
                <p className="text-xs text-[#556960] mt-0.5">{app.programme} • Form Fee: ₹{app.application_fee}</p>
                {app.notes && (
                  <p className="text-[11px] text-[#556960] mt-2 italic bg-[#FAF8F5] p-2 rounded-lg border border-[#EFECE4]">
                    {app.notes}
                  </p>
                )}
              </div>

              <div className="text-right shrink-0">
                {app.deadline_date && (
                  <div className="text-xs font-semibold text-[#172126] flex items-center sm:justify-end gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#556960]" />
                    <span>Deadline: {app.deadline_date}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Modal: Log New Application */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#E2DDD2]">
              <h3 className="text-base font-extrabold text-[#123C35] mb-4">Log College Application</h3>
              <form onSubmit={handleAddApplication} className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold mb-1">Business School Name</label>
                  <input
                    type="text"
                    required
                    value={newCollege}
                    onChange={(e) => setNewCollege(e.target.value)}
                    placeholder="e.g. SIES Navi Mumbai"
                    className="w-full p-2.5 rounded-xl border border-[#E2DDD2] bg-[#FAF8F5]"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Programme</label>
                  <input
                    type="text"
                    value={newProg}
                    onChange={(e) => setNewProg(e.target.value)}
                    placeholder="e.g. PGDM / MMS"
                    className="w-full p-2.5 rounded-xl border border-[#E2DDD2] bg-[#FAF8F5]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold mb-1">Application Fee (₹)</label>
                    <input
                      type="number"
                      value={newFee}
                      onChange={(e) => setNewFee(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-[#E2DDD2] bg-[#FAF8F5]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Deadline Date</label>
                    <input
                      type="date"
                      value={newDeadline}
                      onChange={(e) => setNewDeadline(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-[#E2DDD2] bg-[#FAF8F5]"
                    />
                  </div>
                </div>

                <div className="pt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="flex-1 py-2.5 rounded-full border border-[#E2DDD2] font-bold text-[#556960]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-full bg-[#123C35] text-white font-bold"
                  >
                    Save Application
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
