'use client';

import { authFetch } from '@/lib/authFetch';
import { useToast } from '@/components/Toast';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { UnifiedCollegeEditorModal } from '@/components/admin/UnifiedCollegeEditorModal';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { CollegeWithDetails, Programme, Cutoff, AdmissionCycle, LeadRecord } from '@shared/types/database.types';
import type { AppSubTab } from '@/components/admin/AdminApplicationsModule';

const DynamicAdminApplicationsModule = dynamic(
  () => import('@/components/admin/AdminApplicationsModule').then((m) => m.AdminApplicationsModule),
  {
    ssr: false,
    loading: () => (
      <div className="bg-white rounded-3xl border border-gray-200 p-10 text-center text-xs text-gray-500">
        Loading Application Management CRM...
      </div>
    ),
  }
);
import { TickerNotification, AuditLog } from '@backend/services/adminCmsService';
import {
  Users,
  Building,
  Calendar,
  CheckCircle,
  PhoneCall,
  Download,
  PlusCircle,
  ExternalLink,
  ShieldCheck,
  Edit2,
  Archive,
  Search,
  Filter,
  X,
  Save,
  MessageSquare,
  Clock,
  Layers,
  Award,
  Video,
  Flame,
  FileSpreadsheet,
  Settings,
  History,
  FileText,
  Sparkles,
} from 'lucide-react';

