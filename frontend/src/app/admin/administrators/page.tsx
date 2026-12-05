'use client';

import { authFetch } from '@/lib/authFetch';
import { useToast } from '@/components/Toast';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ShieldCheck,
  ShieldAlert,
  UserPlus,
  RefreshCw,
  Key,
  Lock,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

interface AdminUser {
  id: string;
  email: string;
  role: 'admin' | 'super_admin';
  assigned_by: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export default function AdministratorDirectoryPage() {
  const { toast, success, error: toastError } = useToast();
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [isError, setIsError] = useState(false);

  // Invite modal
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchAdmins = async () => {
    try {
      const [adminsRes, meRes] = await Promise.all([
        authFetch('/api/admin/users'),
        authFetch('/api/auth/me'),
      ]);
      const data = await adminsRes.json();
      const meData = await meRes.json();

      if (meData.authenticated) {
        setCurrentUser(meData.user);
      }

      if (data.users) {
        // Filter users with admin or super_admin role
        const staffList = data.users.filter(
          (u: any) => u.role === 'admin' || u.role === 'super_admin'
        );
        setAdmins(staffList);
      }
    } catch (err) {
      console.error('Failed to load admins:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdmins();
  }, []);

  const handleRevoke = async (targetUserId: string, targetEmail: string) => {
    if (currentUser?.role !== 'super_admin') {
      toastError('Forbidden: Only Super Admin can revoke administrative access.');
      return;
    }

    if (!confirm(`Are you sure you want to revoke admin privileges for ${targetEmail}?`)) {
      return;
    }

    try {
      const res = await authFetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'revoke_admin', targetUserId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to revoke privileges');

      setStatusMsg(`Admin privileges revoked for ${targetEmail}`);
      setIsError(false);
      fetchAdmins();
    } catch (err: any) {
      setStatusMsg(err.message || 'Error revoking access');
      setIsError(true);
    }
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setStatusMsg('');

    try {
      const res = await authFetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_user',
          email: inviteEmail,
          fullName: inviteName,
          initialRole: 'admin',
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create administrator account');

      setStatusMsg(`Administrator account created and assigned for ${inviteEmail}`);
      setIsError(false);
      setShowInviteModal(false);
      setInviteEmail('');
      setInviteName('');
      fetchAdmins();
    } catch (err: any) {
      setStatusMsg(err.message || 'Error creating administrator');
      setIsError(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#172126] p-6 sm:p-8 pt-28">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#E2DDD2]">
          <div className="flex items-center gap-3">
            <Link
              href="/admin"
              className="p-2 rounded-xl bg-white border border-[#E2DDD2] hover:bg-[#FAF8F5] text-[#6B7280]"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#E4EDE6] text-[#123C35] text-[10px] font-bold uppercase tracking-wider mb-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Authorised Platform Governance</span>
              </div>
              <h1 className="text-2xl font-extrabold text-[#172126]">Administrator Directory & Access Control</h1>
              <p className="text-xs text-[#6B7280]">
                All verified platform administrators, assignment dates, permissions, and revocation safeguards.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={fetchAdmins}
              className="p-2.5 rounded-xl bg-white border border-[#E2DDD2] hover:bg-[#FAF8F5] text-[#172126] text-xs font-semibold flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
            <button
              onClick={() => setShowInviteModal(true)}
              className="px-4 py-2.5 rounded-xl bg-[#123C35] hover:bg-[#1B544B] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
            >
              <UserPlus className="w-4 h-4 text-[#D9F36D]" />
              <span>+ Add Administrator</span>
            </button>
          </div>
        </div>

        {statusMsg && (
          <div
            className={`p-4 rounded-2xl border text-xs font-bold flex items-center gap-2 ${
              isError
                ? 'bg-red-50 border-red-200 text-red-700'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            {isError ? <AlertTriangle className="w-4 h-4 flex-shrink-0" /> : <CheckCircle2 className="w-4 h-4 flex-shrink-0" />}
            <span>{statusMsg}</span>
          </div>
        )}

        {/* Security Rule Card */}
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-3">
          <Lock className="w-4 h-4 text-amber-700 mt-0.5 flex-shrink-0" />
          <div className="space-y-0.5">
            <span className="font-bold block">Privilege Escalation & Ownership Safeguard:</span>
            <p className="text-amber-800 text-[11px] leading-relaxed">
              Normal administrators have full operational access to the CMS and Lead CRM, but cannot promote themselves or other staff to Super Admin. Only verified Super Admin can revoke administrative privileges or modify ownership settings.
            </p>
          </div>
        </div>

        {/* Administrators Directory Table */}
        <div className="bg-white rounded-3xl border border-[#E2DDD2] shadow-sm overflow-hidden">
          <div className="p-4 border-b border-[#E2DDD2] flex items-center justify-between">
            <h3 className="font-bold text-sm text-[#172126]">
              Active Staff & Administrators ({admins.length})
            </h3>
            <span className="text-[10px] text-[#6B7280]">
              Authoritative Store: <code className="font-bold text-[#123C35]">admin_user_roles</code>
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#EFECE4] text-[#6B7280] font-bold uppercase text-[10px] bg-[#FAF8F5]">
                  <th className="py-3 px-4">Administrator</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Role Tier</th>
                  <th className="py-3 px-4">Assigned On</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Access Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE4]">
                {admins.map((adm) => {
                  const isSuperAdmin = adm.role === 'super_admin';
                  return (
                    <tr key={adm.id} className="hover:bg-[#FAF8F5]">
                      <td className="py-3.5 px-4 font-bold text-[#172126] flex items-center gap-2.5">
                        <div
                          className={`w-7 h-7 rounded-full flex items-center justify-center font-black text-xs ${
                            isSuperAdmin
                              ? 'bg-purple-100 text-purple-800 border border-purple-200'
                              : 'bg-[#E4EDE6] text-[#123C35]'
                          }`}
                        >
                          {adm.email[0].toUpperCase()}
                        </div>
                        <span>{(adm as any).full_name || adm.email.split('@')[0]}</span>
                      </td>
                      <td className="py-3.5 px-4 text-[#4B5563] font-mono text-[11px]">{adm.email}</td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                            isSuperAdmin
                              ? 'bg-purple-700 text-white shadow-xs'
                              : 'bg-[#123C35] text-[#D9F36D]'
                          }`}
                        >
                          {adm.role}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-[#6B7280] text-[11px]">
                        {adm.created_at ? new Date(adm.created_at).toLocaleDateString() : 'Initial Setup'}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>Active</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {isSuperAdmin ? (
                          <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-2 py-1 rounded-lg">
                            Protected Owner
                          </span>
                        ) : currentUser?.role === 'super_admin' ? (
                          <button
                            onClick={() => handleRevoke(adm.id, adm.email)}
                            className="px-3 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold border border-red-200"
                          >
                            Revoke Access
                          </button>
                        ) : (
                          <span className="text-[10px] text-[#9CA3AF]">Managed by Super Admin</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal: Add Administrator */}
        {showInviteModal && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-5 border border-[#E2DDD2] shadow-2xl">
              <div>
                <h3 className="font-extrabold text-lg text-[#172126]">Add Administrator</h3>
                <p className="text-xs text-[#6B7280]">
                  Creates a verified staff account with full operational access to the CMS and Lead Management.
                </p>
              </div>

              <form onSubmit={handleCreateAdmin} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#172126] mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={inviteName}
                    onChange={(e) => setInviteName(e.target.value)}
                    placeholder="e.g. Priya Sharma"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#D5CEBF] bg-[#FAF8F5] text-xs font-medium text-[#172126]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#172126] mb-1">Work Email</label>
                  <input
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="priya@thetoppercentile.com"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#D5CEBF] bg-[#FAF8F5] text-xs font-medium text-[#172126]"
                  />
                </div>

                <div className="pt-3 border-t border-[#EFECE4] flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowInviteModal(false)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-[#6B7280] hover:bg-[#FAF8F5]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 rounded-xl bg-[#123C35] hover:bg-[#1B544B] text-white text-xs font-bold"
                  >
                    {submitting ? 'Creating...' : 'Assign Admin Role'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
