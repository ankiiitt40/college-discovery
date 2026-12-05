'use client';

import React, { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Lock, Mail, ArrowRight, AlertCircle, ShieldCheck } from 'lucide-react';
import { MfaVerificationModal } from '@/components/MfaVerificationModal';

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectPath = searchParams.get('redirect') || '/admin';

  const [email, setEmail] = useState('thetoppercentileofficial@gmail.com');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showMfaModal, setShowMfaModal] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Authentication failed. Please verify credentials.');
      }

      // Check if MFA is required or already verified
      const mfaCheck = await fetch('/api/auth/mfa');
      const mfaData = await mfaCheck.json();
      if (mfaCheck.ok && !mfaData.mfaVerified) {
        // Intercept and display MFA enrollment/challenge modal
        setShowMfaModal(true);
        return;
      }

      router.push(redirectPath);
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleMfaSuccess = () => {
    setShowMfaModal(false);
    router.push(redirectPath);
    router.refresh();
  };

  return (
    <div className="w-full max-w-md bg-white rounded-3xl border border-[#E2DDD2] shadow-card p-8 space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="w-12 h-12 bg-[#E4EDE6] text-[#123C35] rounded-2xl flex items-center justify-center mx-auto mb-2 border border-[#C9D9CD]">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-extrabold text-[#172126] tracking-tight">
          TTP Staff & Admin Login
        </h1>
        <p className="text-xs text-[#6B7280]">
          Role-Based Access for Super Admin, Admin & Counselors
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-semibold">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleLogin} className="space-y-4 text-xs">
        <div>
          <label className="block font-bold text-[#172126] mb-1">
            Work Email Address
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-3.5" />
            <input
              type="email"
              required
              placeholder="admin@thetoppercentile.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-[#FAF8F5] border border-[#E2DDD2] rounded-xl text-[#172126] text-sm focus:outline-none focus:border-[#123C35]"
            />
          </div>
        </div>

        <div>
          <label className="block font-bold text-[#172126] mb-1">
            Password or Master Dev Secret
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-3.5" />
            <input
              type="password"
              required
              placeholder="Enter password..."
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-[#FAF8F5] border border-[#E2DDD2] rounded-xl text-[#172126] text-sm focus:outline-none focus:border-[#123C35]"
            />
          </div>
          <p className="text-[10px] text-[#6B7280] mt-1">
            Sign in with your verified administrator email and password.
          </p>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3.5 bg-[#123C35] hover:bg-[#1B544B] text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-colors disabled:opacity-50 shadow-sm"
        >
          {loading ? (
            <span>Verifying Credentials...</span>
          ) : (
            <>
              <span>Sign In to Admin Portal</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      <div className="text-center pt-2 text-[11px] text-[#6B7280] border-t border-[#EFECE4]">
        <span>Protected by Supabase Auth & Role-Based Access Control (RBAC)</span>
      </div>

      <MfaVerificationModal
        isOpen={showMfaModal}
        onSuccess={handleMfaSuccess}
        onCancel={() => setShowMfaModal(false)}
      />
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <div className="min-h-screen bg-[#F7F5EF] flex items-center justify-center p-4">
      <Suspense fallback={<div className="text-sm font-semibold text-[#6B7280]">Loading portal...</div>}>
        <LoginFormContent />
      </Suspense>
    </div>
  );
}
