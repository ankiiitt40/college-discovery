'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  Users, 
  Calendar, 
  Clock, 
  GraduationCap, 
  Star, 
  CheckCircle2, 
  ArrowRight, 
  MessageSquare, 
  ShieldCheck, 
  Video, 
  Briefcase,
  Sparkles,
  Award
} from 'lucide-react';

interface Mentor {
  id: string;
  name: string;
  college: string;
  batch: string;
  currentRole: string;
  company: string;
  cetPercentile: number;
  expertise: string[];
  slotsAvailable: string[];
  sessionType: string;
  avatarInitials: string;
  bio: string;
}

const MENTORS: Mentor[] = [
  {
    id: 'm1',
    name: 'Rohan Deshmukh',
    college: 'JBIMS Mumbai',
    batch: 'Class of 2023',
    currentRole: 'Investment Banking Associate',
    company: 'Avendus Capital',
    cetPercentile: 99.98,
    expertise: ['CAP Round 1 Strategy', 'JBIMS MMS Reality', 'Finance Placement Prep'],
    slotsAvailable: ['Today, 7:00 PM', 'Tomorrow, 8:30 PM', 'Saturday, 11:00 AM'],
    sessionType: '1-on-1 Video Session (45 mins)',
    avatarInitials: 'RD',
    bio: 'Converted JBIMS with 99.98 percentile in MAH MBA CET. Guided 40+ aspirants through DTE CAP option form building and tier-1 finance placement preparation.',
  },
  {
    id: 'm2',
    name: 'Sneha Kulkarni',
    college: 'SIMSREE Mumbai',
    batch: 'Class of 2024',
    currentRole: 'Product Marketing Manager',
    company: 'Asian Paints',
    cetPercentile: 99.74,
    expertise: ['SIMSREE vs WeSchool ROI', 'Marketing Specialisation', 'Women Category Quota'],
    slotsAvailable: ['Tomorrow, 6:00 PM', 'Thursday, 9:00 PM', 'Sunday, 4:00 PM'],
    sessionType: '1-on-1 Video Session (45 mins)',
    avatarInitials: 'SK',
    bio: 'Specialist in evaluating corporate ROI, brand placement records, and helping students weigh MMS Government seats against private autonomous PGDM programmes.',
  },
  {
    id: 'm3',
    name: 'Aditya Patil',
    college: 'Prin. L.N. Welingkar (WeSchool)',
    batch: 'Class of 2023',
    currentRole: 'Management Consultant',
    company: 'Deloitte India',
    cetPercentile: 99.21,
    expertise: ['WeSchool GD/PI Guidance', 'PGDM vs MMS Selection', 'Consulting & Analytics Track'],
    slotsAvailable: ['Friday, 8:00 PM', 'Saturday, 5:30 PM', 'Sunday, 7:00 PM'],
    sessionType: '1-on-1 Video Session (45 mins)',
    avatarInitials: 'AP',
    bio: 'Helped crack WeSchool PGDM Retail & Business Design interviews. Specialises in profile evaluation for non-engineers and students with gap years.',
  },
  {
    id: 'm4',
    name: 'Priyanka Shinde',
    college: 'PUMBA (Pune University)',
    batch: 'Class of 2022',
    currentRole: 'Senior HR Business Partner',
    company: 'Tata Motors',
    cetPercentile: 98.65,
    expertise: ['Pune University Quota (OHU vs HU)', 'HR & Operations', 'Low Fees High ROI Track'],
    slotsAvailable: ['Tomorrow, 8:00 PM', 'Friday, 6:30 PM', 'Sunday, 11:30 AM'],
    sessionType: '1-on-1 Video Session (45 mins)',
    avatarInitials: 'PS',
    bio: 'Expert on Pune MBA ecosystem, university home university dynamics, document reservation procedures, and placement records in manufacturing & auto giants.',
  },
];

