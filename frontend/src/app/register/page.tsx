'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, ArrowRight, ShieldCheck, CheckCircle2, AlertCircle } from 'lucide-react';
import { getBrowserSupabase } from '@/lib/supabase/browserClient';

export default function RegisterPage() {
  const router = useRouter();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const isMatching = confirmPassword.length > 0 && password === confirmPassword;
  const isMismatch = confirmPassword.length > 0 && password !== confirmPassword;

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match');
      return;
    }
    if (!agreeTerms) {
      setErrorMsg('Please accept Terms of Service and Privacy Policy');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/auth/unified', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'signup',
          fullName,
          email,
          password,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to create account');
      }

      router.push('/onboarding');
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      const supabase = getBrowserSupabase();
      const redirectUri = `${window.location.origin}/api/auth/callback`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUri,
        },
      });
      if (error) {
        setErrorMsg(error.message);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Google sign in failed');
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F5EF] flex flex-col justify-center py-16 sm:px-6 lg:px-8 relative overflow-hidden">
      
      {/* Background Dot Matrix */}
      <div 
        className="absolute inset-0 pointer-events-none opacity-40" 
        style={{ 
          backgroundImage: 'radial-gradient(#123C35 0.75px, transparent 0.75px)', 
          backgroundSize: '24px 24px' 
        }} 
      />

      <div className="relative sm:mx-auto sm:w-full sm:max-w-md px-4">
        
        {/* Brand Pill */}
        <div className="flex justify-center mb-6">
          <Link href="/" className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#123C35] text-white text-xs font-bold shadow-sm">
            <span className="w-5 h-5 rounded-full bg-[#E32636] text-[10px] font-black flex items-center justify-center">TTP</span>
            <span>College Finder</span>
          </Link>
        </div>

        <div className="text-center space-y-2 mb-8">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#172126] tracking-tight">
            Your MBA journey starts here.
          </h1>
          <p className="text-sm font-serif italic text-[#123C35]">
            Create your account to unlock personalised discovery.
          </p>
        </div>

        <div className="bg-white rounded-3xl p-7 sm:p-8 border border-[#E2DDD2] shadow-xl space-y-6">
          
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-600 font-medium">
              {errorMsg}
            </div>
          )}

          {/* Continue with Google */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl border border-[#D5CEBF] bg-white hover:bg-[#FAF8F5] text-xs font-bold text-[#172126] transition-all shadow-xs"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>

          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-[#E2DDD2]" />
            <span className="text-[11px] font-semibold text-[#9CA3AF] uppercase">or with email</span>
            <div className="flex-1 h-px bg-[#E2DDD2]" />
          </div>

          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#172126] mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Rohit Sharma"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5CEBF] bg-[#FAF8F5] focus:bg-white focus:outline-none focus:border-[#123C35] text-xs text-[#172126] transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#172126] mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5CEBF] bg-[#FAF8F5] focus:bg-white focus:outline-none focus:border-[#123C35] text-xs text-[#172126] transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#172126] mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5CEBF] bg-[#FAF8F5] focus:bg-white focus:outline-none focus:border-[#123C35] text-xs text-[#172126] transition-all pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-[#9CA3AF] hover:text-[#172126]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-[#172126]">
                  Confirm Password
                </label>
                {isMatching && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 animate-fadeIn">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Passwords match!</span>
                  </span>
                )}
                {isMismatch && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                    <span>Passwords don't match</span>
                  </span>
                )}
              </div>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className={`w-full px-3.5 py-2.5 rounded-xl border bg-[#FAF8F5] focus:bg-white focus:outline-none text-xs text-[#172126] transition-all pr-10 ${
                    isMatching
                      ? 'border-emerald-500 focus:border-emerald-600 ring-1 ring-emerald-500/20'
                      : isMismatch
                      ? 'border-amber-400 focus:border-amber-500'
                      : 'border-[#D5CEBF] focus:border-[#123C35]'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-2.5 text-[#9CA3AF] hover:text-[#172126]"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-start gap-2.5 pt-1">
              <input
                type="checkbox"
                id="terms"
                checked={agreeTerms}
                onChange={(e) => setAgreeTerms(e.target.checked)}
                className="mt-0.5 rounded border-[#D5CEBF] text-[#123C35] focus:ring-[#123C35]"
              />
              <label htmlFor="terms" className="text-[11px] text-[#6B7280] leading-snug">
                I agree to TTP's{' '}
                <a href="#terms" className="text-[#123C35] underline font-semibold">Terms of Service</a>{' '}
                and{' '}
                <a href="#privacy" className="text-[#123C35] underline font-semibold">Privacy Policy</a>.
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl bg-[#123C35] hover:bg-[#1B544B] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-all"
            >
              <span>{loading ? 'Creating Account...' : 'Create Account'}</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#D9F36D]" />
            </button>
          </form>

          <div className="pt-2 text-center border-t border-[#EFECE4]">
            <p className="text-xs text-[#6B7280]">
              Already have an account?{' '}
              <Link href="/login" className="font-bold text-[#123C35] hover:underline">
                Log In ↗
              </Link>
            </p>
          </div>

        </div>

      </div>
    </div>
  );
}