export default function AdminDashboardPage() {
  const { toast, success, error, warning } = useToast();
  const queryClient = useQueryClient();

  // Synchronous submission locks to prevent duplicate clicks & double submissions
  const [isSubmittingCollege, setIsSubmittingCollege] = useState(false);
  const [isSubmittingProg, setIsSubmittingProg] = useState(false);
  const [isSubmittingCycle, setIsSubmittingCycle] = useState(false);
  const [isSubmittingTicker, setIsSubmittingTicker] = useState(false);
  const collegeSubmitLockRef = useRef(false);
  const progSubmitLockRef = useRef(false);
  const cutoffSubmitLockRef = useRef(false);
  const cycleSubmitLockRef = useRef(false);
  const tickerSubmitLockRef = useRef(false);
  const archiveLockRef = useRef(false);
  const promoteLockRef = useRef(false);
  const cmsLockRef = useRef(false);
  const [pendingConfirm, setPendingConfirm] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    variant?: 'danger' | 'primary';
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  // Active Sidebar Navigation Module
  const [activeModule, setActiveModule] = useState<
    | 'overview'
    | 'users'
    | 'administrators'
    | 'cms'
    | 'colleges'
    | 'programmes'
    | 'cutoffs'
    | 'cycles'
    | 'ttp_take'
    | 'ticker'
    | 'leads'
    | 'audit_logs'
    | 'applications'
  >('overview');
  const [appSubTab, setAppSubTab] = useState<AppSubTab>('crm');

  // Users Filters
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('ALL');
  const collegeIdempKeyRef = useRef<string>('');

  // CMS State
  const [cmsPage, setCmsPage] = useState<any>(null);
  const [cmsHeroForm, setCmsHeroForm] = useState<any>({
    headline_primary: 'Find your college.',
    headline_italic: 'Shape your future.',
    supporting_text: "Explore Maharashtra's top MBA colleges, compare placements and fees, discover verified 7-decimal cutoffs, and never miss an application deadline.",
    search_placeholder: 'Search JBIMS, SIMSREE, Welingkar...',
    cta_button_text: 'Explore Colleges',
  });
  const [cmsSaveStatus, setCmsSaveStatus] = useState('');

  // Lead Filters
  const [leadSearch, setLeadSearch] = useState('');
  const [leadStatusFilter, setLeadStatusFilter] = useState('ALL');

  // College Modal State (Add/Edit)
  const [isCollegeModalOpen, setIsCollegeModalOpen] = useState(false);
  const [editingCollege, setEditingCollege] = useState<Partial<CollegeWithDetails> | null>(null);

  // Programme Modal State
  const [isProgModalOpen, setIsProgModalOpen] = useState(false);
  const [selectedCollegeForProg, setSelectedCollegeForProg] = useState<string>('');
  const [progForm, setProgForm] = useState<Partial<Programme>>({});

  // Cutoff Modal State
  const [isCutoffModalOpen, setIsCutoffModalOpen] = useState(false);
  const [selectedCollegeForCutoff, setSelectedCollegeForCutoff] = useState<string>('');
  const [cutoffForm, setCutoffForm] = useState<Partial<Cutoff>>({});

  // Cycle Modal State
  const [isCycleModalOpen, setIsCycleModalOpen] = useState(false);
  const [selectedCollegeForCycle, setSelectedCollegeForCycle] = useState<string>('');
  const [cycleForm, setCycleForm] = useState<Partial<AdmissionCycle>>({});

  // Ticker Modal State
  const [isTickerModalOpen, setIsTickerModalOpen] = useState(false);
  const [tickerForm, setTickerForm] = useState<Partial<TickerNotification>>({});

  // Counselor Notes Modal State
  const [selectedLeadForNote, setSelectedLeadForNote] = useState<LeadRecord | null>(null);
  const [noteInput, setNoteInput] = useState('');

  // 0. Authenticated Admin Identity Gate (prevents private queries firing before auth)
  const adminMeQuery = useQuery({
    queryKey: queryKeys.admin.me(),
    queryFn: async ({ signal }) => {
      const res = await authFetch('/api/auth/me', { signal });
      if (!res.ok) return null;
      const data = await res.json();
      return data.user || null;
    },
    staleTime: 60_000,
  });

  const adminActorId = adminMeQuery.data?.id || '';

  // 1. Lightweight Overview Stats Query (head-only counts, identity-scoped)
  const overviewQuery = useQuery({
    queryKey: queryKeys.admin.overview(adminActorId || 'anon'),
    queryFn: async ({ signal }) => {
      const res = await authFetch('/api/admin/overview', { signal });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Failed to load overview (HTTP ${res.status})`);
      return data.stats as {
        colleges: number | null;
        programmes: number | null;
        users: number | null;
        leads: number | null;
        newLeads: number | null;
        applications: number | null;
      };
    },
    enabled: Boolean(adminActorId),
    staleTime: 30_000,
    refetchOnWindowFocus: false,
    placeholderData: (prev) => prev,
  });

  // 2A. Lightweight Colleges Summary Query (for All Colleges listing — uses summary=true)
  const collegesSummaryQuery = useQuery({
    queryKey: queryKeys.admin.colleges(true, adminActorId || 'anon', true),
    queryFn: async ({ signal }) => {
      const res = await authFetch('/api/admin/colleges?summary=true&includeArchived=true', { signal });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Failed to load colleges summary (HTTP ${res.status})`);
      return (data.colleges || []) as CollegeWithDetails[];
    },
    enabled: Boolean(adminActorId) && activeModule === 'colleges',
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    placeholderData: (prev) => prev,
  });

  // 2B. Full Colleges Query (only when nested programmes/cutoffs/cycles/ttp_take or modals need it; NOT on 'applications' or 'colleges')
  const needsFullCollegesData =
    ['programmes', 'cutoffs', 'cycles', 'ttp_take'].includes(activeModule) ||
    isCollegeModalOpen ||
    isProgModalOpen ||
    isCutoffModalOpen ||
    isCycleModalOpen;

  const collegesFullQuery = useQuery({
    queryKey: queryKeys.admin.colleges(false, adminActorId || 'anon', true),
    queryFn: async ({ signal }) => {
      const res = await authFetch('/api/admin/colleges?includeArchived=true', { signal });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Failed to load colleges (HTTP ${res.status})`);
      return (data.colleges || []) as CollegeWithDetails[];
    },
    enabled: Boolean(adminActorId) && needsFullCollegesData,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    placeholderData: (prev) => prev,
  });

  // 3. Users Query (lazy-loaded on users/administrators module)
  const usersQuery = useQuery({
    queryKey: queryKeys.admin.users('', '', adminActorId || 'anon'),
    queryFn: async ({ signal }) => {
      const res = await authFetch('/api/admin/users', { signal });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Failed to load users (HTTP ${res.status})`);
      return (data.users || []) as any[];
    },
    enabled: Boolean(adminActorId) && (activeModule === 'users' || activeModule === 'administrators'),
    staleTime: 30_000,
    refetchOnWindowFocus: false,
    placeholderData: (prev) => prev,
  });

  // 4. Leads Query (lazy-loaded on leads module)
  const leadsQuery = useQuery({
    queryKey: queryKeys.admin.leads(adminActorId || 'anon'),
    queryFn: async ({ signal }) => {
      const res = await authFetch('/api/admin/leads', { signal });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Failed to load leads (HTTP ${res.status})`);
      return (data.leads || []) as LeadRecord[];
    },
    enabled: Boolean(adminActorId) && activeModule === 'leads',
    staleTime: 20_000,
    refetchOnWindowFocus: false,
    placeholderData: (prev) => prev,
  });

  // 5. Tickers Query (lazy-loaded on ticker module)
  const tickersQuery = useQuery({
    queryKey: queryKeys.admin.tickers(adminActorId || 'anon'),
    queryFn: async ({ signal }) => {
      const res = await authFetch('/api/admin/ticker', { signal });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Failed to load tickers (HTTP ${res.status})`);
      return (data.tickers || []) as TickerNotification[];
    },
    enabled: Boolean(adminActorId) && (activeModule === 'ticker' || isTickerModalOpen),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    placeholderData: (prev) => prev,
  });

  // 6. Audit Logs Query (lazy-loaded on audit_logs module)
  const auditLogsQuery = useQuery({
    queryKey: queryKeys.admin.auditLogs(adminActorId || 'anon'),
    queryFn: async ({ signal }) => {
      const res = await authFetch('/api/admin/overview?logsOnly=true', { signal });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Failed to load audit logs (HTTP ${res.status})`);
      return (data.auditLogs || []) as AuditLog[];
    },
    enabled: Boolean(adminActorId) && activeModule === 'audit_logs',
    staleTime: 20_000,
  });

  // 7. CMS Query (lazy-loaded on cms module)
  const cmsQuery = useQuery({
    queryKey: queryKeys.admin.cms('home', adminActorId || 'anon'),
    queryFn: async ({ signal }) => {
      const res = await authFetch('/api/admin/cms?slug=home', { signal });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Failed to load CMS (HTTP ${res.status})`);
      return data.page || null;
    },
    enabled: Boolean(adminActorId) && activeModule === 'cms',
    staleTime: 60_000,
  });

  useEffect(() => {
    if (cmsQuery.data) {
      setCmsPage(cmsQuery.data);
      const heroSection = cmsQuery.data.cms_sections?.find((s: any) => s.section_key === 'hero');
      if (heroSection && heroSection.content) {
        setCmsHeroForm(heroSection.content);
      }
    }
  }, [cmsQuery.data]);

  const colleges =
    activeModule === 'colleges'
      ? (collegesSummaryQuery.data ?? collegesFullQuery.data ?? [])
      : (collegesFullQuery.data ?? collegesSummaryQuery.data ?? []);
  const leads = leadsQuery.data ?? [];
  const tickers = tickersQuery.data ?? [];
  const auditLogs = auditLogsQuery.data ?? [];
  const usersList = usersQuery.data ?? [];
  const usersLoading = usersQuery.isLoading || usersQuery.isFetching;
  const usersError = usersQuery.error ? (usersQuery.error as Error).message : null;
  const overviewStats = overviewQuery.data;

  const fetchUsers = () => {
    void usersQuery.refetch();
  };

  const fetchCms = () => {
    void cmsQuery.refetch();
  };

  // Save CMS Hero
  const handleSaveCmsHero = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cmsLockRef.current) return;
    cmsLockRef.current = true;
    setCmsSaveStatus('Saving...');
    try {
      const res = await authFetch('/api/admin/cms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pageSlug: 'home',
          sectionKey: 'hero',
          content: cmsHeroForm,
          isVisible: true,
        }),
      });
      if (res.ok) {
        setCmsSaveStatus('Content saved & published live!');
        const actor = adminActorId || 'anon';
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.cms('home', actor) });
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.auditLogs(actor) });
        setTimeout(() => setCmsSaveStatus(''), 3000);
      } else {
        setCmsSaveStatus('Failed to save.');
      }
    } catch {
      setCmsSaveStatus('Error saving content.');
    } finally {
      cmsLockRef.current = false;
    }
  };

  // Promote / Revoke User
  const handlePromoteUser = (userId: string, newRole: string) => {
    if (promoteLockRef.current) return;
    setPendingConfirm({
      title: `Change user role to ${newRole}?`,
      description: 'This updates administrative access permissions immediately and logs an audit trail event.',
      confirmLabel: 'Confirm Role Change',
      variant: 'primary',
      onConfirm: async () => {
        if (promoteLockRef.current) return;
        promoteLockRef.current = true;
        try {
          const res = await authFetch('/api/admin/users', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'promote_to_admin',
              targetUserId: userId,
              newRole,
            }),
          });
          const data = await res.json();
          if (res.ok) {
            success(data.message || 'Role updated successfully');
            const actor = adminActorId || 'anon';
            queryClient.invalidateQueries({ queryKey: ['admin', actor, 'users'] });
            queryClient.invalidateQueries({ queryKey: queryKeys.admin.overview(actor) });
            queryClient.invalidateQueries({ queryKey: queryKeys.admin.auditLogs(actor) });
          } else {
            error(data.error || 'Failed to update role');
          }
        } catch (err: any) {
          error(err.message || 'Error promoting user');
        } finally {
          promoteLockRef.current = false;
        }
      },
    });
  };

  // Soft-Delete / Archive College
  const handleArchiveCollege = (id: string, name: string) => {
    if (archiveLockRef.current) return;
    setPendingConfirm({
      title: `Archive ${name}?`,
      description: 'Soft-delete will remove it from public listings while preserving past leads, applications, and historical cutoffs.',
      confirmLabel: 'Archive College',
      variant: 'danger',
      onConfirm: async () => {
        if (archiveLockRef.current) return;
        archiveLockRef.current = true;
        try {
          const res = await authFetch(`/api/admin/colleges?id=${id}`, { method: 'DELETE' });
          if (res.ok) {
            success(`Archived ${name}`);
            const actor = adminActorId || 'anon';
            queryClient.invalidateQueries({ queryKey: ['admin', actor, 'colleges'] });
            queryClient.invalidateQueries({ queryKey: queryKeys.admin.overview(actor) });
            queryClient.invalidateQueries({ queryKey: queryKeys.admin.auditLogs(actor) });
          } else {
            const data = await res.json().catch(() => ({}));
            error(data.error || 'Failed to archive college');
          }
        } catch {
          error('Failed to archive college');
        } finally {
          archiveLockRef.current = false;
        }
      },
    });
  };

  // Save College with synchronous duplicate submission lock
  const handleSaveCollege = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCollege?.name || collegeSubmitLockRef.current || isSubmittingCollege) return;

    collegeSubmitLockRef.current = true;
    setIsSubmittingCollege(true);
    const idempKey = collegeIdempKeyRef.current || `col_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    try {
      const res = await authFetch('/api/admin/colleges', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Idempotency-Key': idempKey,
        },
        body: JSON.stringify({ ...editingCollege, idempotencyKey: idempKey }),
      });
      const data = await res.json();
      if (res.ok) {
        success(`College "${editingCollege.name}" saved successfully`);
        setIsCollegeModalOpen(false);
        setEditingCollege(null);
        const actor = adminActorId || 'anon';
        queryClient.invalidateQueries({ queryKey: ['admin', actor, 'colleges'] });
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.overview(actor) });
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.auditLogs(actor) });
      } else {
        error(data.error || 'Failed to save college');
      }
    } catch (err: any) {
      error(err.message || 'Failed to save college');
    } finally {
      collegeSubmitLockRef.current = false;
      setIsSubmittingCollege(false);
    }
  };

  // Save Programme with synchronous submission lock
  const handleSaveProgramme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (progSubmitLockRef.current || isSubmittingProg) return;

    progSubmitLockRef.current = true;
    setIsSubmittingProg(true);
    try {
      const res = await authFetch('/api/admin/entities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_programme',
          collegeId: selectedCollegeForProg,
          data: progForm,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        success('Programme saved successfully');
        setIsProgModalOpen(false);
        setProgForm({});
        const actor = adminActorId || 'anon';
        queryClient.invalidateQueries({ queryKey: ['admin', actor, 'colleges'] });
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.overview(actor) });
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.auditLogs(actor) });
      } else {
        error(data.error || 'Failed to save programme');
      }
    } catch (err: any) {
      error(err.message || 'Failed to save programme');
    } finally {
      progSubmitLockRef.current = false;
      setIsSubmittingProg(false);
    }
  };

  // Save Cutoff with synchronous lock
  const handleSaveCutoff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cutoffSubmitLockRef.current) return;
    cutoffSubmitLockRef.current = true;
    try {
      const college = colleges.find((c) => c.id === selectedCollegeForCutoff);
      const progId = college?.programmes[0]?.id;
      if (!progId) {
        warning('Please create at least one programme under this college first.');
        return;
      }
      const res = await authFetch('/api/admin/entities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_cutoff',
          collegeId: selectedCollegeForCutoff,
          programmeId: progId,
          data: cutoffForm,
        }),
      });
      if (res.ok) {
        success('Cutoff saved successfully');
        setIsCutoffModalOpen(false);
        setCutoffForm({});
        const actor = adminActorId || 'anon';
        queryClient.invalidateQueries({ queryKey: ['admin', actor, 'colleges'] });
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.auditLogs(actor) });
      } else {
        const data = await res.json().catch(() => ({}));
        error(data.error || 'Failed to save cutoff');
      }
    } catch {
      error('Failed to save cutoff');
    } finally {
      cutoffSubmitLockRef.current = false;
    }
  };

  // Save Admission Cycle with synchronous lock
  const handleSaveCycle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cycleSubmitLockRef.current || isSubmittingCycle) return;
    cycleSubmitLockRef.current = true;
    setIsSubmittingCycle(true);
    try {
      const college = colleges.find((c) => c.id === selectedCollegeForCycle);
      const progId = cycleForm.programme_id || college?.programmes[0]?.id;
      if (!progId) {
        warning('Please select a college with valid programmes.');
        return;
      }
      const res = await authFetch('/api/admin/entities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_cycle',
          collegeId: selectedCollegeForCycle,
          programmeId: progId,
          data: cycleForm,
        }),
      });
      if (res.ok) {
        success('Admission cycle saved successfully');
        setIsCycleModalOpen(false);
        setCycleForm({});
        const actor = adminActorId || 'anon';
        queryClient.invalidateQueries({ queryKey: ['admin', actor, 'colleges'] });
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.auditLogs(actor) });
      } else {
        const data = await res.json().catch(() => ({}));
        error(data.error || 'Failed to save cycle');
      }
    } catch {
      error('Failed to save cycle');
    } finally {
      cycleSubmitLockRef.current = false;
      setIsSubmittingCycle(false);
    }
  };

  // Save Ticker with synchronous lock
  const handleSaveTicker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (tickerSubmitLockRef.current || isSubmittingTicker) return;
    tickerSubmitLockRef.current = true;
    setIsSubmittingTicker(true);
    try {
      const res = await authFetch('/api/admin/ticker', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tickerForm),
      });
      if (res.ok) {
        success('Ticker announcement saved');
        setIsTickerModalOpen(false);
        setTickerForm({});
        const actor = adminActorId || 'anon';
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.tickers(actor) });
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.auditLogs(actor) });
      } else {
        const data = await res.json().catch(() => ({}));
        error(data.error || 'Failed to save ticker');
      }
    } catch {
      error('Failed to save ticker');
    } finally {
      tickerSubmitLockRef.current = false;
      setIsSubmittingTicker(false);
    }
  };

  // Delete Ticker
  const handleDeleteTicker = (id: string) => {
    setPendingConfirm({
      title: 'Delete ticker announcement?',
      description: 'This will remove the announcement from the live rolling header bar.',
      confirmLabel: 'Delete Ticker',
      variant: 'danger',
      onConfirm: async () => {
        try {
          const res = await authFetch(`/api/admin/ticker?id=${id}`, { method: 'DELETE' });
          if (res.ok) {
            success('Ticker announcement deleted');
            const actor = adminActorId || 'anon';
            queryClient.invalidateQueries({ queryKey: queryKeys.admin.tickers(actor) });
            queryClient.invalidateQueries({ queryKey: queryKeys.admin.auditLogs(actor) });
          } else {
            error('Failed to delete ticker');
          }
        } catch {
          error('Failed to delete ticker');
        }
      },
    });
  };

  // Update Lead Status
  const handleUpdateStatus = async (id: string, newStatus: LeadRecord['status'], note?: string) => {
    try {
      const res = await authFetch('/api/admin/leads', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: newStatus, counselorNotes: note, actor: 'Counselor Team' }),
      });
      if (res.ok) {
        const actor = adminActorId || 'anon';
        queryClient.setQueryData<LeadRecord[]>(queryKeys.admin.leads(actor), (prev) =>
          (prev ?? []).map((l) => (l.id === id ? { ...l, status: newStatus, ...(note !== undefined && { counselorNotes: note }) } : l))
        );
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.overview(actor) });
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.auditLogs(actor) });
      } else {
        error('Failed to update lead status');
      }
    } catch {
      error('Failed to update lead status');
    }
  };

  const [isExportingCsv, setIsExportingCsv] = useState(false);
  const exportLockRef = useRef(false);

  // Export Sanitized CSV
  const exportLeadsCsv = async () => {
    if (exportLockRef.current || isExportingCsv) return;
    exportLockRef.current = true;
    setIsExportingCsv(true);
    try {
      let exportData = leads;
      if (exportData.length === 0) {
        try {
          const res = await authFetch('/api/admin/leads');
          if (res.ok) {
            const json = await res.json();
            exportData = json.leads || [];
          }
        } catch {
          error('Failed to fetch leads for export.');
          return;
        }
      }
      if (exportData.length === 0) {
        warning('No leads available to export yet.');
        return;
      }
      const headers = ['Lead ID', 'Student Name', 'Phone', 'Email', 'Target College', 'Programme', 'Exam & Score', 'Status', 'TTP Consent', 'College Consent', 'Notes', 'Date'];
      const escapeCsv = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;
      const rows = exportData.map((l) => [
        l.id,
        l.studentName,
        l.phone,
        l.email || '',
        l.collegeName,
        l.programmeName,
        `${l.exam} (${l.score || 'N/A'})`,
        l.status,
        l.ttpConsent ? 'YES' : 'NO',
        l.partnerConsent ? 'YES' : 'NO',
        l.counselorNotes || '',
        l.createdAt,
      ].map(escapeCsv));

      const csvString = [headers.map(escapeCsv).join(','), ...rows.map((e) => e.join(','))].join('\n');
      const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `TTP_MBA_CET_Leads_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      success(`Exported ${exportData.length} leads to CSV.`);
    } finally {
      exportLockRef.current = false;
      setIsExportingCsv(false);
    }
  };

  // Filtered Leads
  const filteredLeads = leads.filter((l) => {
    const matchesSearch =
      l.studentName.toLowerCase().includes(leadSearch.toLowerCase()) ||
      l.phone.includes(leadSearch) ||
      l.collegeName.toLowerCase().includes(leadSearch.toLowerCase());
    const matchesStatus = leadStatusFilter === 'ALL' || l.status === leadStatusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-36 pb-16 space-y-6">
      
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-gray-200">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-ttp-red uppercase tracking-wider mb-1">
            <ShieldCheck className="w-4 h-4" />
            <span>TTP Complete Portal CMS & Operations Control</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950">
            Admissions, Content & Lead Management
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Role: Full Portal Administrator • Live database synchronization & audit logs
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={exportLeadsCsv}
            disabled={isExportingCsv}
            className="flex items-center gap-1.5 text-xs font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 px-3.5 py-2.5 rounded-xl shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download className="w-3.5 h-3.5 text-gray-500" />
            <span>{isExportingCsv ? 'Exporting...' : 'Export CSV'}</span>
          </button>
          <button
            onClick={() => {
              collegeIdempKeyRef.current = `col_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
              setEditingCollege({
                name: '',
                short_code: '',
                city: 'Mumbai',
                state: 'Maharashtra',
                status: 'published',
                ttp_take_strengths: ['High ROI', 'Top Mumbai corporate network'],
                ttp_take_considerations: ['Strict CET merit list'],
                youtube_video_ids: [],
              });
              setIsCollegeModalOpen(true);
            }}
            className="flex items-center gap-1.5 text-xs font-bold text-white bg-ttp-red hover:bg-ttp-darkRed px-4 py-2.5 rounded-xl transition-colors shadow-sm"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>+ Add College</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Sidebar + Active Module Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* ================================================================= */}
        {/* RECOMMENDED ADMIN SIDEBAR                                         */}
        {/* ================================================================= */}
        <aside className="lg:col-span-3 bg-white rounded-3xl border border-gray-200/90 p-4 space-y-5 shadow-xs">
          
          {/* Section 1: Overview */}
          <div className="space-y-1">
            <button
              onClick={() => setActiveModule('overview')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                activeModule === 'overview'
                  ? 'bg-ttp-red text-white shadow-xs'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <Building className="w-4 h-4" />
              <span>Portal Overview</span>
            </button>
            <button
              onClick={() => {
                setActiveModule('users');
                fetchUsers();
              }}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold ${
                activeModule === 'users' ? 'bg-gray-900 text-white' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <span className="flex items-center gap-2">
                <Users className="w-4 h-4" />
                <span>All Users</span>
              </span>
              <span className="text-[10px] bg-gray-200 text-gray-800 px-1.5 py-0.5 rounded-full">
                {overviewStats?.users ?? (usersList.length || '•')}
              </span>
            </button>
            <button
              onClick={() => {
                setActiveModule('cms');
                fetchCms();
              }}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold ${
                activeModule === 'cms' ? 'bg-gray-900 text-white' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <span className="flex items-center gap-2">
                <FileText className="w-4 h-4" />
                <span>Website CMS (Homepage)</span>
              </span>
            </button>
            <Link
              href="/admin/cms/editor"
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 transition-colors"
            >
              <span className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-700" />
                <span>Visual Page Editor ↗</span>
              </span>
              <span className="text-[9px] bg-emerald-200 text-emerald-900 px-1.5 py-0.5 rounded font-black">
                LIVE
              </span>
            </Link>
            <Link
              href="/admin/media"
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-gray-700 hover:bg-gray-100 transition-colors"
            >
              <span className="flex items-center gap-2">
                <Layers className="w-4 h-4" />
                <span>Media Library & Docs ↗</span>
              </span>
            </Link>
          </div>

          {/* Section 2: College Management */}
          <div className="space-y-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400 px-3 block">
              College Management
            </span>
            <button
              onClick={() => setActiveModule('colleges')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold ${
                activeModule === 'colleges' ? 'bg-gray-900 text-white' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <span>All Colleges ({overviewStats?.colleges ?? colleges.length})</span>
            </button>
            <button
              onClick={() => setActiveModule('programmes')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold ${
                activeModule === 'programmes' ? 'bg-gray-900 text-white' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <span>Programmes (MMS/PGDM)</span>
            </button>
            <button
              onClick={() => setActiveModule('cutoffs')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold ${
                activeModule === 'cutoffs' ? 'bg-gray-900 text-white' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <span>Historical Cutoffs</span>
            </button>
          </div>

          {/* Section 3: Admissions */}
          <div className="space-y-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400 px-3 block">
              Admissions & Deadlines
            </span>
            <button
              onClick={() => setActiveModule('cycles')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold ${
                activeModule === 'cycles' ? 'bg-gray-900 text-white' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <span>Application Cycles</span>
            </button>
          </div>

          {/* Section 4: Content Management */}
          <div className="space-y-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400 px-3 block">
              Content & Editorial
            </span>
            <button
              onClick={() => setActiveModule('ttp_take')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold ${
                activeModule === 'ttp_take' ? 'bg-gray-900 text-white' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <span>TTP's Take & Reviews</span>
            </button>
            <button
              onClick={() => setActiveModule('ticker')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold ${
                activeModule === 'ticker' ? 'bg-gray-900 text-white' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <span>Notification Ticker ({tickers.length})</span>
            </button>
          </div>

          {/* Section 5: CRM & Leads */}
          <div className="space-y-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400 px-3 block">
              CRM & Outreach
            </span>
            <button
              onClick={() => setActiveModule('leads')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold ${
                activeModule === 'leads' ? 'bg-gray-900 text-white' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <span>All Student Leads ({overviewStats?.leads ?? leads.length})</span>
              <span className="text-[10px] bg-red-100 text-ttp-red font-bold px-1.5 py-0.5 rounded-full">
                {overviewStats?.newLeads ?? leads.filter((l) => l.status === 'New').length} New
              </span>
            </button>
            <button
              onClick={() => setActiveModule('audit_logs')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold ${
                activeModule === 'audit_logs' ? 'bg-gray-900 text-white' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <span>Audit Trail Logs ({auditLogs.length})</span>
            </button>
          </div>

          {/* Section 6: Dynamic Application Management & Partner Exports */}
          <div className="space-y-1 pt-2 border-t border-gray-100">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 px-3 block">
              Application Management
            </span>
            {[
              { tab: 'crm', label: 'All Applications CRM' },
              { tab: 'builder', label: 'Application Form Builder' },
              { tab: 'campaigns', label: 'Admission Campaigns' },
              { tab: 'partners', label: 'Partner Directory' },
              { tab: 'exports', label: 'Partner Export Centre' },
              { tab: 'analytics', label: 'Funnel Analytics' },
            ].map((item) => (
              <button
                key={item.tab}
                onClick={() => {
                  setAppSubTab(item.tab as AppSubTab);
                  setActiveModule('applications');
                }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold ${
                  activeModule === 'applications' && appSubTab === item.tab
                    ? 'bg-[#123C35] text-white'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </aside>

        {/* ================================================================= */}
        {/* ACTIVE MODULE WORKSPACE                                           */}
        {/* ================================================================= */}
        <main className="lg:col-span-9 space-y-6">

          {/* 1. OVERVIEW DASHBOARD */}
          {activeModule === 'overview' && (
            <div className="space-y-6">
              {overviewQuery.isError && (
                <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center justify-between">
                  <span>
                    <strong>Overview statistics unavailable:</strong> {(overviewQuery.error as Error)?.message || 'Database query failed'}
                  </span>
                  <button
                    onClick={() => overviewQuery.refetch()}
                    className="underline font-bold"
                  >
                    Retry
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
                <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
                  <span className="text-gray-500 font-semibold block">Total Institutions</span>
                  <span className="text-2xl font-extrabold text-gray-950 mt-1 block">
                    {overviewQuery.isLoading ? '…' : overviewStats ? (overviewStats.colleges === null ? 'Unavailable' : overviewStats.colleges) : 'Unavailable'}
                  </span>
                  <span className="text-[10px] text-emerald-600 font-bold block mt-1">
                    {overviewStats?.colleges === null ? 'Count query failed' : 'Database Verified'}
                  </span>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
                  <span className="text-gray-500 font-semibold block">Total Student Leads</span>
                  <span className="text-2xl font-extrabold text-blue-700 mt-1 block">
                    {overviewQuery.isLoading ? '…' : overviewStats ? (overviewStats.leads === null ? 'Unavailable' : overviewStats.leads) : 'Unavailable'}
                  </span>
                  <span className="text-[10px] text-gray-400 block mt-1">
                    {overviewStats?.newLeads === null ? 'New count unavailable' : `${overviewStats?.newLeads ?? '—'} New Leads`}
                  </span>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
                  <span className="text-gray-500 font-semibold block">Dynamic Applications</span>
                  <span className="text-2xl font-extrabold text-amber-700 mt-1 block">
                    {overviewQuery.isLoading ? '…' : overviewStats ? (overviewStats.applications === null ? 'Unavailable' : overviewStats.applications) : 'Unavailable'}
                  </span>
                  <span className="text-[10px] text-amber-600 block mt-1">
                    {overviewStats?.applications === null ? 'Migration 0006 or DB required' : 'CRM Submissions'}
                  </span>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
                  <span className="text-gray-500 font-semibold block">Registered Users</span>
                  <span className="text-2xl font-extrabold text-gray-900 mt-1 block">
                    {overviewQuery.isLoading ? '…' : overviewStats ? (overviewStats.users === null ? 'Unavailable' : overviewStats.users) : 'Unavailable'}
                  </span>
                  <span className="text-[10px] text-emerald-600 block mt-1">
                    {overviewStats?.users === null ? 'Count query failed' : 'Verified Profiles'}
                  </span>
                </div>
              </div>

              {/* Quick Actions Card */}
              <div className="bg-white rounded-3xl border border-gray-200 p-6 space-y-4">
                <h3 className="font-bold text-gray-900 text-sm">Quick Management Actions</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <button
                    onClick={() => {
                      setSelectedCollegeForProg(colleges[0]?.id || '');
                      setIsProgModalOpen(true);
                    }}
                    className="p-3 bg-gray-50 hover:bg-gray-100 rounded-xl border border-gray-200 font-semibold text-gray-800 text-left"
                  >
                    + Add Programme
                  </button>
                  <button
                    onClick={() => {
                      setSelectedCollegeForCutoff(colleges[0]?.id || '');
                      setIsCutoffModalOpen(true);
                    }}
                    className="p-3 bg-gray-50 hover:bg-gray-100 rounded-xl border border-gray-200 font-semibold text-gray-800 text-left"
                  >
                    + Add CET Cutoff
                  </button>
                  <button
                    onClick={() => {
                      setActiveModule('users');
                      fetchUsers();
                    }}
                    className="p-3 bg-gray-50 hover:bg-gray-100 rounded-xl border border-gray-200 font-semibold text-gray-800 text-left"
                  >
                    Manage Users & Admins
                  </button>
                  <button
                    onClick={() => {
                      setActiveModule('cms');
                      fetchCms();
                    }}
                    className="p-3 bg-gray-50 hover:bg-gray-100 rounded-xl border border-gray-200 font-semibold text-gray-800 text-left"
                  >
                    Edit Homepage CMS
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* MODULE: USER MANAGEMENT & ADMINISTRATORS                          */}
          {/* ================================================================= */}
          {activeModule === 'users' && (
            <div className="space-y-6">
              <div className="bg-white rounded-3xl border border-gray-200 p-6 space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold text-gray-950">User Management & Role Assignment</h2>
                    <p className="text-xs text-gray-500">
                      Super Admin & Admin Controls: Search registered students, assign admin permissions, and view audit trail.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Search name or email..."
                      className="px-3 py-1.5 rounded-xl border border-gray-200 text-xs"
                    />
                    <select
                      value={userRoleFilter}
                      onChange={(e) => setUserRoleFilter(e.target.value)}
                      className="px-3 py-1.5 rounded-xl border border-gray-200 text-xs bg-white"
                    >
                      <option value="ALL">All Roles</option>
                      <option value="student">Students</option>
                      <option value="admin">Admins</option>
                      <option value="super_admin">Super Admins</option>
                    </select>
                    <button
                      onClick={fetchUsers}
                      disabled={usersLoading}
                      className="px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-semibold text-gray-700 disabled:opacity-50"
                    >
                      {usersLoading ? 'Refreshing...' : 'Refresh Users'}
                    </button>
                  </div>
                </div>

                {/* Users Table with Loading, Error, Empty, and Data States */}
                {usersError && (
                  <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center justify-between">
                    <span>
                      <strong>Unable to load users:</strong> {usersError}
                    </span>
                    <button onClick={fetchUsers} className="underline font-bold">
                      Retry
                    </button>
                  </div>
                )}

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-gray-200 text-gray-400 font-bold uppercase text-[10px]">
                        <th className="py-3 px-3">User</th>
                        <th className="py-3 px-3">Email</th>
                        <th className="py-3 px-3">Auth Provider</th>
                        <th className="py-3 px-3">Role</th>
                        <th className="py-3 px-3">Status</th>
                        <th className="py-3 px-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {usersLoading ? (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-gray-400">
                            Loading registered user accounts...
                          </td>
                        </tr>
                      ) : usersList.filter((u) => {
                          const matchesText =
                            !userSearch ||
                            String(u.full_name || '').toLowerCase().includes(userSearch.toLowerCase()) ||
                            String(u.email || '').toLowerCase().includes(userSearch.toLowerCase());
                          const roleVal = u.effectiveRole || u.role || 'student';
                          const matchesRole = userRoleFilter === 'ALL' || roleVal === userRoleFilter;
                          return matchesText && matchesRole;
                        }).length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-gray-400">
                            {usersError ? 'Failed to fetch user list.' : 'No registered users match your current filter.'}
                          </td>
                        </tr>
                      ) : (
                        usersList
                          .filter((u) => {
                            const matchesText =
                              !userSearch ||
                              String(u.full_name || '').toLowerCase().includes(userSearch.toLowerCase()) ||
                              String(u.email || '').toLowerCase().includes(userSearch.toLowerCase());
                            const roleVal = u.effectiveRole || u.role || 'student';
                            const matchesRole = userRoleFilter === 'ALL' || roleVal === userRoleFilter;
                            return matchesText && matchesRole;
                          })
                          .map((u) => {
                            const currentRole = u.effectiveRole || u.role || 'student';
                            return (
                            <tr key={u.id} className="hover:bg-gray-50">
                              <td className="py-3 px-3 font-bold text-gray-900">
                                {u.full_name || 'Anonymous User'}
                              </td>
                              <td className="py-3 px-3 text-gray-600">{u.email}</td>
                              <td className="py-3 px-3">
                                <span className="px-2 py-0.5 rounded text-[10px] uppercase font-bold bg-gray-100 text-gray-700">
                                  {u.auth_provider || 'email'}
                                </span>
                              </td>
                              <td className="py-3 px-3">
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold ${
                                    currentRole === 'super_admin'
                                      ? 'bg-purple-100 text-purple-700'
                                      : currentRole === 'admin'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-blue-50 text-blue-700'
                                  }`}
                                >
                                  {currentRole}
                                </span>
                              </td>
                              <td className="py-3 px-3">
                                <span className="text-emerald-600 font-semibold text-[11px]">Active</span>
                              </td>
                              <td className="py-3 px-3 text-right space-x-2">
                                {currentRole === 'student' && (
                                  <button
                                    onClick={() => handlePromoteUser(u.id, 'admin')}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-700 text-white font-bold text-[10px] hover:bg-emerald-800"
                                  >
                                    Promote to Admin
                                  </button>
                                )}
                                {currentRole === 'admin' && (
                                  <span className="text-gray-400 font-medium text-[11px]">Active Admin</span>
                                )}
                                {currentRole === 'super_admin' && (
                                  <span className="text-purple-700 font-bold text-[11px]">Primary Owner</span>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* MODULE: DYNAMIC APPLICATION MANAGEMENT & PARTNER EXPORTS          */}
          {/* ================================================================= */}
          {activeModule === 'applications' && (
            <DynamicAdminApplicationsModule key={appSubTab} colleges={colleges} initialSubTab={appSubTab} />
          )}

          {/* ================================================================= */}
          {/* MODULE: COMPLETE WEBSITE CMS (HOMEPAGE & CONTENT)                 */}
          {/* ================================================================= */}
          {activeModule === 'cms' && (
            <div className="space-y-6">
              <div className="bg-white rounded-3xl border border-gray-200 p-6 sm:p-8 space-y-6">
                <div>
                  <h2 className="text-lg font-bold text-gray-950">Website CMS Control (Homepage)</h2>
                  <p className="text-xs text-gray-500">
                    Edit live headings, supporting copy, search placeholders, and CTAs without writing code.
                  </p>
                </div>

                {cmsSaveStatus && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-bold">
                    {cmsSaveStatus}
                  </div>
                )}

                <form onSubmit={handleSaveCmsHero} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Hero Primary Headline
                      </label>
                      <input
                        type="text"
                        value={cmsHeroForm.headline_primary || ''}
                        onChange={(e) => setCmsHeroForm({ ...cmsHeroForm, headline_primary: e.target.value })}
                        className="w-full px-3 py-2 text-xs border rounded-xl border-gray-300 focus:outline-none focus:border-ttp-red font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Hero Italic Subheadline
                      </label>
                      <input
                        type="text"
                        value={cmsHeroForm.headline_italic || ''}
                        onChange={(e) => setCmsHeroForm({ ...cmsHeroForm, headline_italic: e.target.value })}
                        className="w-full px-3 py-2 text-xs border rounded-xl border-gray-300 focus:outline-none focus:border-ttp-red font-serif italic"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Supporting Paragraph
                    </label>
                    <textarea
                      rows={3}
                      value={cmsHeroForm.supporting_text || ''}
                      onChange={(e) => setCmsHeroForm({ ...cmsHeroForm, supporting_text: e.target.value })}
                      className="w-full px-3 py-2 text-xs border rounded-xl border-gray-300 focus:outline-none focus:border-ttp-red"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Search Bar Placeholder
                      </label>
                      <input
                        type="text"
                        value={cmsHeroForm.search_placeholder || ''}
                        onChange={(e) => setCmsHeroForm({ ...cmsHeroForm, search_placeholder: e.target.value })}
                        className="w-full px-3 py-2 text-xs border rounded-xl border-gray-300 focus:outline-none focus:border-ttp-red"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Hero CTA Button Text
                      </label>
                      <input
                        type="text"
                        value={cmsHeroForm.cta_button_text || ''}
                        onChange={(e) => setCmsHeroForm({ ...cmsHeroForm, cta_button_text: e.target.value })}
                        className="w-full px-3 py-2 text-xs border rounded-xl border-gray-300 focus:outline-none focus:border-ttp-red font-bold"
                      />
                    </div>
                  </div>

                  <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-3">
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-ttp-red hover:bg-ttp-darkRed text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Save & Publish Live</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* 2. ALL COLLEGES CMS (With Soft-Delete / Archive) */}
          {activeModule === 'colleges' && (
            <div className="bg-white rounded-3xl border border-gray-200 shadow-xs overflow-hidden">
              <div className="p-5 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-gray-900 text-base">MBA CET Benchmark Colleges</h2>
                  <p className="text-xs text-gray-500">Edit information or archive colleges (Soft deletion preserves historical records)</p>
                </div>
                <button
                  onClick={() => {
                    setEditingCollege({
                      name: '',
                      short_code: '',
                      city: 'Mumbai',
                      state: 'Maharashtra',
                      status: 'published',
                    });
                    setIsCollegeModalOpen(true);
                  }}
                  className="bg-ttp-red text-white text-xs font-bold px-3 py-1.5 rounded-lg"
                >
                  + Add College
                </button>
              </div>

              <div className="divide-y divide-gray-100">
                {colleges.map((c) => (
                  <div key={c.id} className="p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gray-100 border border-gray-200 font-bold text-gray-700 flex items-center justify-center text-xs flex-shrink-0">
                        {c.short_code}
                      </div>
                      <div>
                        <h4 className="font-bold text-gray-900 text-sm">{c.name}</h4>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-gray-500 mt-0.5">
                          <span>{c.city}</span>
                          <span>•</span>
                          <span className="font-semibold text-gray-800">{c.programmes.length} Programmes</span>
                          <span>•</span>
                          <span className={`font-bold px-2 py-0.2 rounded text-[10px] ${
                            c.status === 'published' ? 'bg-emerald-50 text-emerald-800' : 'bg-gray-100 text-gray-500'
                          }`}>
                            {c.status.toUpperCase()}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <a
                        href={`/colleges/${c.slug}`}
                        target="_blank"
                        className="p-2 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg"
                        title="View Public Profile"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                      <button
                        onClick={() => {
                          setEditingCollege(c);
                          setIsCollegeModalOpen(true);
                        }}
                        className="flex items-center gap-1 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-lg"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        onClick={() => handleArchiveCollege(c.id, c.name)}
                        className="flex items-center gap-1 text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 px-3 py-1.5 rounded-lg"
                        title="Archive instead of delete"
                      >
                        <Archive className="w-3.5 h-3.5 text-amber-700" />
                        <span>Archive</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. PROGRAMMES CMS (MMS vs PGDM Independent Management) */}
          {activeModule === 'programmes' && (
            <div className="bg-white rounded-3xl border border-gray-200 shadow-xs overflow-hidden p-6 space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                <div>
                  <h2 className="font-bold text-gray-900 text-base">Programme Management (MMS vs PGDM vs MBA)</h2>
                  <p className="text-xs text-gray-500">Manage admission routes, fees and seat intake independently</p>
                </div>
                <button
                  onClick={() => {
                    setSelectedCollegeForProg(colleges[0]?.id || '');
                    setIsProgModalOpen(true);
                  }}
                  className="bg-ttp-red text-white text-xs font-bold px-3 py-1.5 rounded-lg"
                >
                  + Add Programme
                </button>
              </div>

              <div className="space-y-4">
                {colleges.map((college) => (
                  <div key={college.id} className="p-4 bg-gray-50 rounded-2xl border border-gray-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-gray-900 text-sm">{college.name}</span>
                      <span className="text-xs text-gray-500">{college.programmes.length} programmes active</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      {college.programmes.map((prog) => (
                        <div key={prog.id} className="bg-white p-3.5 rounded-xl border border-gray-200 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-gray-900">{prog.name}</span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-800">
                              {prog.admission_route}
                            </span>
                          </div>
                          <div className="text-gray-600 flex justify-between">
                            <span>Total Fees:</span>
                            <span className="font-bold text-gray-900">
                              {prog.total_fees_inr ? `₹${(prog.total_fees_inr / 100000).toFixed(2)}L` : 'N/A'}
                            </span>
                          </div>
                          <div className="text-gray-600 flex justify-between">
                            <span>Seats Intake:</span>
                            <span className="font-semibold text-gray-800">{prog.seats_intake || 'N/A'}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. HISTORICAL CUTOFFS CMS */}
          {activeModule === 'cutoffs' && (
            <div className="bg-white rounded-3xl border border-gray-200 shadow-xs overflow-hidden p-6 space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                <div>
                  <h2 className="font-bold text-gray-900 text-base">Historical CET Cutoffs (7-Decimal Accuracy)</h2>
                  <p className="text-xs text-gray-500">Add or edit CAP Round 1/2/3 category percentiles</p>
                </div>
                <button
                  onClick={() => {
                    setSelectedCollegeForCutoff(colleges[0]?.id || '');
                    setIsCutoffModalOpen(true);
                  }}
                  className="bg-ttp-red text-white text-xs font-bold px-3 py-1.5 rounded-lg"
                >
                  + Add Cutoff
                </button>
              </div>

              <div className="space-y-4">
                {colleges.map((college) => (
                  <div key={college.id} className="p-4 bg-gray-50 rounded-2xl border border-gray-200 space-y-2">
                    <span className="font-bold text-gray-900 text-sm block">{college.name}</span>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs bg-white rounded-xl overflow-hidden border border-gray-200">
                        <thead className="bg-gray-100 text-gray-600 text-[10px] uppercase font-bold">
                          <tr>
                            <th className="px-3 py-2">Exam</th>
                            <th className="px-3 py-2">Quota & Candidature</th>
                            <th className="px-3 py-2">Category</th>
                            <th className="px-3 py-2">Round</th>
                            <th className="px-3 py-2 text-right">Percentile Cutoff</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {college.programmes.flatMap((p) => p.cutoffs || []).map((cutoff) => (
                            <tr key={cutoff.id} className="hover:bg-gray-50">
                              <td className="px-3 py-2 font-semibold text-gray-800">{cutoff.entrance_exam}</td>
                              <td className="px-3 py-2 text-gray-600">{cutoff.university_quota || cutoff.candidature_type}</td>
                              <td className="px-3 py-2 font-bold text-gray-700">{cutoff.category}</td>
                              <td className="px-3 py-2">{cutoff.cap_round ? `Round ${cutoff.cap_round}` : 'Direct'}</td>
                              <td className="px-3 py-2 text-right font-mono font-bold text-ttp-red">
                                {cutoff.percentile_cutoff.toFixed(4)}%ile
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4C. APPLICATION CYCLES & DEADLINES */}
          {activeModule === 'cycles' && (
            <div className="bg-white rounded-3xl border border-gray-200 shadow-xs overflow-hidden p-6 space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                <div>
                  <h2 className="font-bold text-gray-900 text-base">Application Cycles & Deadlines</h2>
                  <p className="text-xs text-gray-500">Manage admission rounds, start/end dates, fees, and application status per programme</p>
                </div>
                <button
                  onClick={() => {
                    const firstCollege = colleges[0];
                    setSelectedCollegeForCycle(firstCollege?.id || '');
                    setCycleForm({
                      programme_id: firstCollege?.programmes[0]?.id || '',
                      academic_year: '2026-2027',
                      cycle_name: 'Regular Round',
                      status: 'Open',
                      application_fee_inr: 2000,
                      start_date: new Date().toISOString().split('T')[0],
                    });
                    setIsCycleModalOpen(true);
                  }}
                  className="bg-ttp-red text-white text-xs font-bold px-3 py-1.5 rounded-lg"
                >
                  + Add / Update Cycle
                </button>
              </div>

              <div className="space-y-4">
                {colleges.length === 0 ? (
                  <p className="text-xs text-gray-400 text-center py-8">No colleges loaded yet.</p>
                ) : (
                  colleges.map((college) => {
                    const cycles = college.programmes.flatMap((p) =>
                      (p.admission_cycles || []).map((c) => ({ ...c, programmeName: p.degree_type || p.name, programmeId: p.id }))
                    );
                    return (
                      <div key={college.id} className="p-4 bg-gray-50 rounded-2xl border border-gray-200 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-gray-900 text-sm">{college.name}</span>
                          <button
                            onClick={() => {
                              setSelectedCollegeForCycle(college.id);
                              setCycleForm({
                                programme_id: college.programmes[0]?.id || '',
                                academic_year: '2026-2027',
                                cycle_name: 'Regular Round',
                                status: 'Open',
                                application_fee_inr: 2000,
                                start_date: new Date().toISOString().split('T')[0],
                              });
                              setIsCycleModalOpen(true);
                            }}
                            className="text-xs font-bold text-ttp-red hover:underline"
                          >
                            + Add Cycle
                          </button>
                        </div>
                        {cycles.length === 0 ? (
                          <p className="text-xs text-gray-400 italic">No admission cycles configured for this college yet.</p>
                        ) : (
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs bg-white rounded-xl overflow-hidden border border-gray-200">
                              <thead className="bg-gray-100 text-gray-600 text-[10px] uppercase font-bold">
                                <tr>
                                  <th className="px-3 py-2">Programme</th>
                                  <th className="px-3 py-2">Cycle & Year</th>
                                  <th className="px-3 py-2">Dates</th>
                                  <th className="px-3 py-2">Fee</th>
                                  <th className="px-3 py-2">Status</th>
                                  <th className="px-3 py-2 text-right">Action</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-100">
                                {cycles.map((cycle) => (
                                  <tr key={cycle.id} className="hover:bg-gray-50">
                                    <td className="px-3 py-2 font-semibold text-gray-800">{cycle.programmeName}</td>
                                    <td className="px-3 py-2 text-gray-700">
                                      <span className="font-bold">{cycle.cycle_name}</span>{' '}
                                      <span className="text-gray-400">({cycle.academic_year})</span>
                                    </td>
                                    <td className="px-3 py-2 text-gray-600 font-mono text-[11px]">
                                      {cycle.start_date || '—'} → {cycle.deadline || 'Open'}
                                    </td>
                                    <td className="px-3 py-2 font-semibold text-gray-700">
                                      ₹{(cycle.application_fee_inr ?? 0).toLocaleString('en-IN')}
                                    </td>
                                    <td className="px-3 py-2">
                                      <span
                                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                          cycle.status === 'Open'
                                            ? 'bg-emerald-50 text-emerald-700'
                                            : cycle.status === 'Extended'
                                            ? 'bg-amber-50 text-amber-700'
                                            : 'bg-gray-100 text-gray-600'
                                        }`}
                                      >
                                        {cycle.status}
                                      </span>
                                    </td>
                                    <td className="px-3 py-2 text-right">
                                      <button
                                        onClick={() => {
                                          setSelectedCollegeForCycle(college.id);
                                          setCycleForm({
                                            id: cycle.id,
                                            programme_id: cycle.programmeId,
                                            academic_year: cycle.academic_year,
                                            cycle_name: cycle.cycle_name,
                                            start_date: cycle.start_date || '',
                                            deadline: cycle.deadline || '',
                                            status: cycle.status,
                                            application_fee_inr: cycle.application_fee_inr,
                                            official_apply_url: cycle.official_apply_url || '',
                                          });
                                          setIsCycleModalOpen(true);
                                        }}
                                        className="text-xs font-bold text-gray-700 hover:text-ttp-red"
                                      >
                                        Edit
                                      </button>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* 4D. TTP'S TAKE & EDITORIAL REVIEWS */}
          {activeModule === 'ttp_take' && (
            <div className="bg-white rounded-3xl border border-gray-200 shadow-xs overflow-hidden p-6 space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                <div>
                  <h2 className="font-bold text-gray-900 text-base">TTP&apos;s Take &amp; Editorial Reviews</h2>
                  <p className="text-xs text-gray-500">Review and update strengths, considerations, and editorial verdict for each college</p>
                </div>
              </div>

              <div className="space-y-4">
                {colleges.length === 0 ? (
                  <p className="text-xs text-gray-400 text-center py-8">No colleges loaded yet.</p>
                ) : (
                  colleges.map((college) => {
                    const strengths = college.ttp_take_strengths || [];
                    const considerations = college.ttp_take_considerations || [];
                    return (
                      <div key={college.id} className="p-4 bg-gray-50 rounded-2xl border border-gray-200 space-y-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="font-bold text-gray-900 text-sm">{college.name}</span>
                            <span className="ml-2 text-[11px] text-gray-500">{college.city}</span>
                          </div>
                          <button
                            onClick={() => {
                              setEditingCollege(college);
                              setIsCollegeModalOpen(true);
                            }}
                            className="bg-gray-900 text-white text-xs font-bold px-3 py-1.5 rounded-lg hover:bg-gray-800"
                          >
                            Edit Editorial
                          </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                          <div className="bg-white p-3 rounded-xl border border-gray-200">
                            <span className="font-bold text-emerald-700 block mb-1.5">Strengths ({strengths.length})</span>
                            {strengths.length === 0 ? (
                              <p className="text-gray-400 italic">No strengths added yet.</p>
                            ) : (
                              <ul className="list-disc list-inside space-y-1 text-gray-700">
                                {strengths.map((s, idx) => (
                                  <li key={idx}>{s}</li>
                                ))}
                              </ul>
                            )}
                          </div>
                          <div className="bg-white p-3 rounded-xl border border-gray-200">
                            <span className="font-bold text-amber-700 block mb-1.5">Considerations ({considerations.length})</span>
                            {considerations.length === 0 ? (
                              <p className="text-gray-400 italic">No considerations added yet.</p>
                            ) : (
                              <ul className="list-disc list-inside space-y-1 text-gray-700">
                                {considerations.map((c, idx) => (
                                  <li key={idx}>{c}</li>
                                ))}
                              </ul>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* 5. NOTIFICATION TICKER CMS */}
          {activeModule === 'ticker' && (
            <div className="bg-white rounded-3xl border border-gray-200 shadow-xs overflow-hidden p-6 space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                <div>
                  <h2 className="font-bold text-gray-900 text-base">Top Rolling Notification Ticker</h2>
                  <p className="text-xs text-gray-500">Dynamic announcements displayed across the entire portal</p>
                </div>
                <button
                  onClick={() => {
                    setTickerForm({ text: '', badge: 'UPDATE' });
                    setIsTickerModalOpen(true);
                  }}
                  className="bg-ttp-red text-white text-xs font-bold px-3 py-1.5 rounded-lg"
                >
                  + New Ticker Alert
                </button>
              </div>

              <div className="divide-y divide-gray-100">
                {tickers.map((ticker) => (
                  <div key={ticker.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-200">
                        {ticker.badge}
                      </span>
                      <span className="font-medium text-gray-900">{ticker.text}</span>
                    </div>
                    <button
                      onClick={() => handleDeleteTicker(ticker.id)}
                      className="text-red-600 hover:text-red-800 font-semibold text-xs px-2 py-1"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 6. ALL STUDENT LEADS & OUTREACH (With fixed WhatsApp deep link wa.me/91XXXXXXXXXX) */}
          {activeModule === 'leads' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-gray-200">
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search student, phone, college..."
                    value={leadSearch}
                    onChange={(e) => setLeadSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-xl outline-none"
                  />
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
                  {['ALL', 'New', 'Contacted', 'Interested', 'Applied', 'Admitted', 'Junk'].map((st) => (
                    <button
                      key={st}
                      onClick={() => setLeadStatusFilter(st)}
                      className={`text-[11px] font-bold px-3 py-1.5 rounded-lg transition-colors flex-shrink-0 ${
                        leadStatusFilter === st ? 'bg-ttp-red text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-3xl border border-gray-200 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-50 text-gray-500 uppercase tracking-wider text-[10px] font-bold border-b border-gray-100">
                      <tr>
                        <th className="px-5 py-3.5">Student</th>
                        <th className="px-5 py-3.5">Target College</th>
                        <th className="px-5 py-3.5">Exam & Score</th>
                        <th className="px-5 py-3.5">Status</th>
                        <th className="px-5 py-3.5">Consents</th>
                        <th className="px-5 py-3.5">Notes</th>
                        <th className="px-5 py-3.5 text-right">Outreach</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredLeads.map((lead) => {
                        // MANDATORY CORRECTION: WhatsApp link format wa.me/91XXXXXXXXXX (no + sign)
                        const waNumber = lead.phone.replace(/[^0-9]/g, '');
                        const waUrl = `https://wa.me/${waNumber}?text=Hi%20${encodeURIComponent(
                          lead.studentName
                        )}%2C%20this%20is%20The%20Top%20Percentile%20(TTP)%20counseling%20team%20regarding%20your%20interest%20in%20${encodeURIComponent(
                          lead.collegeName
                        )}.`;

                        return (
                          <tr key={lead.id} className="hover:bg-gray-50/80 transition-colors">
                            <td className="px-5 py-4">
                              <div className="font-bold text-gray-900 text-sm">{lead.studentName}</div>
                              <div className="text-[11px] text-gray-500 mt-0.5">{lead.phone}</div>
                            </td>

                            <td className="px-5 py-4">
                              <div className="font-semibold text-gray-900">{lead.collegeName}</div>
                              <div className="text-[11px] text-ttp-red font-medium">{lead.programmeName}</div>
                            </td>

                            <td className="px-5 py-4">
                              <div className="font-bold text-gray-800">{lead.exam}</div>
                              <div className="text-[11px] font-mono text-emerald-700 font-semibold">
                                {lead.score ? `${lead.score}%ile` : 'Pending'}
                              </div>
                            </td>

                            <td className="px-5 py-4">
                              <select
                                value={lead.status}
                                onChange={(e) => handleUpdateStatus(lead.id, e.target.value as any)}
                                className="text-xs font-bold px-2 py-1 rounded-lg border outline-none bg-white cursor-pointer"
                              >
                                <option value="New">● New</option>
                                <option value="Contacted">● Contacted</option>
                                <option value="Interested">● Interested</option>
                                <option value="Applied">● Applied</option>
                                <option value="Admitted">● Admitted</option>
                                <option value="Junk">● Junk</option>
                              </select>
                            </td>

                            <td className="px-5 py-4">
                              <div className="flex flex-col gap-1 text-[10px]">
                                <span className={`px-2 py-0.5 rounded font-bold ${lead.ttpConsent ? 'bg-blue-50 text-blue-800' : 'bg-gray-100 text-gray-400'}`}>
                                  TTP: {lead.ttpConsent ? 'YES ✓' : 'NO'}
                                </span>
                                <span className={`px-2 py-0.5 rounded font-bold ${lead.partnerConsent ? 'bg-emerald-50 text-emerald-800' : 'bg-gray-100 text-gray-400'}`}>
                                  College: {lead.partnerConsent ? 'YES ✓' : 'NO'}
                                </span>
                              </div>
                            </td>

                            <td className="px-5 py-4 max-w-xs">
                              <div className="flex items-center gap-1.5">
                                <p className="text-[11px] text-gray-600 line-clamp-2">
                                  {lead.counselorNotes || 'No notes added.'}
                                </p>
                                <button
                                  onClick={() => {
                                    setSelectedLeadForNote(lead);
                                    setNoteInput(lead.counselorNotes || '');
                                  }}
                                  className="p-1 hover:bg-gray-200 rounded text-gray-500"
                                >
                                  <Edit2 className="w-3 h-3" />
                                </button>
                              </div>
                            </td>

                            <td className="px-5 py-4 text-right">
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs px-3 py-1.5 rounded-lg transition-colors shadow-xs"
                              >
                                <PhoneCall className="w-3 h-3" />
                                <span>WhatsApp</span>
                              </a>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 7. AUDIT TRAIL LOGS */}
          {activeModule === 'audit_logs' && (
            <div className="bg-white rounded-3xl border border-gray-200 shadow-xs overflow-hidden p-6 space-y-4">
              <div className="pb-3 border-b border-gray-100">
                <h2 className="font-bold text-gray-900 text-base">Administrative Action Audit Trail</h2>
                <p className="text-xs text-gray-500">Complete logging of who updated what, which entity, and at what timestamp</p>
              </div>

              <div className="divide-y divide-gray-100">
                {auditLogs.map((log) => (
                  <div key={log.id} className="py-3 flex items-start justify-between gap-4 text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-gray-900">{log.action}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-gray-100 text-gray-700">
                          {log.entity}
                        </span>
                      </div>
                      <p className="text-gray-600 text-xs mt-1">{log.details}</p>
                    </div>
                    <div className="text-right text-[11px] text-gray-400 flex-shrink-0">
                      <span>{new Date(log.timestamp).toLocaleString()}</span>
                      <span className="block text-gray-600 font-semibold">{log.actor}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* =================================================================== */}
      {/* CMS MODAL 1: ADD / EDIT COLLEGE                                     */}
      {/* =================================================================== */}
      <UnifiedCollegeEditorModal
        open={isCollegeModalOpen}
        initialCollege={editingCollege}
        idempotencyKey={collegeIdempKeyRef.current || String(Date.now())}
        onClose={() => { setIsCollegeModalOpen(false); setEditingCollege(null); }}
        onSaved={(saved) => setEditingCollege(saved)}
        onInvalidate={() => {
          const actor = adminActorId || String.fromCharCode(97,110,111,110);
          queryClient.invalidateQueries({ queryKey: [String.fromCharCode(97,100,109,105,110), actor, String.fromCharCode(99,111,108,108,101,103,101,115)] });
          queryClient.invalidateQueries({ queryKey: queryKeys.admin.overview(actor) });
          queryClient.invalidateQueries({ queryKey: queryKeys.admin.auditLogs(actor) });
        }}
      />

      {/* =================================================================== */}
      {/* CMS MODAL 2: ADD / EDIT PROGRAMME                                   */}
      {/* =================================================================== */}
      {isProgModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl border border-gray-100 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h3 className="font-bold text-gray-900 text-sm">Add Academic Programme</h3>
              <button onClick={() => setIsProgModalOpen(false)} className="text-gray-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProgramme} className="space-y-3">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Target College *</label>
                <select
                  value={selectedCollegeForProg}
                  onChange={(e) => setSelectedCollegeForProg(e.target.value)}
                  className="w-full p-2.5 border border-gray-200 rounded-xl bg-white"
                >
                  {colleges.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Programme Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Master of Management Studies (MMS)"
                  value={progForm.name || ''}
                  onChange={(e) => setProgForm({ ...progForm, name: e.target.value })}
                  className="w-full p-2.5 border border-gray-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Degree Type</label>
                  <select
                    value={progForm.degree_type || 'MMS'}
                    onChange={(e) => setProgForm({ ...progForm, degree_type: e.target.value as any })}
                    className="w-full p-2.5 border border-gray-200 rounded-xl bg-white"
                  >
                    <option value="MMS">MMS</option>
                    <option value="PGDM">PGDM</option>
                    <option value="MBA">MBA</option>
                    <option value="MFM">MFM</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Admission Route</label>
                  <select
                    value={progForm.admission_route || 'CAP'}
                    onChange={(e) => setProgForm({ ...progForm, admission_route: e.target.value as any })}
                    className="w-full p-2.5 border border-gray-200 rounded-xl bg-white"
                  >
                    <option value="CAP">CAP</option>
                    <option value="Non-CAP">Non-CAP (Direct)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Total Fees (INR)</label>
                  <input
                    type="number"
                    placeholder="e.g. 680000"
                    value={progForm.total_fees_inr || ''}
                    onChange={(e) => setProgForm({ ...progForm, total_fees_inr: parseFloat(e.target.value) })}
                    className="w-full p-2.5 border border-gray-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Seats Intake</label>
                  <input
                    type="number"
                    placeholder="120"
                    value={progForm.seats_intake || ''}
                    onChange={(e) => setProgForm({ ...progForm, seats_intake: parseInt(e.target.value) })}
                    className="w-full p-2.5 border border-gray-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsProgModalOpen(false)}
                  className="px-4 py-2 text-gray-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingProg}
                  className="px-5 py-2 bg-ttp-red disabled:opacity-60 text-white font-bold rounded-xl"
                >
                  {isSubmittingProg ? 'Saving Programme...' : 'Save Programme'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* CMS MODAL 3: ADD / EDIT TICKER ANNOUNCEMENT                         */}
      {/* =================================================================== */}
      {isTickerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl border border-gray-100 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h3 className="font-bold text-gray-900 text-sm">Create Ticker Announcement</h3>
              <button onClick={() => setIsTickerModalOpen(false)} className="text-gray-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTicker} className="space-y-3">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Badge Tag</label>
                <input
                  type="text"
                  placeholder="e.g. LIVE UPDATE / CLOSING SOON"
                  value={tickerForm.badge || ''}
                  onChange={(e) => setTickerForm({ ...tickerForm, badge: e.target.value })}
                  className="w-full p-2.5 border border-gray-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Announcement Text *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="e.g. MAH MBA CET 2025 CAP Round 1 cutoff list released..."
                  value={tickerForm.text || ''}
                  onChange={(e) => setTickerForm({ ...tickerForm, text: e.target.value })}
                  className="w-full p-2.5 border border-gray-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Target Link URL</label>
                <input
                  type="text"
                  placeholder="/cap-admissions"
                  value={tickerForm.linkUrl || ''}
                  onChange={(e) => setTickerForm({ ...tickerForm, linkUrl: e.target.value })}
                  className="w-full p-2.5 border border-gray-200 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsTickerModalOpen(false)}
                  className="px-4 py-2 text-gray-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingTicker}
                  className="px-5 py-2 bg-ttp-red disabled:opacity-60 text-white font-bold rounded-xl"
                >
                  {isSubmittingTicker ? 'Publishing...' : 'Publish Ticker'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* CMS MODAL 4: COUNSELOR NOTES QUICK EDIT                             */}
      {/* =================================================================== */}
      {selectedLeadForNote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl border border-gray-100 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h3 className="font-bold text-gray-900 text-sm">
                Counselor Interaction Notes: {selectedLeadForNote.studentName}
              </h3>
              <button onClick={() => setSelectedLeadForNote(null)} className="text-gray-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <textarea
              rows={4}
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="e.g. Called candidate. Interested in Finance specialization, suggested Round 1 preferences..."
              className="w-full p-3 text-xs border border-gray-200 rounded-xl outline-none"
            />

            <div className="flex justify-end gap-2">
              <button
                onClick={() => setSelectedLeadForNote(null)}
                className="px-3 py-1.5 text-xs text-gray-600"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  handleUpdateStatus(selectedLeadForNote.id, selectedLeadForNote.status, noteInput);
                  setSelectedLeadForNote(null);
                }}
                className="px-4 py-2 bg-gray-900 text-white text-xs font-bold rounded-xl"
              >
                Save Notes
              </button>
            </div>
          </div>
        </div>
      )}
      {isCutoffModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden border border-gray-200">
            <div className="px-6 py-4 bg-gray-900 text-white flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm">Add Historical Cutoff</h3>
                <p className="text-[11px] text-gray-300">7-Decimal CAP Round / Entrance Exam Percentile</p>
              </div>
              <button onClick={() => setIsCutoffModalOpen(false)} className="text-gray-400 hover:text-white text-lg font-bold">
                ×
              </button>
            </div>
            <form onSubmit={handleSaveCutoff} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-gray-700 mb-1">College *</label>
                <select
                  value={selectedCollegeForCutoff}
                  onChange={(e) => setSelectedCollegeForCutoff(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white"
                >
                  {colleges.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Entrance Exam *</label>
                  <select
                    value={cutoffForm.entrance_exam || 'MAH MBA CET'}
                    onChange={(e) => setCutoffForm({ ...cutoffForm, entrance_exam: e.target.value as 'MAH MBA CET' | 'CAT' | 'CMAT' | 'XAT' | 'MAT' | 'ATMA' })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white"
                  >
                    <option value="MAH MBA CET">MAH MBA CET</option>
                    <option value="CAT">CAT</option>
                    <option value="CMAT">CMAT</option>
                    <option value="XAT">XAT</option>
                    <option value="MAT">MAT</option>
                    <option value="ATMA">ATMA</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Category *</label>
                  <input
                    type="text"
                    required
                    value={cutoffForm.category || 'OPEN'}
                    onChange={(e) => setCutoffForm({ ...cutoffForm, category: e.target.value })}
                    placeholder="OPEN / OBC / SC / EWS"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">CAP Round</label>
                  <select
                    value={cutoffForm.cap_round ?? 1}
                    onChange={(e) => setCutoffForm({ ...cutoffForm, cap_round: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white"
                  >
                    <option value={1}>Round 1</option>
                    <option value={2}>Round 2</option>
                    <option value={3}>Round 3</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Quota / Candidature</label>
                  <input
                    type="text"
                    value={cutoffForm.candidature_type || 'Maharashtra State'}
                    onChange={(e) => setCutoffForm({ ...cutoffForm, candidature_type: e.target.value })}
                    placeholder="Maharashtra State / All India"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Percentile Cutoff *</label>
                <input
                  type="number"
                  step="0.0000001"
                  min={0}
                  max={100}
                  required
                  value={cutoffForm.percentile_cutoff ?? ''}
                  onChange={(e) => setCutoffForm({ ...cutoffForm, percentile_cutoff: Number(e.target.value) })}
                  placeholder="99.9400000"
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 font-mono"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCutoffModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-gray-300 font-bold text-gray-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-ttp-red text-white font-bold"
                >
                  Save Cutoff
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {isCycleModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden border border-gray-200">
            <div className="px-6 py-4 bg-gray-900 text-white flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm">{cycleForm.id ? 'Edit Application Cycle' : 'Add Application Cycle'}</h3>
                <p className="text-[11px] text-gray-300">Configure admission round dates, fee & status</p>
              </div>
              <button onClick={() => setIsCycleModalOpen(false)} className="text-gray-400 hover:text-white text-lg font-bold">
                ×
              </button>
            </div>
            <form onSubmit={handleSaveCycle} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-gray-700 mb-1">College *</label>
                <select
                  value={selectedCollegeForCycle}
                  onChange={(e) => {
                    const col = colleges.find((c) => c.id === e.target.value);
                    setSelectedCollegeForCycle(e.target.value);
                    setCycleForm({ ...cycleForm, programme_id: col?.programmes[0]?.id || '' });
                  }}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white"
                >
                  {colleges.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Programme *</label>
                <select
                  value={cycleForm.programme_id || ''}
                  onChange={(e) => setCycleForm({ ...cycleForm, programme_id: e.target.value })}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white"
                >
                  {(colleges.find((c) => c.id === selectedCollegeForCycle)?.programmes || []).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.degree_type || p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Academic Year *</label>
                  <input
                    type="text"
                    required
                    value={cycleForm.academic_year || ''}
                    onChange={(e) => setCycleForm({ ...cycleForm, academic_year: e.target.value })}
                    placeholder="2026-2027"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Cycle Name *</label>
                  <input
                    type="text"
                    required
                    value={cycleForm.cycle_name || ''}
                    onChange={(e) => setCycleForm({ ...cycleForm, cycle_name: e.target.value })}
                    placeholder="Regular Round"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Start Date</label>
                  <input
                    type="date"
                    value={cycleForm.start_date || ''}
                    onChange={(e) => setCycleForm({ ...cycleForm, start_date: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Deadline</label>
                  <input
                    type="date"
                    value={cycleForm.deadline || ''}
                    onChange={(e) => setCycleForm({ ...cycleForm, deadline: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Status</label>
                  <select
                    value={cycleForm.status || 'Open'}
                    onChange={(e) => setCycleForm({ ...cycleForm, status: e.target.value as 'Open' | 'Upcoming' | 'Extended' | 'Closed' })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white"
                  >
                    <option value="Open">Open</option>
                    <option value="Extended">Extended</option>
                    <option value="Upcoming">Upcoming</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Application Fee (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={cycleForm.application_fee_inr ?? 2000}
                    onChange={(e) => setCycleForm({ ...cycleForm, application_fee_inr: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Official Apply URL (Optional)</label>
                <input
                  type="url"
                  value={cycleForm.official_apply_url || ''}
                  onChange={(e) => setCycleForm({ ...cycleForm, official_apply_url: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-xl border border-gray-300"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCycleModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-gray-300 font-bold text-gray-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingCycle}
                  className="px-4 py-2 rounded-xl bg-ttp-red text-white font-bold disabled:opacity-50"
                >
                  {isSubmittingCycle ? 'Saving...' : 'Save Cycle'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <ConfirmDialog
        open={Boolean(pendingConfirm)}
        onOpenChange={(open) => !open && setPendingConfirm(null)}
        title={pendingConfirm?.title || ''}
        description={pendingConfirm?.description || ''}
        confirmLabel={pendingConfirm?.confirmLabel || 'Confirm'}
        variant={pendingConfirm?.variant || 'danger'}
        pending={confirmBusy}
        onConfirm={async () => {
          if (!pendingConfirm || confirmBusy) return;
          setConfirmBusy(true);
          try {
            await pendingConfirm.onConfirm();
            setPendingConfirm(null);
          } finally {
            setConfirmBusy(false);
          }
        }}
      />
    </div>
  );
}
