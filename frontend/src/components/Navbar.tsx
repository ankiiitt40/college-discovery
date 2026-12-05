'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { usePathname, useRouter } from 'next/navigation';
import { Menu, X, ArrowUpRight, User, LogOut, LayoutDashboard, Bookmark, Layers, Settings, Shield, ChevronDown, Calculator, Compass, Sparkles } from 'lucide-react';
import { authFetch } from '@/lib/authFetch';
import { useToast } from '@/components/Toast';
import { purgePrivateQueryCache } from '@/components/QueryProvider';

interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: 'student' | 'admin' | 'super_admin';
  avatarUrl?: string;
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [toolsDropdownOpen, setToolsDropdownOpen] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);

  const { success } = useToast();

  useEffect(() => {
    authFetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (data.authenticated && data.user) {
          setUser(data.user);
        } else {
          setUser(null);
        }
      })
      .catch(() => setUser(null));
  }, [pathname]);

  const handleLogout = async () => {
    await purgePrivateQueryCache();
    await authFetch('/api/auth/unified', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' }),
    });
    setUser(null);
    setUserDropdownOpen(false);
    success('Logged out successfully');
    router.push('/');
    router.refresh();
  };

  const navLinks = [
    { href: '/colleges', label: 'Explore Colleges' },
    { href: '/open-applications', label: 'Applications' },
    { href: '/cap-admissions', label: 'CAP Hub' },
    { href: '/#compare', label: 'Compare' },
  ];

  const getInitials = (name: string) => {
    return name
      ? name
          .split(' ')
          .map((n) => n[0])
          .slice(0, 2)
          .join('')
          .toUpperCase()
      : 'U';
  };

  return (
    <div className="fixed top-5 inset-x-0 z-50 flex justify-center px-4 sm:px-6 pointer-events-none">
      <header className="pointer-events-auto w-full max-w-6xl rounded-[28px] bg-[#123C35]/95 backdrop-blur-xl border border-white/10 shadow-[0_16px_36px_-4px_rgba(18,60,53,0.4)] px-5 sm:px-8 py-3.5 transition-shadow duration-300">
        <div className="flex items-center justify-between">
          
          {/* Left: TTP Logo Pill + College Finder */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-full bg-[#E32636] text-white font-black text-xs flex items-center justify-center shadow-xs transition-transform group-hover:scale-105">
              TTP
            </div>
            <div className="flex items-center gap-1.5 text-white">
              <span className="text-base font-bold tracking-tight">College Finder</span>
            </div>
          </Link>

          {/* Centre Navigation */}
          <nav className="hidden md:flex items-center gap-7">
            <Link
              href="/colleges"
              className={`text-sm font-semibold tracking-wide transition-colors ${
                pathname === '/colleges' || pathname.startsWith('/colleges/')
                  ? 'text-[#D9F36D]'
                  : 'text-white/80 hover:text-white'
              }`}
            >
              Explore Colleges
            </Link>

            {/* Tools Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setToolsDropdownOpen(!toolsDropdownOpen)}
                onMouseEnter={() => setToolsDropdownOpen(true)}
                className={`flex items-center gap-1.5 text-sm font-semibold tracking-wide transition-colors ${
                  pathname.startsWith('/tools')
                    ? 'text-[#D9F36D]'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                <span>Tools</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${toolsDropdownOpen ? 'rotate-180 text-[#D9F36D]' : ''}`} />
              </button>

              {toolsDropdownOpen && (
                <div
                  onMouseLeave={() => setToolsDropdownOpen(false)}
                  className="absolute top-full left-1/2 -translate-x-1/2 mt-3 w-72 rounded-2xl bg-white border border-[#E2DDD2] shadow-2xl p-2 z-50 text-[#172126]"
                >
                  <Link
                    href="/tools/cap-option-form"
                    onClick={() => setToolsDropdownOpen(false)}
                    className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-[#F7F5EF] transition-colors group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-[#E4EDE6] text-[#123C35] flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-[#123C35] group-hover:text-[#D9F36D] transition-colors">
                      <Compass className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-[#172126]">CAP Option Form</span>
                        <span className="px-1.5 py-0.5 text-[9px] font-black uppercase rounded bg-[#D9F36D] text-[#123C35]">Flagship</span>
                      </div>
                      <p className="text-[11px] text-[#556960] mt-0.5">DTE simulator, choice codes & preference builder</p>
                    </div>
                  </Link>

                  <Link
                    href="/tools/roi-calculator"
                    onClick={() => setToolsDropdownOpen(false)}
                    className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-[#F7F5EF] transition-colors group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-[#E4EDE6] text-[#123C35] flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-[#123C35] group-hover:text-[#D9F36D] transition-colors">
                      <Calculator className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-[#172126]">Fees & ROI Calculator</span>
                      <p className="text-[11px] text-[#556960] mt-0.5">Calculate total investment, loan EMI & payback time</p>
                    </div>
                  </Link>

                  <Link
                    href="/#compare"
                    onClick={() => setToolsDropdownOpen(false)}
                    className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-[#F7F5EF] transition-colors group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-[#E4EDE6] text-[#123C35] flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-[#123C35] group-hover:text-[#D9F36D] transition-colors">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-[#172126]">College Comparison</span>
                      <p className="text-[11px] text-[#556960] mt-0.5">Side-by-side cutoffs, fees, placements & ROI</p>
                    </div>
                  </Link>
                </div>
              )}
            </div>

            <Link
              href="/cap-admissions"
              className={`text-sm font-semibold tracking-wide transition-colors ${
                pathname === '/cap-admissions' ? 'text-[#D9F36D]' : 'text-white/80 hover:text-white'
              }`}
            >
              CAP Hub
            </Link>

            <Link
              href="/open-applications"
              className={`text-sm font-semibold tracking-wide transition-colors ${
                pathname === '/open-applications' ? 'text-[#D9F36D]' : 'text-white/80 hover:text-white'
              }`}
            >
              Applications
            </Link>

            <Link
              href="/mentorship"
              className={`text-sm font-semibold tracking-wide transition-colors ${
                pathname === '/mentorship' ? 'text-[#D9F36D]' : 'text-white/80 hover:text-white'
              }`}
            >
              Mentorship
            </Link>
          </nav>

          {/* Right Action: Logged In User Dropdown or Log In / Create Account */}
          <div className="hidden sm:flex items-center gap-4">
            {user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center gap-3 py-1.5 pl-1.5 pr-4 rounded-full bg-white/10 hover:bg-white/15 border border-white/10 transition-colors text-white"
                >
                  <div className="w-8 h-8 rounded-full bg-[#D9F36D] text-[#123C35] font-extrabold text-xs flex items-center justify-center">
                    {getInitials(user.fullName)}
                  </div>
                  <span className="text-xs font-bold max-w-[140px] truncate">{user.fullName}</span>
                </button>

                {/* Profile Dropdown Menu */}
                {userDropdownOpen && (
                  <div className="absolute right-0 mt-3 w-56 rounded-2xl bg-white border border-[#E2DDD2] shadow-2xl py-2 z-50 text-[#172126]">
                    <div className="px-4 py-2 border-b border-[#EFECE4]">
                      <p className="text-xs font-bold text-[#172126] truncate">{user.fullName}</p>
                      <p className="text-[10px] text-[#6B7280] truncate">{user.email}</p>
                      <span className="inline-block mt-1 px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-[#E4EDE6] text-[#123C35]">
                        {user.role}
                      </span>
                    </div>

                    <div className="py-1">
                      {user.role === 'admin' || user.role === 'super_admin' ? (
                        <>
                          <Link
                            href="/admin"
                            onClick={() => setUserDropdownOpen(false)}
                            className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-[#123C35] hover:bg-[#FAF8F5]"
                          >
                            <Shield className="w-4 h-4 text-[#123C35]" />
                            <span>Admin Control Centre</span>
                          </Link>
                          <Link
                            href="/"
                            onClick={() => setUserDropdownOpen(false)}
                            className="flex items-center gap-2 px-4 py-2 text-xs text-[#4B5563] hover:bg-[#FAF8F5]"
                          >
                            <LayoutDashboard className="w-4 h-4" />
                            <span>Explore Website</span>
                          </Link>
                        </>
                      ) : (
                        <>
                          <Link
                            href="/dashboard"
                            onClick={() => setUserDropdownOpen(false)}
                            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#172126] hover:bg-[#FAF8F5]"
                          >
                            <LayoutDashboard className="w-4 h-4 text-[#123C35]" />
                            <span>My Dashboard</span>
                          </Link>
                          <Link
                            href="/dashboard/saved-colleges"
                            onClick={() => setUserDropdownOpen(false)}
                            className="flex items-center gap-2 px-4 py-2 text-xs text-[#4B5563] hover:bg-[#FAF8F5]"
                          >
                            <Bookmark className="w-4 h-4 text-[#123C35]" />
                            <span>Saved Colleges</span>
                          </Link>
                          <Link
                            href="/dashboard/applications"
                            onClick={() => setUserDropdownOpen(false)}
                            className="flex items-center gap-2 px-4 py-2 text-xs text-[#4B5563] hover:bg-[#FAF8F5]"
                          >
                            <Layers className="w-4 h-4 text-[#123C35]" />
                            <span>My Applications</span>
                          </Link>
                        </>
                      )}
                    </div>

                    <div className="border-t border-[#EFECE4] pt-1">
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2 px-4 py-2 text-xs text-red-600 hover:bg-red-50 text-left font-medium"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Log Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-xs font-semibold text-white/90 hover:text-white px-2 py-1 transition-colors"
                >
                  Log In
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#D9F36D] text-[#123C35] text-xs font-bold hover:bg-[#c8e358] transition-colors shadow-sm"
                >
                  <span>Create Account</span>
                  <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.5]" />
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-1.5 rounded-full text-white/90 hover:text-white hover:bg-white/10"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Dropdown Menu */}
        <AnimatePresence initial={false}>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
              className="md:hidden overflow-hidden"
            >
              <div className="mt-3 pt-3 border-t border-white/10 space-y-2 text-center pb-2">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-1.5 text-xs font-semibold text-white/90 hover:text-[#D9F36D]"
              >
                {link.label}
              </Link>
            ))}

            <div className="pt-2 border-t border-white/10 space-y-2">
              {user ? (
                <>
                  <Link
                    href={user.role === 'student' ? '/dashboard' : '/admin'}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block py-1.5 text-xs font-bold text-[#D9F36D]"
                  >
                    {user.role === 'student' ? 'My Dashboard' : 'Admin Control Centre'}
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="block w-full py-1 text-xs text-red-300 hover:text-red-100"
                  >
                    Log Out
                  </button>
                </>
              ) : (
                <div className="flex flex-col gap-2 pt-1">
                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-1.5 text-xs font-semibold text-white/90"
                  >
                    Log In
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex items-center justify-center gap-1.5 py-2 rounded-full bg-[#D9F36D] text-[#123C35] text-xs font-bold"
                  >
                    <span>Create Account</span>
                    <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.5]" />
                  </Link>
                </div>
              )}
            </div>
            </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </div>
  );
}
