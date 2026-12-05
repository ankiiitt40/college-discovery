'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Mail, CheckCircle2, AlertCircle } from 'lucide-react';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/auth/unified', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'forgot_password', email }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send reset link');

      setSent(true);
    } catch (err: any) {
      setErrorMsg(err.message || 'Error sending password reset email');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F5EF] flex flex-col justify-center py-16 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background Dot Matrix */}
      <div 
        className="absolute inset-0 pointer-events-none opacity-40" 
        style={{ 
          backgroundImage: 'radial-gradient(#123C35 0.75px, transparent 0.75px)', 
          backgroundSize: '24px 24px' 
        }} 
      />

      <div className="relative sm:mx-auto sm:w-full sm:max-w-md">
        <div className="mb-6">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#123C35] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Log In</span>
          </Link>
        </div>

        <div className="bg-white rounded-3xl p-7 sm:p-8 border border-[#E2DDD2] shadow-xl space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#172126] tracking-tight">
              Reset password
            </h1>
            <p className="text-xs text-[#6B7280]">
              Enter your registered email address to receive secure recovery instructions.
            </p>
          </div>

          {sent ? (
            <div className="p-5 rounded-2xl bg-[#E4EDE6] border border-[#C9D9CD] text-center space-y-3">
              <CheckCircle2 className="w-8 h-8 text-[#123C35] mx-auto" />
              <h3 className="text-sm font-bold text-[#123C35]">Password Reset Link Sent</h3>
              <p className="text-xs text-[#4B5563] leading-relaxed">
                If an account exists for <span className="font-bold text-[#172126]">{email}</span>, you will receive an email with reset instructions shortly.
              </p>
              <Link
                href="/login"
                className="inline-block px-4 py-2 rounded-xl bg-[#123C35] text-white text-xs font-bold mt-2"
              >
                Return to Login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMsg && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-600 font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-[#172126] mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5CEBF] bg-[#FAF8F5] focus:bg-white text-xs text-[#172126] focus:outline-none focus:border-[#123C35]"
                  />
                  <Mail className="w-4 h-4 text-[#9CA3AF] absolute right-3 top-3" />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 rounded-xl bg-[#123C35] hover:bg-[#1B544B] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-all"
              >
                <span>{loading ? 'Sending Link...' : 'Send Recovery Link'}</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#D9F36D]" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
