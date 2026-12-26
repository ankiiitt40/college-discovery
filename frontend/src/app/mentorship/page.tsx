'use client';

import { useState } from 'react';
import { CheckCircle2, PhoneCall, ShieldCheck, GraduationCap, ArrowRight } from 'lucide-react';
import Link from 'next/link';

const EXAMS = ['MAH MBA CET', 'CAT 2026', 'XAT 2026', 'CMAT', 'NMAT', 'SNAP', 'MAT', 'ATMA'];

export default function AdmissionCounselingPage() {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [email, setEmail] = useState('');
  const [examInterest, setExamInterest] = useState('MAH MBA CET');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email.trim() || undefined,
          exam: examInterest,
          score: `City: ${city.trim() || 'Mumbai'}`,
          collegeName: 'Brightwayz Admission Counseling',
          programmeName: 'Free 1-on-1 Advisory',
          ttpConsent: true,
          partnerConsent: false,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not submit your request. Please try again.');
        return;
      }
      setSubmitted(true);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F5EF] pt-28 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left Info Panel */}
        <div className="lg:col-span-5 bg-[#123C35] text-white rounded-3xl p-8 flex flex-col justify-between shadow-xl">
          <div className="space-y-5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D9F36D] text-[#123C35] text-[11px] font-black uppercase tracking-wider">
              <GraduationCap className="w-3.5 h-3.5" /> Free Consultation
            </span>
            <h1 className="text-3xl font-extrabold leading-tight">
              Your dream college is <span className="text-[#D9F36D]">one form away.</span>
            </h1>
            <p className="text-sm text-white/80 leading-relaxed">
              Get free 1-on-1 admission counseling for MMS, PGDM, and MBA programmes. Our experts help you shortlist colleges, understand CAP rounds, and track deadlines.
            </p>

            <div className="pt-2 space-y-2.5 text-xs text-white/85">
              <div className="flex items-center gap-2">
                <PhoneCall className="w-4 h-4 text-[#D9F36D]" />
                <span>Expert callback within 24 hours</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#D9F36D]" />
                <span>100% free counseling — no hidden fees</span>
              </div>
            </div>
          </div>

          <div className="pt-6 mt-6 border-t border-white/10">
            <p className="text-[11px] uppercase tracking-wider text-white/60 font-bold mb-2">Exams We Cover</p>
            <div className="flex flex-wrap gap-1.5">
              {EXAMS.map((ex) => (
                <span key={ex} className="px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-semibold">
                  {ex}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-[#E2DDD2] p-8 shadow-sm">
          {submitted ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-10 space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h2 className="text-2xl font-extrabold text-[#172126]">Request Received!</h2>
              <p className="text-sm text-[#556960] max-w-md">
                Thank you, <span className="font-bold text-[#172126]">{fullName}</span>. Our admission counselor will reach out to you on <span className="font-bold">{phone}</span> within 24 hours.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Link
                  href="/colleges"
                  className="px-5 py-2.5 rounded-xl bg-[#D9F36D] text-[#123C35] text-xs font-extrabold hover:bg-[#c8e358] transition"
                >
                  Explore Colleges →
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setFullName('');
                    setPhone('');
                    setEmail('');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-[#123C35] text-white text-xs font-bold"
                >
                  Submit Another Request
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <span className="text-[11px] font-black uppercase tracking-wider text-amber-600">
                  + Limited Spots Available
                </span>
                <h2 className="text-2xl font-extrabold text-[#172126] mt-1">Tell us about yourself</h2>
                <p className="text-xs text-[#6B7280] mt-0.5">Our admission expert will reach out within 24 hrs.</p>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#556960] mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Rahul Sharma"
                  className="w-full px-4 py-2.5 rounded-xl border border-[#E2DDD2] text-sm outline-none focus:border-[#123C35]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#556960] mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="98XXXXXXXX"
                    className="w-full px-4 py-2.5 rounded-xl border border-[#E2DDD2] text-sm outline-none focus:border-[#123C35]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#556960] mb-1">
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Mumbai"
                    className="w-full px-4 py-2.5 rounded-xl border border-[#E2DDD2] text-sm outline-none focus:border-[#123C35]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#556960] mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@email.com"
                  className="w-full px-4 py-2.5 rounded-xl border border-[#E2DDD2] text-sm outline-none focus:border-[#123C35]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#556960] mb-1">
                  Exam Interest
                </label>
                <select
                  value={examInterest}
                  onChange={(e) => setExamInterest(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-[#E2DDD2] text-sm bg-white outline-none focus:border-[#123C35]"
                >
                  {EXAMS.map((ex) => (
                    <option key={ex} value={ex}>
                      {ex}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 px-5 rounded-xl bg-[#123C35] hover:bg-[#1B544B] text-white text-sm font-bold flex items-center justify-center gap-2 transition disabled:opacity-50"
              >
                <span>{submitting ? 'Submitting...' : 'Request Free Consultation'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <p className="text-[11px] text-center text-[#6B7280]">
                No spam. 100% free admission counseling.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
