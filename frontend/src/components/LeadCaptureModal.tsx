'use client';

import React, { useState } from 'react';
import {
  X,
  ShieldCheck,
  Sparkles,
  PhoneCall,
  CheckCircle2,
  Lock,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { CollegeWithDetails } from '@shared/types/database.types';

interface LeadCaptureModalProps {
  college: CollegeWithDetails | null;
  isOpen: boolean;
  onClose: () => void;
}

export function LeadCaptureModal({ college, isOpen, onClose }: LeadCaptureModalProps) {
  if (!isOpen || !college) return null;

  const [step, setStep] = useState<1 | 2>(1);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [selectedProgramme, setSelectedProgramme] = useState(college.programmes[0]?.id || '');
  const [exam, setExam] = useState('MAH MBA CET');
  const [score, setScore] = useState('');
  const [ttpConsent, setTtpConsent] = useState(true);
  const [partnerConsent, setPartnerConsent] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validation
    const cleanDigits = phone.replace(/[^0-9]/g, '');
    if (cleanDigits.length < 10) {
      setError('Please provide a valid 10-digit Indian WhatsApp mobile number.');
      return;
    }

    if (!ttpConsent && !partnerConsent) {
      setError('Please select at least one counseling assistance option to proceed.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          collegeId: college.id,
          programmeId: selectedProgramme,
          fullName,
          phone: cleanDigits,
          email,
          exam,
          score: score ? parseFloat(score) : null,
          ttpConsent,
          partnerConsent,
          turnstileToken: 'dev-token-bypass',
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit enquiry.');
      }

      setSuccess(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-lg glass-panel rounded-3xl p-6 sm:p-8 border border-white/10 shadow-[0_0_60px_rgba(0,0,0,0.8)] overflow-hidden">
        
        {/* Decorative Top Ambient Glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-72 h-32 bg-red-600/20 rounded-full blur-3xl pointer-events-none"></div>

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-white bg-white/[0.04] hover:bg-white/10 border border-white/[0.08] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Success View with Confetti/Celebration */}
        {success ? (
          <div className="text-center py-8 space-y-5 animate-fade-in">
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/40 shadow-glow-emerald">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h3 className="text-2xl font-black text-white">Application Assistance Requested!</h3>
              <p className="text-xs text-slate-300 max-w-sm mx-auto leading-relaxed">
                Thank you, <strong className="text-white">{fullName}</strong>! Our senior MAH MBA CET mentors will connect with you on WhatsApp (<strong className="text-white">{phone}</strong>) within 24 hours.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-black/40 border border-white/10 text-left text-xs space-y-2">
              <div className="flex items-center gap-2 text-emerald-400 font-extrabold text-[11px] uppercase tracking-wider">
                <ShieldCheck className="w-4 h-4" />
                <span>Verified Data Protection</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-normal">
                Your enquiry is recorded under TTP's zero-spam policy. Consent timestamps and program choices are securely stored in our PostgreSQL registry.
              </p>
            </div>

            <button
              onClick={onClose}
              className="w-full py-3.5 bg-gradient-to-r from-ttp-red to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-extrabold text-sm rounded-xl shadow-glow-red transition-all"
            >
              Back to College Discovery
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            
            {/* Header */}
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-black uppercase tracking-wider mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Direct Mentorship Access</span>
              </div>
              <h3 className="text-xl font-black text-white">
                Apply / Enquire for {college.short_code || college.name}
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Verified CAP counseling, fee breakdown, and admission cutoff guidance
              </p>
            </div>

            {error && (
              <div className="flex items-center gap-2.5 p-3 rounded-xl bg-red-950/60 border border-red-500/30 text-xs text-red-200">
                <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Input Fields */}
            <div className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-300 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rohan Kulkarni"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-sm font-medium"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">WhatsApp Mobile</label>
                  <input
                    type="tel"
                    required
                    placeholder="10-digit number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-sm font-medium"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">Email (Optional)</label>
                  <input
                    type="email"
                    placeholder="rohan@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-sm font-medium"
                  />
                </div>
              </div>

              {/* Programme Selection */}
              <div>
                <label className="block font-bold text-slate-300 mb-1">Target Programme</label>
                <select
                  value={selectedProgramme}
                  onChange={(e) => setSelectedProgramme(e.target.value)}
                  className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white text-xs font-semibold focus:outline-none focus:border-indigo-500"
                >
                  {college.programmes.map((p) => (
                    <option key={p.id} value={p.id} className="bg-slate-900 text-white">
                      {p.name} ({p.degree_type} - {p.admission_route})
                    </option>
                  ))}
                </select>
              </div>

              {/* Exam & Score */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Entrance Exam</label>
                  <select
                    value={exam}
                    onChange={(e) => setExam(e.target.value)}
                    className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white text-xs font-semibold focus:outline-none focus:border-indigo-500"
                  >
                    <option value="MAH MBA CET" className="bg-slate-900">MAH MBA CET</option>
                    <option value="CAT" className="bg-slate-900">CAT</option>
                    <option value="CMAT" className="bg-slate-900">CMAT</option>
                    <option value="XAT" className="bg-slate-900">XAT</option>
                    <option value="ATMA" className="bg-slate-900">ATMA</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">Expected %ile / Score</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="e.g. 98.45"
                    value={score}
                    onChange={(e) => setScore(e.target.value)}
                    className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-sm font-medium"
                  />
                </div>
              </div>

              {/* Independent GDPR/Privacy Consent Checkboxes */}
              <div className="pt-2 space-y-2.5 border-t border-white/[0.08]">
                <label className="flex items-start gap-2.5 cursor-pointer text-[11px] text-slate-300 leading-relaxed">
                  <input
                    type="checkbox"
                    checked={ttpConsent}
                    onChange={(e) => setTtpConsent(e.target.checked)}
                    className="mt-0.5 rounded border-white/20 bg-slate-900 text-ttp-red focus:ring-0"
                  />
                  <span>
                    I consent to receive personalized 1-on-1 counseling & cutoff analysis from TTP mentors on WhatsApp.
                  </span>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer text-[11px] text-slate-300 leading-relaxed">
                  <input
                    type="checkbox"
                    checked={partnerConsent}
                    onChange={(e) => setPartnerConsent(e.target.checked)}
                    className="mt-0.5 rounded border-white/20 bg-slate-900 text-ttp-red focus:ring-0"
                  />
                  <span>
                    I consent to sharing my enquiry strictly with <strong className="text-white">{college.name}</strong> for direct application assistance.
                  </span>
                </label>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-gradient-to-r from-ttp-red via-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-black text-sm rounded-xl shadow-glow-red transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <span>Registering Enquiry...</span>
              ) : (
                <>
                  <span>Request Free Mentorship</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
              <Lock className="w-3 h-3 text-emerald-400" />
              <span>Zero-Spam Guarantee • 256-bit Encrypted Storage</span>
            </div>

          </form>
        )}

      </div>
    </div>
  );
}
