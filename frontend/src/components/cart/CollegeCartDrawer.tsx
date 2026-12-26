'use client';

import { useState } from 'react';
import { useCollegeCartStore } from '@/lib/stores/useCollegeCartStore';
import { ShoppingBag, X, Trash2, CheckCircle2, ArrowRight } from 'lucide-react';

export function CollegeCartDrawer() {
  const { items, isOpen, removeItem, clearCart, setOpen } = useCollegeCartStore();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [examScore, setExamScore] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || items.length === 0) return;
    setError('');
    setSubmitting(true);
    try {
      const collegeList = items.map((i) => i.shortCode || i.collegeName).join(', ');
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email.trim() || undefined,
          collegeId: items[0]?.collegeId,
          exam: 'Brightwayz Cart',
          score: `${examScore.trim() || 'N/A'} | City: ${city.trim() || 'Mumbai'} | Colleges: ${collegeList}`.slice(0, 240),
          collegeName: `Cart (${items.length}): ${collegeList}`.slice(0, 240),
          programmeName: 'Brightwayz Free Counseling Cart',
          ttpConsent: true,
          partnerConsent: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not submit your college list. Please try again.');
        return;
      }
      setSubmitted(true);
      clearCart();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* Floating Cart Button */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-40 flex items-center gap-2.5 px-4 py-3 rounded-full bg-[#123C35] hover:bg-[#1B544B] text-white shadow-2xl border border-white/15 transition-all"
        aria-label="Open Selected Colleges Cart"
      >
        <ShoppingBag className="w-4 h-4 text-[#D9F36D]" />
        <span className="text-xs font-extrabold">College Cart</span>
        <span className="w-5 h-5 rounded-full bg-[#D9F36D] text-[#123C35] text-[11px] font-black flex items-center justify-center">
          {items.length}
        </span>
      </button>

      {/* Slide-over Drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex justify-end">
          <div className="w-full max-w-md bg-[#F7F5EF] h-full flex flex-col shadow-2xl border-l border-[#E2DDD2]">
            <div className="px-6 py-4 bg-[#123C35] text-white flex items-center justify-between">
              <div>
                <h2 className="font-extrabold text-sm">Brightwayz College Cart ({items.length})</h2>
                <p className="text-[11px] text-white/75">Free counseling &amp; application assistance — no payment required</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setSubmitted(false);
                }}
                className="p-1.5 rounded-lg hover:bg-white/10 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {submitted ? (
                <div className="bg-white rounded-2xl border border-[#E2DDD2] p-6 text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <h3 className="font-extrabold text-base text-[#172126]">Request Submitted!</h3>
                  <p className="text-xs text-[#556960]">
                    Our Brightwayz counselor will call you on <span className="font-bold">{phone}</span> with application guidance for your selected colleges.
                  </p>
                </div>
              ) : items.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#E2DDD2] p-8 text-center space-y-2">
                  <ShoppingBag className="w-8 h-8 text-[#6B7280] mx-auto" />
                  <p className="text-sm font-bold text-[#172126]">Your College Cart is empty</p>
                  <p className="text-xs text-[#6B7280]">
                    Click <strong>+ Add to Cart</strong> on any college in Explore Colleges to request free counseling.
                  </p>
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black uppercase tracking-wider text-[#556960]">
                        Selected Colleges ({items.length})
                      </span>
                      <button
                        type="button"
                        onClick={clearCart}
                        className="text-[11px] font-bold text-red-600 hover:underline"
                      >
                        Clear all
                      </button>
                    </div>
                    {items.map((item) => (
                      <div
                        key={item.collegeId}
                        className="bg-white rounded-xl border border-[#E2DDD2] px-3.5 py-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#172126] truncate">{item.collegeName}</p>
                          <p className="text-[10px] text-[#6B7280]">{item.city}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.collegeId)}
                          className="p-1.5 text-gray-400 hover:text-red-600 shrink-0"
                          title="Remove"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-[#E2DDD2] p-5 space-y-3 text-xs">
                    <h3 className="font-extrabold text-sm text-[#172126]">Get Free Counseling for These Colleges</h3>
                    {error && (
                      <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 font-medium">
                        {error}
                      </div>
                    )}
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Full Name *"
                      className="w-full px-3 py-2.5 rounded-xl border border-[#E2DDD2] outline-none focus:border-[#123C35]"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="Phone Number *"
                        className="w-full px-3 py-2.5 rounded-xl border border-[#E2DDD2] outline-none focus:border-[#123C35]"
                      />
                      <input
                        type="text"
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="City *"
                        className="w-full px-3 py-2.5 rounded-xl border border-[#E2DDD2] outline-none focus:border-[#123C35]"
                      />
                    </div>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Email Address (Optional)"
                      className="w-full px-3 py-2.5 rounded-xl border border-[#E2DDD2] outline-none focus:border-[#123C35]"
                    />
                    <input
                      type="text"
                      value={examScore}
                      onChange={(e) => setExamScore(e.target.value)}
                      placeholder="Exam & Score (e.g. CET 98.5%ile)"
                      className="w-full px-3 py-2.5 rounded-xl border border-[#E2DDD2] outline-none focus:border-[#123C35]"
                    />
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-3 rounded-xl bg-[#123C35] hover:bg-[#1B544B] text-white font-bold flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      <span>{submitting ? 'Submitting...' : 'Submit Free Counseling Request'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
