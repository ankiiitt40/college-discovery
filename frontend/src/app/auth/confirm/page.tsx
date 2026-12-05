'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { getBrowserSupabaseClient } from '@/lib/supabase/browserClient';
import { CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

function ConfirmEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [message, setMessage] = useState('Verifying your email address...');

  useEffect(() => {
    const verify = async () => {
      const code = searchParams.get('code');
      const tokenHash = searchParams.get('token_hash');
      const type = searchParams.get('type') as 'signup' | 'email' | 'recovery' | 'invite' | null;

      if (code) {
        window.location.href = `/api/auth/callback?${searchParams.toString()}`;
        return;
      }

      if (tokenHash && type) {
        try {
          const supabase = getBrowserSupabaseClient();
          const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
          if (error) {
            setStatus('error');
            setMessage(error.message || 'Verification link is invalid or has expired.');
            return;
          }
          setStatus('success');
          setMessage('Your email has been verified successfully!');
          setTimeout(() => router.push('/login?verified=true'), 1800);
          return;
        } catch {
          setStatus('error');
          setMessage('Something went wrong while verifying your email.');
          return;
        }
      }

      setStatus('success');
      setMessage('Email verification complete. You can now sign in to your account.');
    };

    verify();
  }, [router, searchParams]);

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-md bg-white rounded-3xl border border-gray-200 shadow-sm p-8 text-center space-y-5">
        <div className="mx-auto w-14 h-14 rounded-2xl flex items-center justify-center bg-[#F7F5EF]">
          {status === 'verifying' && <Loader2 className="w-7 h-7 text-[#123C35] animate-spin" />}
          {status === 'success' && <CheckCircle2 className="w-8 h-8 text-emerald-600" />}
          {status === 'error' && <AlertCircle className="w-8 h-8 text-[#E32636]" />}
        </div>

        <div className="space-y-2">
          <h1 className="text-xl font-extrabold text-[#172126]">
            {status === 'verifying' && 'Verifying Your Email'}
            {status === 'success' && 'Email Verified!'}
            {status === 'error' && 'Verification Failed'}
          </h1>
          <p className="text-sm text-gray-600">{message}</p>
        </div>

        <div className="pt-2 flex flex-col gap-2">
          <Link
            href="/login"
            className="w-full py-2.5 px-4 rounded-xl bg-[#123C35] text-white text-sm font-bold hover:opacity-95 transition"
          >
            Continue to Sign In
          </Link>
          <Link
            href="/"
            className="w-full py-2 px-4 rounded-xl text-xs font-semibold text-gray-500 hover:text-gray-800"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function ConfirmEmailPage() {
  return (
    <Suspense fallback={<div className="min-h-[70vh] flex items-center justify-center text-sm text-gray-500">Loading...</div>}>
      <ConfirmEmailContent />
    </Suspense>
  );
}
