'use client';

import { CURRENT_ADMISSION_CYCLE } from '@/lib/formatters';
import { authFetch } from '@/lib/authFetch';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { purgePrivateQueryCache } from '@/components/QueryProvider';
import { 
  Bookmark, 
  ArrowLeft, 
  Share2, 
  Download, 
  Trash2, 
  ExternalLink, 
  Plus, 
  Building2,
  CheckCircle2,
  Copy,
  Sparkles
} from 'lucide-react';

interface SavedItem {
  id: string;
  college_id: string;
  programme_id?: string;
  notes?: string;
  created_at: string;
}

export default function StudentShortlistPage() {
  const queryClient = useQueryClient();
  const [shareLink, setShareLink] = useState<string | null>(null);
  const [shareId, setShareId] = useState<string | null>(null);
  const [shareError, setShareError] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [notes, setNotes] = useState<Record<string, string>>({});

  // Query: Student session to scope shortlist queries
  const { data: userSession } = useQuery({
    queryKey: ['student-auth-me'],
    queryFn: async () => {
      const res = await authFetch('/api/auth/me');
      return res.json();
    },
    staleTime: 3 * 60 * 1000,
  });

  const userId = userSession?.user?.id || 'anonymous';

  // TanStack Query: User-scoped cached & deduplicated shortlist
  const { data: shortlist = [], isLoading: loading, refetch: fetchSavedColleges } = useQuery({
    queryKey: ['student-saved-colleges', userId],
    queryFn: async () => {
      const res = await authFetch('/api/student/saved-colleges');
      const data = await res.json();
      return (data.savedColleges || data.saved || []) as any[];
    },
    enabled: !!userSession?.authenticated,
    staleTime: 2 * 60 * 1000,
  });

  // TanStack Mutation: Remove college from shortlist with user-scoped cache invalidation
  const removeMutation = useMutation({
    mutationFn: async (collegeId: string) => {
      const res = await authFetch(`/api/student/saved-colleges?id=${encodeURIComponent(collegeId)}`, {
        method: 'DELETE',
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['student-saved-colleges', userId] });
    },
  });

  const handleGenerateShareLink = async () => {
    setSharing(true);
    setShareError(null);
    try {
      const res = await authFetch('/api/student/shortlist/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Target Maharashtra MBA Shortlist',
          expiresInDays: 30,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.shareToken) {
        setShareError(data.error || 'Failed to generate share link.');
        return;
      }
      const url = `${window.location.origin}/shortlist/shared?token=${data.shareToken}`;
      setShareLink(url);
      setShareId(data.shareId || null);
    } catch (err: any) {
      setShareError(err.message || 'Network error generating share link.');
    } finally {
      setSharing(false);
    }
  };

  const handleRevokeShareLink = async () => {
    if (!shareId) return;
    try {
      const res = await authFetch(`/api/student/shortlist/share?id=${encodeURIComponent(shareId)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setShareLink(null);
        setShareId(null);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCopyLink = () => {
    if (!shareLink) return;
    navigator.clipboard.writeText(shareLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadPDF = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-[#F7F5EF] pt-28 pb-20 text-[#172126]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">

        {/* Back navigation */}
        <div className="flex items-center gap-2 text-xs font-semibold text-[#556960] mb-4">
          <Link href="/dashboard" className="hover:text-[#123C35] flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>My MBA Journey</span>
          </Link>
          <span>/</span>
          <span className="text-[#123C35] font-bold">My MBA Shortlist</span>
        </div>

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E4EDE6] text-[#123C35] text-xs font-bold uppercase tracking-wider mb-2">
              <Bookmark className="w-3.5 h-3.5" />
              <span>Target Admission {CURRENT_ADMISSION_CYCLE}</span>
            </div>
            <h1 className="text-3xl font-extrabold text-[#123C35] tracking-tight">
              My Personalised MBA Shortlist
            </h1>
            <p className="text-sm text-[#556960] mt-1">
              Organise target programmes, add personal admission notes, share with mentors, and export clean Decision Reports.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              onClick={handleGenerateShareLink}
              disabled={sharing}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white border border-[#E2DDD2] hover:bg-[#FAF8F5] text-xs font-bold text-[#123C35] shadow-xs transition-colors disabled:opacity-50"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{sharing ? 'Generating...' : 'Share Shortlist'}</span>
            </button>
            <button
              onClick={handleDownloadPDF}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#123C35] text-[#D9F36D] text-xs font-bold hover:bg-[#0c2924] shadow-md transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export PDF Report</span>
            </button>
          </div>
        </div>

        {shareError && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-2xl mb-6 text-xs font-semibold">
            {shareError}
          </div>
        )}

        {/* Share Link Modal Banner if active */}
        {shareLink && (
          <div className="bg-[#123C35] text-white p-5 rounded-2xl mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#D9F36D]">Public Shareable Shortlist Link (Expires in 30 days)</p>
              <p className="text-xs text-white/80 mt-0.5 break-all">{shareLink}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-[#123C35] text-xs font-bold hover:bg-[#FAF8F5]"
              >
                {copied ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy Link'}</span>
              </button>
              {shareId && (
                <button
                  onClick={handleRevokeShareLink}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-red-600 text-white text-xs font-bold hover:bg-red-700"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Revoke</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Shortlist Table / Cards */}
        {loading ? (
          <div className="bg-white border border-[#E2DDD2] rounded-3xl p-12 text-center text-xs text-[#556960]">
            Loading your saved programmes from database...
          </div>
        ) : shortlist.length === 0 ? (
          <div className="bg-white border border-[#E2DDD2] rounded-3xl p-12 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#E4EDE6] text-[#123C35] flex items-center justify-center mx-auto">
              <Bookmark className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#123C35]">Your Shortlist is currently empty</h3>
              <p className="text-xs text-[#556960] mt-1 max-w-sm mx-auto">
                Explore Maharashtra's top 25+ business schools and bookmark programmes directly from college profile cards.
              </p>
            </div>
            <Link
              href="/colleges"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#123C35] text-white text-xs font-bold hover:bg-[#0c2924]"
            >
              <Plus className="w-4 h-4" />
              <span>Explore Colleges Directory</span>
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {shortlist.map((item, idx) => (
              <div key={item.id} className="bg-white border border-[#E2DDD2] rounded-2xl p-5 shadow-xs flex items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="w-9 h-9 rounded-xl bg-[#123C35] text-[#D9F36D] font-black text-xs flex items-center justify-center shrink-0">
                    #{idx + 1}
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-[#123C35]">{item.college_id}</h3>
                    <p className="text-xs text-[#556960] mt-0.5">DTE CAP MMS / PGDM Programme</p>
                    <textarea
                      placeholder="Add personal notes, e.g. 'Target Round 1 if CET score > 99.2, discuss with mentor...'"
                      value={notes[item.id] || item.notes || ''}
                      onChange={(e) => setNotes({ ...notes, [item.id]: e.target.value })}
                      className="mt-3 w-full p-2.5 text-xs rounded-xl border border-[#E2DDD2] bg-[#FAF8F5] focus:outline-none focus:ring-1 focus:ring-[#123C35]"
                      rows={2}
                    />
                  </div>
                </div>

                <Link
                  href={`/colleges/${item.college_id}`}
                  className="p-2 rounded-lg text-[#556960] hover:text-[#123C35] hover:bg-[#FAF8F5] transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                </Link>
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  );
}
