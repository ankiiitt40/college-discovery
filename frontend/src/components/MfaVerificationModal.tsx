'use client';

import React, { useState, useEffect } from 'react';
import { ShieldCheck, QrCode, Key, CheckCircle2, AlertTriangle, Lock } from 'lucide-react';

interface MfaVerificationModalProps {
  isOpen: boolean;
  onSuccess: () => void;
  onCancel?: () => void;
}

export function MfaVerificationModal({ isOpen, onSuccess, onCancel }: MfaVerificationModalProps) {
  const [step, setStep] = useState<'loading' | 'enroll' | 'verify'>('loading');
  const [factorId, setFactorId] = useState<string>('');
  const [qrCode, setQrCode] = useState<string>('');
  const [secret, setSecret] = useState<string>('');
  const [code, setCode] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      checkMfaStatus();
    }
  }, [isOpen]);

  const checkMfaStatus = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/auth/mfa');
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Failed to check MFA status');
        setStep('enroll');
        return;
      }

      if (data.mfaVerified) {
        onSuccess();
        return;
      }

      if (Array.isArray(data.totpFactors) && data.totpFactors.length > 0) {
        // Factor already enrolled, prompt challenge verification
        setFactorId(data.totpFactors[0].id);
        setStep('verify');
      } else {
        // Needs enrollment
        await startEnrollment();
      }
    } catch {
      setErrorMsg('Network error connecting to MFA service');
      setStep('enroll');
    } finally {
      setLoading(false);
    }
  };

  const startEnrollment = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/auth/mfa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'enroll' }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.error || 'Failed to initiate MFA enrollment.');
        return;
      }
      setFactorId(data.factorId);
      setQrCode(data.qrCode);
      setSecret(data.secret);
      setStep('enroll');
    } catch {
      setErrorMsg('Network error initiating enrollment.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code || code.length < 6) {
      setErrorMsg('Enter a valid 6-digit verification code.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/auth/mfa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'challenge_and_verify',
          factorId,
          code: code.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.error || 'Invalid authentication code. Please try again.');
        return;
      }

      onSuccess();
    } catch {
      setErrorMsg('Failed to verify OTP code.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 border border-[#E2DDD2] shadow-2xl space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#E4EDE6] text-[#123C35] flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5 text-[#123C35]" />
          </div>
          <div>
            <h2 className="text-lg font-black text-[#123C35]">Administrator MFA Protection</h2>
            <p className="text-xs text-[#556960]">Multi-Factor Authentication (AAL2) Required</p>
          </div>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {step === 'loading' ? (
          <div className="py-8 text-center text-xs text-[#556960]">Validating assurance level...</div>
        ) : step === 'enroll' ? (
          <div className="space-y-4">
            <p className="text-xs text-[#556960] leading-relaxed">
              Scan this QR code with your authenticator app (Google Authenticator, 1Password, Authy), then enter the 6-digit code below:
            </p>
            {qrCode && (
              <div className="flex justify-center p-3 bg-white border border-[#E2DDD2] rounded-2xl">
                <img src={qrCode} alt="TOTP QR Code" className="w-44 h-44 object-contain" />
              </div>
            )}
            {secret && (
              <div className="p-2.5 rounded-xl bg-[#FAF8F5] border border-[#E2DDD2] text-[11px] font-mono text-center select-all">
                Manual Key: <span className="font-bold text-[#123C35]">{secret}</span>
              </div>
            )}
            <form onSubmit={handleVerify} className="space-y-4">
              <input
                type="text"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                placeholder="000000"
                className="w-full text-center tracking-[0.5em] font-mono font-bold text-xl py-3 rounded-2xl border border-[#D5CEBF] focus:outline-none focus:border-[#123C35]"
              />
              <button
                type="submit"
                disabled={loading || code.length !== 6}
                className="w-full py-3 rounded-full bg-[#123C35] text-[#D9F36D] font-bold text-xs hover:bg-[#0c2924] disabled:opacity-40 transition-colors"
              >
                {loading ? 'Verifying...' : 'Complete Enrollment & Verify'}
              </button>
            </form>
          </div>
        ) : (
          <form onSubmit={handleVerify} className="space-y-4">
            <p className="text-xs text-[#556960] leading-relaxed">
              Open your authenticator app and enter the active 6-digit security code for your account:
            </p>
            <input
              type="text"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              placeholder="000000"
              autoFocus
              className="w-full text-center tracking-[0.5em] font-mono font-bold text-xl py-3 rounded-2xl border border-[#D5CEBF] focus:outline-none focus:border-[#123C35]"
            />
            <button
              type="submit"
              disabled={loading || code.length !== 6}
              className="w-full py-3 rounded-full bg-[#123C35] text-[#D9F36D] font-bold text-xs hover:bg-[#0c2924] disabled:opacity-40 transition-colors"
            >
              {loading ? 'Authenticating...' : 'Verify MFA Code'}
            </button>
          </form>
        )}

        {onCancel && (
          <button
            onClick={onCancel}
            type="button"
            className="w-full py-2 text-xs text-[#556960] hover:text-[#123C35] font-semibold"
          >
            Cancel and Return
          </button>
        )}
      </div>
    </div>
  );
}