export default function MentorshipPage() {
  const [selectedMentor, setSelectedMentor] = useState<Mentor | null>(MENTORS[0]);
  const [selectedSlot, setSelectedSlot] = useState<string>(MENTORS[0].slotsAvailable[0]);
  const [studentName, setStudentName] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [studentPhone, setStudentPhone] = useState('');
  const [studentScore, setStudentScore] = useState('');
  const [agendaTopic, setAgendaTopic] = useState('Option Form Strategy');
  const [submitted, setSubmitted] = useState(false);

  const handleSelectMentor = (mentor: Mentor) => {
    setSelectedMentor(mentor);
    setSelectedSlot(mentor.slotsAvailable[0]);
  };

  const handleSubmitBooking = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-[#F7F5EF] pt-32 pb-24 text-[#172126]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">

        {/* Hero Banner */}
        <div className="max-w-3xl mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E4EDE6] border border-[#123C35]/15 text-[#123C35] text-xs font-bold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>100% Verified TTP Alumni Network</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#123C35]">
            Book a 1-on-1 Strategy Session with Top 1% Mentors
          </h1>
          <p className="mt-3 text-base sm:text-lg text-[#556960] font-normal leading-relaxed">
            Get unfiltered guidance from real alumni of JBIMS, SIMSREE, PUMBA & WeSchool. Verify your CAP preference order, review your shortlist, and prepare for GD/PI.
          </p>
        </div>

        {/* Mentorship Highlights / Trust Bar */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
          <div className="bg-white border border-[#E2DDD2] rounded-2xl p-4 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#E4EDE6] text-[#123C35] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-[#123C35]">Zero Commercial Agendas</h3>
              <p className="text-[11px] text-[#556960]">Mentors do not receive college recruitment commissions.</p>
            </div>
          </div>

          <div className="bg-white border border-[#E2DDD2] rounded-2xl p-4 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#E4EDE6] text-[#123C35] flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-[#123C35]">Real Cutoff Achievers</h3>
              <p className="text-[11px] text-[#556960]">All mentors hold 98.5+ to 99.9+ percentile scores in CET/CAT.</p>
            </div>
          </div>

          <div className="bg-white border border-[#E2DDD2] rounded-2xl p-4 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#E4EDE6] text-[#123C35] flex items-center justify-center shrink-0">
              <Video className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-[#123C35]">Live Google Meet Session</h3>
              <p className="text-[11px] text-[#556960]">Direct 45-min video call with interactive screen sharing.</p>
            </div>
          </div>
        </div>

        {/* Main Content Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: Mentor List */}
          <div className="lg:col-span-7 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#123C35] mb-2">Available Alumni Mentors</h2>

            {MENTORS.map((m) => {
              const isSelected = selectedMentor?.id === m.id;
              return (
                <div
                  key={m.id}
                  onClick={() => handleSelectMentor(m)}
                  className={`p-5 rounded-3xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-white border-[#123C35] shadow-lg ring-2 ring-[#123C35]/10'
                      : 'bg-white border-[#E2DDD2] hover:border-[#123C35]/40 shadow-xs'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-[#123C35] text-[#D9F36D] font-black text-sm flex items-center justify-center shrink-0 shadow-sm">
                        {m.avatarInitials}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-extrabold text-[#123C35]">{m.name}</h3>
                          <span className="px-2 py-0.5 rounded-full bg-[#E4EDE6] text-[#123C35] text-[10px] font-black">
                            {m.cetPercentile}%ile CET
                          </span>
                        </div>
                        <p className="text-xs font-bold text-[#172126] mt-0.5">{m.college} • {m.batch}</p>
                        <p className="text-xs text-[#556960] flex items-center gap-1 mt-0.5">
                          <Briefcase className="w-3.5 h-3.5 text-[#556960]" />
                          <span>{m.currentRole} at <strong className="text-[#172126]">{m.company}</strong></span>
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold ${
                        isSelected ? 'bg-[#123C35] text-[#D9F36D]' : 'bg-[#FAF8F5] text-[#556960]'
                      }`}>
                        {isSelected ? 'Selected' : 'Select'}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-[#556960] mt-3 leading-relaxed">
                    {m.bio}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {m.expertise.map((tag, idx) => (
                      <span key={idx} className="px-2 py-0.5 rounded-md bg-[#FAF8F5] text-[#123C35] border border-[#E2DDD2] text-[10px] font-medium">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Column: Booking Form */}
          <div className="lg:col-span-5 lg:sticky lg:top-28">
            <div className="bg-white border border-[#E2DDD2] rounded-3xl p-6 sm:p-7 shadow-xl">
              
              {submitted ? (
                <div className="py-8 text-center space-y-4">
                  <div className="w-14 h-14 rounded-full bg-[#E4EDE6] text-[#123C35] flex items-center justify-center mx-auto shadow-sm">
                    <CheckCircle2 className="w-8 h-8 text-[#123C35]" />
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-[#123C35]">Appointment Requested!</h3>
                    <p className="text-xs text-[#556960] mt-1 max-w-sm mx-auto">
                      We have notified <strong>{selectedMentor?.name}</strong>. You will receive a Google Calendar invitation with meeting link at <strong>{studentEmail || 'your email'}</strong> within 2 hours.
                    </p>
                  </div>
                  <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E2DDD2] text-left text-xs space-y-1.5">
                    <p className="text-[#556960]"><strong>Mentor:</strong> {selectedMentor?.name} ({selectedMentor?.college})</p>
                    <p className="text-[#556960]"><strong>Confirmed Slot:</strong> {selectedSlot}</p>
                    <p className="text-[#556960]"><strong>Topic:</strong> {agendaTopic}</p>
                  </div>
                  <button
                    onClick={() => setSubmitted(false)}
                    className="w-full py-2.5 rounded-full bg-[#123C35] text-white text-xs font-bold hover:bg-[#0c2924]"
                  >
                    Book Another Session
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmitBooking} className="space-y-4">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#556960]">Step 2 of 2</span>
                    <h3 className="text-lg font-black text-[#123C35]">Confirm Session Details</h3>
                    <p className="text-xs text-[#556960] mt-0.5">
                      Session with <strong>{selectedMentor?.name}</strong> ({selectedMentor?.college})
                    </p>
                  </div>

                  {/* Slot Selection */}
                  <div>
                    <label className="block text-xs font-bold text-[#172126] mb-1.5 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#123C35]" />
                      <span>Choose Slot</span>
                    </label>
                    <div className="space-y-2">
                      {selectedMentor?.slotsAvailable.map((slot) => (
                        <label
                          key={slot}
                          className={`flex items-center justify-between p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                            selectedSlot === slot
                              ? 'border-[#123C35] bg-[#E4EDE6]/40 font-bold text-[#123C35]'
                              : 'border-[#E2DDD2] hover:bg-[#FAF8F5] text-[#556960]'
                          }`}
                        >
                          <span>{slot}</span>
                          <input
                            type="radio"
                            name="slot"
                            checked={selectedSlot === slot}
                            onChange={() => setSelectedSlot(slot)}
                            className="accent-[#123C35]"
                          />
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Student Details */}
                  <div className="space-y-3 pt-2">
                    <div>
                      <label className="block text-xs font-bold text-[#172126] mb-1">Your Full Name</label>
                      <input
                        type="text"
                        required
                        value={studentName}
                        onChange={(e) => setStudentName(e.target.value)}
                        placeholder="e.g. Rahul Sharma"
                        className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#E2DDD2] bg-[#FAF8F5] focus:outline-none focus:ring-2 focus:ring-[#123C35]/30 focus:border-[#123C35]"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-[#172126] mb-1">Email Address</label>
                        <input
                          type="email"
                          required
                          value={studentEmail}
                          onChange={(e) => setStudentEmail(e.target.value)}
                          placeholder="name@email.com"
                          className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#E2DDD2] bg-[#FAF8F5] focus:outline-none focus:ring-2 focus:ring-[#123C35]/30"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#172126] mb-1">WhatsApp No.</label>
                        <input
                          type="tel"
                          required
                          value={studentPhone}
                          onChange={(e) => setStudentPhone(e.target.value)}
                          placeholder="+91 98765 43210"
                          className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#E2DDD2] bg-[#FAF8F5] focus:outline-none focus:ring-2 focus:ring-[#123C35]/30"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-[#172126] mb-1">Exam & Score</label>
                        <input
                          type="text"
                          value={studentScore}
                          onChange={(e) => setStudentScore(e.target.value)}
                          placeholder="e.g. CET 99.12"
                          className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#E2DDD2] bg-[#FAF8F5] focus:outline-none focus:ring-2 focus:ring-[#123C35]/30"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#172126] mb-1">Discussion Focus</label>
                        <select
                          value={agendaTopic}
                          onChange={(e) => setAgendaTopic(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#E2DDD2] bg-[#FAF8F5] focus:outline-none focus:ring-2 focus:ring-[#123C35]/30 font-medium"
                        >
                          <option>CAP Option Form Review</option>
                          <option>MMS vs PGDM Decision</option>
                          <option>GD/PI Interview Strategy</option>
                          <option>College Shortlist Audit</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="w-full py-3.5 px-4 rounded-full bg-[#123C35] text-white text-xs font-extrabold hover:bg-[#0c2924] transition-all shadow-md flex items-center justify-center gap-2 group"
                    >
                      <span>Confirm 1-on-1 Mentor Slot</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </button>
                    <p className="text-[10px] text-center text-[#556960] mt-2">
                      Free introductory session for TTP registered aspirants. No hidden fees.
                    </p>
                  </div>
                </form>
              )}

            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
