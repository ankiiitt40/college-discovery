'use client';

import React, { useState, useMemo, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  createColumnHelper,
} from '@tanstack/react-table';
import {
  BarChart as RechartsBarChart,
  Bar as RechartsBar,
  XAxis as RechartsXAxis,
  YAxis as RechartsYAxis,
  Tooltip as RechartsTooltip,
  ResponsiveContainer as RechartsResponsiveContainer,
} from 'recharts';
import {
  FileSpreadsheet,
  Download,
  Search,
  CheckCircle2,
  X,
  PlusCircle,
  Loader2,
  Send,
  AlertTriangle,
  Eye,
  Handshake,
  Megaphone,
  BarChart3,
  FileText,
  Lock,
  RefreshCw,
} from 'lucide-react';
import { authFetch } from '@/lib/authFetch';
import { useToast } from '@/components/Toast';
import { CollegeWithDetails } from '@shared/types/database.types';
import {
  AdmissionApplicationRecord,
  ApplicationCampaign,
  AdmissionPartner,
  ApplicationFormTemplate,
  APPLICATION_STATUS_OPTIONS,
  ApplicationWorkflowStatus,
  CampaignCtaLabel,
} from '@shared/types/application.types';
import { ApplicationFormBuilder } from './ApplicationFormBuilder';

const ResponsiveContainer = RechartsResponsiveContainer as any;
const BarChart = RechartsBarChart as any;
const Bar = RechartsBar as any;
const XAxis = RechartsXAxis as any;
const YAxis = RechartsYAxis as any;
const Tooltip = RechartsTooltip as any;

const columnHelper = createColumnHelper<AdmissionApplicationRecord>();

export type AppSubTab = 'crm' | 'builder' | 'campaigns' | 'partners' | 'exports' | 'analytics';

export function AdminApplicationsModule({
  colleges,
  initialSubTab = 'crm',
}: {
  colleges: CollegeWithDetails[];
  initialSubTab?: AppSubTab;
}) {
  const queryClient = useQueryClient();
  const { success, error, warning } = useToast();

  const [subTab, setSubTab] = useState<AppSubTab>(initialSubTab);

  // CRM Filters & Pagination
  const [search, setSearch] = useState('');
  const [collegeFilter, setCollegeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sharingFilter, setSharingFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});

  // Detail Modal
  const [detailAppId, setDetailAppId] = useState<string | null>(null);
  const [noteInput, setNoteInput] = useState('');

  // Campaign Modal
  const [showCampModal, setShowCampModal] = useState(false);
  const [campForm, setCampForm] = useState<Partial<ApplicationCampaign>>({
    academic_year: '2026-2027',
    cta_label: 'Apply Now',
    status: 'active',
    require_login: false,
  });
  const isSavingCampRef = useRef(false);
  const [isSavingCamp, setIsSavingCamp] = useState(false);

  // Partner Modal
  const [showPartnerModal, setShowPartnerModal] = useState(false);
  const [partnerForm, setPartnerForm] = useState<Partial<AdmissionPartner>>({
    organization_type: 'College',
    status: 'active',
    allowed_export_fields: [
      'application_ref',
      'applicant_name',
      'applicant_email',
      'applicant_phone_e164',
      'entrance_exam',
      'entrance_percentile',
      'answers_json',
      'created_at',
    ],
  });
  const isSavingPartnerRef = useRef(false);
  const [isSavingPartner, setIsSavingPartner] = useState(false);

  // Export Centre State
  const [exportPartnerId, setExportPartnerId] = useState('');
  const [exportCampaignId, setExportCampaignId] = useState('');
  const [exportFormat, setExportFormat] = useState<'xlsx' | 'csv'>('xlsx');
  const [excludeShared, setExcludeShared] = useState(true);
  const [exportFields, setExportFields] = useState<string[]>([
    'application_ref',
    'applicant_name',
    'applicant_email',
    'applicant_phone_e164',
    'college_name',
    'programme_name',
    'entrance_exam',
    'entrance_percentile',
    'created_at',
  ]);
  const [isExporting, setIsExporting] = useState(false);

  // Queries
  const { data: appsRes, isLoading: appsLoading, isError: appsError, refetch: refetchApps } = useQuery({
    queryKey: ['admin-applications', collegeFilter, statusFilter, sharingFilter, search, page],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (collegeFilter) params.set('collegeId', collegeFilter);
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      if (sharingFilter !== 'ALL') params.set('sharingStatus', sharingFilter);
      if (search) params.set('search', search);
      params.set('page', String(page));
      params.set('limit', '20');
      const res = await authFetch(`/api/admin/applications?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to load applications');
      return res.json();
    },
    staleTime: 60 * 1000,
  });

  const { data: formsRes, refetch: refetchForms } = useQuery({
    queryKey: ['admin-form-templates'],
    queryFn: async () => {
      const res = await authFetch('/api/admin/forms');
      return res.json();
    },
    staleTime: 2 * 60 * 1000,
  });

  const { data: campaignsRes, refetch: refetchCampaigns } = useQuery({
    queryKey: ['admin-campaigns'],
    queryFn: async () => {
      const res = await authFetch('/api/admin/campaigns');
      return res.json();
    },
    staleTime: 60 * 1000,
  });

  const { data: partnersRes, refetch: refetchPartners } = useQuery({
    queryKey: ['admin-partners'],
    queryFn: async () => {
      const res = await authFetch('/api/admin/partners');
      return res.json();
    },
    staleTime: 2 * 60 * 1000,
  });

  const { data: exportsRes, refetch: refetchExports } = useQuery({
    queryKey: ['admin-exports'],
    queryFn: async () => {
      const res = await authFetch('/api/admin/applications/export');
      return res.json();
    },
    enabled: subTab === 'exports',
  });

  const { data: analyticsRes } = useQuery({
    queryKey: ['admin-app-analytics'],
    queryFn: async () => {
      const res = await authFetch('/api/admin/applications?analytics=true');
      return res.json();
    },
    enabled: subTab === 'analytics',
  });

  const { data: appDetailRes, refetch: refetchDetail } = useQuery({
    queryKey: ['admin-application-detail', detailAppId],
    queryFn: async () => {
      const res = await authFetch(`/api/admin/applications?id=${encodeURIComponent(detailAppId!)}`);
      return res.json();
    },
    enabled: !!detailAppId,
  });

  const statusMutation = useMutation({
    mutationFn: async (vars: { applicationId: string; status: ApplicationWorkflowStatus; note?: string }) => {
      const res = await authFetch('/api/admin/applications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'update_status', ...vars }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Status update failed');
      return data;
    },
    onSuccess: () => {
      success('Application status updated');
      queryClient.invalidateQueries({ queryKey: ['admin-applications'] });
      if (detailAppId) refetchDetail();
    },
    onError: (e: any) => error(e.message),
  });

  const applications: AdmissionApplicationRecord[] = appsRes?.applications || [];
  const summaryStats = appsRes?.summaryStats || { total: 0, newToday: 0, qualified: 0, shared: 0, admitted: 0 };
  const templates: ApplicationFormTemplate[] = formsRes?.templates || [];
  const campaigns: ApplicationCampaign[] = campaignsRes?.campaigns || [];
  const partners: AdmissionPartner[] = partnersRes?.partners || [];
  const exportsList = exportsRes?.exports || [];
  const migrationRequired = appsRes?.migrationRequired || formsRes?.migrationRequired;

  // TanStack Table Columns
  const columns = useMemo(
    () => [
      columnHelper.display({
        id: 'select',
        header: () => (
          <input
            type="checkbox"
            checked={applications.length > 0 && applications.every((a) => selectedIds[a.id])}
            onChange={(e) => {
              const checked = e.target.checked;
              const next: Record<string, boolean> = {};
              applications.forEach((a) => (next[a.id] = checked));
              setSelectedIds(next);
            }}
          />
        ),
        cell: (info) => (
          <input
            type="checkbox"
            checked={!!selectedIds[info.row.original.id]}
            onChange={(e) =>
              setSelectedIds((prev) => ({ ...prev, [info.row.original.id]: e.target.checked }))
            }
          />
        ),
      }),
      columnHelper.accessor('application_ref', {
        header: 'Ref ID',
        cell: (info) => (
          <span className="font-mono font-bold text-[#123C35] text-[11px]">{info.getValue()}</span>
        ),
      }),
      columnHelper.accessor('applicant_name', {
        header: 'Student',
        cell: (info) => (
          <div>
            <p className="font-bold text-gray-900">{info.getValue()}</p>
            <p className="text-[10px] text-gray-500">{info.row.original.applicant_phone_e164}</p>
          </div>
        ),
      }),
      columnHelper.accessor('college_name', {
        header: 'College & Programme',
        cell: (info) => (
          <div>
            <p className="font-semibold text-gray-900 max-w-[200px] truncate">{info.getValue()}</p>
            <p className="text-[10px] text-gray-500">{info.row.original.degree_type}</p>
          </div>
        ),
      }),
      columnHelper.accessor('entrance_percentile', {
        header: 'Score',
        cell: (info) => {
          const val = info.getValue();
          return (
            <div className="text-[11px]">
              <span className="font-bold text-gray-800">{val ? `${val}%` : '—'}</span>
              {info.row.original.entrance_exam && (
                <span className="block text-[9px] text-gray-400">{info.row.original.entrance_exam}</span>
              )}
            </div>
          );
        },
      }),
      columnHelper.accessor('status', {
        header: 'Status',
        cell: (info) => (
          <select
            value={info.getValue()}
            onChange={(e) =>
              statusMutation.mutate({
                applicationId: info.row.original.id,
                status: e.target.value as ApplicationWorkflowStatus,
              })
            }
            className="text-[11px] font-bold px-2 py-1 rounded-lg border border-gray-200 bg-white"
          >
            {APPLICATION_STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        ),
      }),
      columnHelper.accessor('sharing_status', {
        header: 'Partner Share',
        cell: (info) => {
          const st = info.getValue();
          return (
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                st === 'Shared'
                  ? 'bg-emerald-100 text-emerald-800'
                  : st === 'Exported'
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-gray-100 text-gray-600'
              }`}
            >
              {st}
            </span>
          );
        },
      }),
      columnHelper.display({
        id: 'actions',
        header: 'Action',
        cell: (info) => (
          <button
            type="button"
            onClick={() => setDetailAppId(info.row.original.id)}
            className="px-2.5 py-1 rounded-lg bg-[#FAF8F5] hover:bg-[#E4EDE6] border border-[#E2DDD2] text-[11px] font-bold text-[#123C35] inline-flex items-center gap-1"
          >
            <Eye className="w-3 h-3" />
            <span>View</span>
          </button>
        ),
      }),
    ],
    [applications, selectedIds]
  );

  const table = useReactTable({
    data: applications,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  const handleSaveCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingCampRef.current) return;
    isSavingCampRef.current = true;
    setIsSavingCamp(true);

    try {
      const res = await authFetch('/api/admin/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...campForm,
          idempotencyKey: `camp_${campForm.college_id}_${campForm.programme_id}_${Date.now()}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        error(data.error || 'Failed to save campaign.');
        return;
      }
      success('Campaign saved & activated!');
      setShowCampModal(false);
      refetchCampaigns();
    } catch (err: any) {
      error(err.message || 'Network error saving campaign.');
    } finally {
      isSavingCampRef.current = false;
      setIsSavingCamp(false);
    }
  };

  const handleSavePartner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingPartnerRef.current) return;
    isSavingPartnerRef.current = true;
    setIsSavingPartner(true);

    try {
      const res = await authFetch('/api/admin/partners', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...partnerForm,
          idempotencyKey: `partner_${partnerForm.email}_${Date.now()}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        error(data.error || 'Failed to save partner.');
        return;
      }
      success('Admission Partner saved!');
      setShowPartnerModal(false);
      refetchPartners();
    } catch (err: any) {
      error(err.message);
    } finally {
      isSavingPartnerRef.current = false;
      setIsSavingPartner(false);
    }
  };

  const handleDownloadExport = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const chosenAppIds = Object.keys(selectedIds).filter((id) => selectedIds[id]);
      const res = await authFetch('/api/admin/applications/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          partnerId: exportPartnerId || null,
          campaignId: exportCampaignId || null,
          applicationIds: chosenAppIds.length > 0 ? chosenAppIds : undefined,
          format: exportFormat,
          selectedFields: exportFields,
          excludeAlreadyShared: excludeShared,
          requirePartnerConsent: true,
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        error(errData.error || 'Export generation failed.');
        return;
      }

      const count = res.headers.get('X-Export-Count') || '0';
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const disposition = res.headers.get('Content-Disposition');
      const match = disposition?.match(/filename="(.+)"/);
      a.download = match?.[1] || `TTP_Export.${exportFormat}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      success(`Exported ${count} consented applications (${exportFormat.toUpperCase()})`);
      refetchExports();
      refetchApps();
    } catch (err: any) {
      error(err.message || 'Export failed.');
    } finally {
      setIsExporting(false);
    }
  };

  const selectedCollegeObj = colleges.find((c) => c.id === campForm.college_id) || colleges[0];

  return (
    <div className="space-y-6">
      {migrationRequired && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <strong>Database Migration Pending:</strong> Run{' '}
            <code className="font-mono bg-amber-100 px-1.5 py-0.5 rounded">
              backend/supabase/migrations/0006_dynamic_applications_and_crm.sql
            </code>{' '}
            in your Supabase SQL Editor to persist live applications, dynamic forms, campaigns, partners & exports.
          </div>
        </div>
      )}

      {/* Sub-navigation Pills */}
      <div className="flex flex-wrap items-center gap-2 bg-white p-2 rounded-2xl border border-gray-200">
        {[
          { id: 'crm', label: `All Applications (${summaryStats.total})`, icon: FileText },
          { id: 'builder', label: 'Form Builder', icon: FileSpreadsheet },
          { id: 'campaigns', label: `Campaigns (${campaigns.length})`, icon: Megaphone },
          { id: 'partners', label: `Partners (${partners.length})`, icon: Handshake },
          { id: 'exports', label: 'Export Centre', icon: Download },
          { id: 'analytics', label: 'Funnel Analytics', icon: BarChart3 },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id as AppSubTab)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                subTab === tab.id
                  ? 'bg-[#123C35] text-white shadow-xs'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* =================================================================== */}
      {/* TAB 1: ALL APPLICATIONS CRM (TanStack Table)                        */}
      {/* =================================================================== */}
      {subTab === 'crm' && (
        <div className="space-y-4">
          {/* KPI Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            <div className="bg-white p-4 rounded-2xl border border-gray-200">
              <span className="text-gray-500 font-semibold block">Total Applications</span>
              <span className="text-2xl font-black text-gray-900 mt-1 block">{summaryStats.total}</span>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-gray-200">
              <span className="text-gray-500 font-semibold block">New Today</span>
              <span className="text-2xl font-black text-emerald-700 mt-1 block">{summaryStats.newToday}</span>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-gray-200">
              <span className="text-gray-500 font-semibold block">Qualified</span>
              <span className="text-2xl font-black text-blue-700 mt-1 block">{summaryStats.qualified}</span>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-gray-200">
              <span className="text-gray-500 font-semibold block">Shared w/ Partner</span>
              <span className="text-2xl font-black text-purple-700 mt-1 block">{summaryStats.shared}</span>
            </div>
            <div className="bg-[#123C35] text-white p-4 rounded-2xl">
              <span className="text-[#D9F36D] font-bold block">Admitted</span>
              <span className="text-2xl font-black mt-1 block">{summaryStats.admitted}</span>
            </div>
          </div>

          {/* Filters & Actions */}
          <div className="bg-white rounded-3xl border border-gray-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5 flex-1">
                <div className="relative min-w-[200px]">
                  <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Search Ref ID, name, phone..."
                    className="pl-8 pr-3 py-2 text-xs border border-gray-200 rounded-xl w-full"
                  />
                </div>

                <select
                  value={collegeFilter}
                  onChange={(e) => {
                    setCollegeFilter(e.target.value);
                    setPage(1);
                  }}
                  className="px-3 py-2 text-xs border border-gray-200 rounded-xl bg-white"
                >
                  <option value="">All Colleges</option>
                  {colleges.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.short_code || c.name}
                    </option>
                  ))}
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  className="px-3 py-2 text-xs border border-gray-200 rounded-xl bg-white"
                >
                  <option value="ALL">All Statuses</option>
                  {APPLICATION_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => refetchApps()}
                  className="px-3 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 flex items-center gap-1"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('exports')}
                  className="px-4 py-2 rounded-xl bg-[#123C35] text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5 text-[#D9F36D]" />
                  <span>Export Selected</span>
                </button>
              </div>
            </div>

            {appsLoading ? (
              <div className="py-12 text-center text-xs text-gray-400 flex flex-col items-center gap-2">
                <Loader2 className="w-5 h-5 animate-spin text-[#123C35]" />
                <span>Loading applications CRM...</span>
              </div>
            ) : appsError ? (
              <div className="py-10 text-center text-xs text-red-600 space-y-2">
                <p className="font-bold">Failed to retrieve applications from database.</p>
                <button onClick={() => refetchApps()} className="underline font-bold">
                  Retry
                </button>
              </div>
            ) : applications.length === 0 ? (
              <div className="py-10 text-center text-xs text-gray-400">
                No student applications match the current filters.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    {table.getHeaderGroups().map((hg) => (
                      <tr key={hg.id} className="border-b border-gray-200 text-gray-400 uppercase text-[10px]">
                        {hg.headers.map((header) => (
                          <th key={header.id} className="py-2.5 px-3 font-bold">
                            {header.isPlaceholder
                              ? null
                              : flexRender(header.column.columnDef.header, header.getContext())}
                          </th>
                        ))}
                      </tr>
                    ))}
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {table.getRowModel().rows.map((row) => (
                      <tr key={row.id} className="hover:bg-gray-50">
                        {row.getVisibleCells().map((cell) => (
                          <td key={cell.id} className="py-3 px-3">
                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 2: DYNAMIC FORM BUILDER                                         */}
      {/* =================================================================== */}
      {subTab === 'builder' && (
        <ApplicationFormBuilder templates={templates} onSaved={() => refetchForms()} />
      )}

      {/* =================================================================== */}
      {/* TAB 3: ADMISSION CAMPAIGNS                                          */}
      {/* =================================================================== */}
      {subTab === 'campaigns' && (
        <div className="bg-white rounded-3xl border border-gray-200 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-gray-900">Application Campaigns</h3>
              <p className="text-xs text-gray-500">
                Configure programme-specific Apply CTAs, reusable form templates, partners & active dates.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setCampForm({
                  name: '',
                  college_id: colleges[0]?.id || '',
                  programme_id: colleges[0]?.programmes?.[0]?.id || '',
                  academic_year: '2026-2027',
                  form_template_id: templates[0]?.id || '',
                  cta_label: 'Apply via TTP',
                  status: 'active',
                });
                setShowCampModal(true);
              }}
              className="px-4 py-2 rounded-xl bg-[#123C35] text-white text-xs font-bold flex items-center gap-1.5"
            >
              <PlusCircle className="w-3.5 h-3.5 text-[#D9F36D]" />
              <span>+ New Campaign</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-200 text-gray-400 uppercase text-[10px]">
                  <th className="py-2.5 px-3">Campaign</th>
                  <th className="py-2.5 px-3">College & Programme</th>
                  <th className="py-2.5 px-3">Form Template</th>
                  <th className="py-2.5 px-3">CTA Button</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Edit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {campaigns.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-gray-400">
                      No custom campaigns created yet. Click &quot;+ New Campaign&quot; to attach a form to any programme.
                    </td>
                  </tr>
                ) : (
                  campaigns.map((c) => (
                    <tr key={c.id} className="hover:bg-gray-50">
                      <td className="py-3 px-3 font-bold text-gray-900">{c.name}</td>
                      <td className="py-3 px-3">
                        <span className="font-semibold block">{c.college_name}</span>
                        <span className="text-[10px] text-gray-500">{c.degree_type} ({c.admission_route})</span>
                      </td>
                      <td className="py-3 px-3 text-gray-600">{c.form_template?.name || 'Standard'}</td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded bg-[#D9F36D] text-[#123C35] font-extrabold text-[10px]">
                          {c.cta_label}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            c.status === 'active'
                              ? 'bg-emerald-100 text-emerald-800'
                              : c.status === 'closed'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {c.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setCampForm(c);
                            setShowCampModal(true);
                          }}
                          className="text-xs font-bold text-[#123C35] underline"
                        >
                          Configure
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 4: PARTNER DIRECTORY                                            */}
      {/* =================================================================== */}
      {subTab === 'partners' && (
        <div className="bg-white rounded-3xl border border-gray-200 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-gray-900">Admission Partners & Authorized Recipients</h3>
              <p className="text-xs text-gray-500">
                Manage college admission offices & partner agencies with explicit field export whitelists.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setPartnerForm({
                  organization_type: 'College',
                  status: 'active',
                  allowed_export_fields: [
                    'application_ref',
                    'applicant_name',
                    'applicant_email',
                    'applicant_phone_e164',
                    'entrance_exam',
                    'entrance_percentile',
                    'created_at',
                  ],
                });
                setShowPartnerModal(true);
              }}
              className="px-4 py-2 rounded-xl bg-[#123C35] text-white text-xs font-bold flex items-center gap-1.5"
            >
              <PlusCircle className="w-3.5 h-3.5 text-[#D9F36D]" />
              <span>+ Add Partner</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {partners.length === 0 ? (
              <p className="col-span-2 py-8 text-center text-xs text-gray-400">
                No admission partners registered yet.
              </p>
            ) : (
              partners.map((p) => (
                <div key={p.id} className="p-4 rounded-2xl border border-gray-200 bg-[#FAF8F5] space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-gray-900 text-sm">{p.name}</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold uppercase">
                      {p.status}
                    </span>
                  </div>
                  <p className="text-gray-600">
                    {p.organization_type} • Contact: <strong>{p.contact_person}</strong> ({p.email})
                  </p>
                  <p className="text-[11px] text-gray-500">
                    Permitted Export Fields: {(p.allowed_export_fields || []).join(', ')}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 5: EXPORT CENTRE & AUDIT HISTORY                                */}
      {/* =================================================================== */}
      {subTab === 'exports' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-white rounded-3xl border border-gray-200 p-6 space-y-4 text-xs">
            <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <Download className="w-4 h-4 text-[#123C35]" />
              <span>Generate Controlled Export</span>
            </h3>

            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-start gap-2">
              <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>
                Only records with explicit <strong>Partner Sharing Consent</strong> are included. Internal counselor notes are automatically excluded.
              </span>
            </div>

            <div>
              <label className="block font-bold text-gray-700 mb-1">Recipient Partner (Optional Filter)</label>
              <select
                value={exportPartnerId}
                onChange={(e) => setExportPartnerId(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-xl bg-white"
              >
                <option value="">Internal TTP Authorized Export</option>
                {partners.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.organization_type})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-gray-700 mb-1">Campaign Filter</label>
              <select
                value={exportCampaignId}
                onChange={(e) => setExportCampaignId(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-xl bg-white"
              >
                <option value="">All Campaigns</option>
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-gray-700 mb-1">Format</label>
              <div className="flex gap-2">
                {(['xlsx', 'csv'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setExportFormat(fmt)}
                    className={`flex-1 py-2 rounded-xl font-bold uppercase border ${
                      exportFormat === fmt
                        ? 'bg-[#123C35] text-white border-[#123C35]'
                        : 'bg-[#FAF8F5] text-gray-700 border-gray-200'
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2 font-semibold text-gray-800 cursor-pointer">
              <input
                type="checkbox"
                checked={excludeShared}
                onChange={(e) => setExcludeShared(e.target.checked)}
              />
              <span>Exclude applications already confirmed as Shared</span>
            </label>

            <button
              type="button"
              disabled={isExporting}
              onClick={handleDownloadExport}
              className="w-full py-3 rounded-xl bg-[#D9F36D] hover:bg-[#c8e458] text-[#123C35] font-extrabold flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
            >
              {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              <span>{isExporting ? 'Generating Export...' : `Download ${exportFormat.toUpperCase()} File`}</span>
            </button>
          </div>

          <div className="lg:col-span-7 bg-white rounded-3xl border border-gray-200 p-6 space-y-4 text-xs">
            <h3 className="text-base font-bold text-gray-900">Export & Partner Sharing History</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 text-gray-400 uppercase text-[10px]">
                    <th className="py-2 px-2">Export ID</th>
                    <th className="py-2 px-2">Recipient</th>
                    <th className="py-2 px-2">Records</th>
                    <th className="py-2 px-2">Status</th>
                    <th className="py-2 px-2 text-right">Confirm Sharing</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {exportsList.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-gray-400">
                        No exports generated yet.
                      </td>
                    </tr>
                  ) : (
                    exportsList.map((exp: any) => (
                      <tr key={exp.id}>
                        <td className="py-2.5 px-2 font-mono font-bold text-[#123C35]">{exp.export_ref}</td>
                        <td className="py-2.5 px-2">{exp.partner_name}</td>
                        <td className="py-2.5 px-2 font-bold">{exp.record_count} ({exp.export_format})</td>
                        <td className="py-2.5 px-2">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              exp.sharing_status === 'Shared'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {exp.sharing_status}
                          </span>
                        </td>
                        <td className="py-2.5 px-2 text-right">
                          {exp.sharing_status !== 'Shared' ? (
                            <button
                              type="button"
                              onClick={async () => {
                                await authFetch('/api/admin/applications/export', {
                                  method: 'PATCH',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ exportId: exp.id }),
                                });
                                success(`Marked ${exp.export_ref} as Shared with Partner`);
                                refetchExports();
                                refetchApps();
                              }}
                              className="px-2.5 py-1 rounded-lg bg-[#123C35] text-white text-[10px] font-bold"
                            >
                              Mark Delivered
                            </button>
                          ) : (
                            <span className="text-[10px] text-emerald-700 font-bold">Confirmed ✓</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 6: FUNNEL ANALYTICS                                             */}
      {/* =================================================================== */}
      {subTab === 'analytics' && (
        <div className="bg-white rounded-3xl border border-gray-200 p-6 space-y-4">
          <div>
            <h3 className="text-base font-bold text-gray-900">Application Conversion Funnel</h3>
            <p className="text-xs text-gray-500">Live verified events & application workflow stages.</p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analyticsRes?.funnel || []}>
                <XAxis dataKey="stage" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#123C35" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL: APPLICATION DETAIL VIEW                                      */}
      {/* =================================================================== */}
      {detailAppId && appDetailRes?.application && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl border border-gray-200 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <span className="font-mono font-bold text-[#123C35]">{appDetailRes.application.application_ref}</span>
                <h3 className="text-lg font-extrabold text-gray-900">{appDetailRes.application.applicant_name}</h3>
              </div>
              <button onClick={() => setDetailAppId(null)} className="p-1.5 rounded-lg hover:bg-gray-100">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-[#FAF8F5] border border-[#E2DDD2]">
              <div>
                <span className="text-gray-500 block">Email & Phone</span>
                <strong>{appDetailRes.application.applicant_email}</strong>
                <p>{appDetailRes.application.applicant_phone_e164}</p>
              </div>
              <div>
                <span className="text-gray-500 block">Target Programme</span>
                <strong>{appDetailRes.application.colleges?.name}</strong>
                <p>{appDetailRes.application.programmes?.name}</p>
              </div>
            </div>

            <div>
              <h4 className="font-bold text-gray-900 mb-2">Submitted Dynamic Form Answers</h4>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(appDetailRes.application.answers_json || {}).map(([k, v]) => (
                  <div key={k} className="p-2.5 rounded-xl bg-gray-50 border border-gray-100">
                    <span className="text-[10px] uppercase text-gray-400 block">{k.replace(/_/g, ' ')}</span>
                    <span className="font-bold text-gray-900">{String(v)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Internal Counselor Notes (Admin-Only) */}
            <div className="space-y-2 pt-2 border-t border-gray-100">
              <h4 className="font-bold text-gray-900">Internal Counselor Notes (Hidden from Students)</h4>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Add internal review note..."
                  className="flex-1 px-3 py-2 border border-gray-200 rounded-xl"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!noteInput.trim()) return;
                    await authFetch('/api/admin/applications', {
                      method: 'PATCH',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ action: 'add_note', applicationId: detailAppId, note: noteInput }),
                    });
                    setNoteInput('');
                    success('Internal note added');
                    refetchDetail();
                  }}
                  className="px-4 py-2 rounded-xl bg-[#123C35] text-white font-bold"
                >
                  Save Note
                </button>
              </div>
              <div className="space-y-1.5 max-h-32 overflow-y-auto">
                {(appDetailRes.notes || []).map((n: any) => (
                  <div key={n.id} className="p-2 rounded-lg bg-amber-50/50 border border-amber-100">
                    <span className="font-bold">{n.author_name}:</span> {n.note}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL: CREATE / EDIT CAMPAIGN                                       */}
      {/* =================================================================== */}
      {showCampModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h3 className="font-bold text-sm text-gray-900">Configure Application Campaign</h3>
              <button onClick={() => setShowCampModal(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveCampaign} className="space-y-3">
              <div>
                <label className="block font-bold mb-1">Campaign Name *</label>
                <input
                  required
                  value={campForm.name || ''}
                  onChange={(e) => setCampForm({ ...campForm, name: e.target.value })}
                  placeholder="e.g. Welingkar PGDM Admissions 2027"
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">College *</label>
                <select
                  value={campForm.college_id || ''}
                  onChange={(e) => {
                    const col = colleges.find((c) => c.id === e.target.value);
                    setCampForm({
                      ...campForm,
                      college_id: e.target.value,
                      programme_id: col?.programmes?.[0]?.id || '',
                    });
                  }}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl bg-white"
                >
                  {colleges.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">Programme *</label>
                <select
                  value={campForm.programme_id || ''}
                  onChange={(e) => setCampForm({ ...campForm, programme_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl bg-white"
                >
                  {(selectedCollegeObj?.programmes || []).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.degree_type} — {p.name} ({p.admission_route})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">Form Template *</label>
                <select
                  value={campForm.form_template_id || ''}
                  onChange={(e) => setCampForm({ ...campForm, form_template_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl bg-white"
                >
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold mb-1">CTA Label</label>
                  <select
                    value={campForm.cta_label || 'Apply Now'}
                    onChange={(e) => setCampForm({ ...campForm, cta_label: e.target.value as CampaignCtaLabel })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl bg-white"
                  >
                    {['Apply Now', 'Apply via TTP', 'Get Admission Assistance', 'Visit Official Website', 'View CAP Process', 'Notify Me', 'Applications Closed'].map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">Campaign Status</label>
                  <select
                    value={campForm.status || 'active'}
                    onChange={(e) => setCampForm({ ...campForm, status: e.target.value as any })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl bg-white"
                  >
                    <option value="active">Active</option>
                    <option value="draft">Draft</option>
                    <option value="paused">Paused</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowCampModal(false)} className="px-4 py-2 text-gray-600">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingCamp}
                  className="px-5 py-2 rounded-xl bg-[#123C35] text-white font-bold disabled:opacity-60"
                >
                  {isSavingCamp ? 'Saving...' : 'Save Campaign'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL: ADD ADMISSION PARTNER                                        */}
      {/* =================================================================== */}
      {showPartnerModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h3 className="font-bold text-sm text-gray-900">Add Admission Partner</h3>
              <button onClick={() => setShowPartnerModal(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSavePartner} className="space-y-3">
              <div>
                <label className="block font-bold mb-1">Organization Name *</label>
                <input
                  required
                  value={partnerForm.name || ''}
                  onChange={(e) => setPartnerForm({ ...partnerForm, name: e.target.value })}
                  placeholder="e.g. WeSchool Admissions Cell"
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Authorized Contact Person *</label>
                <input
                  required
                  value={partnerForm.contact_person || ''}
                  onChange={(e) => setPartnerForm({ ...partnerForm, contact_person: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Business Email *</label>
                <input
                  required
                  type="email"
                  value={partnerForm.email || ''}
                  onChange={(e) => setPartnerForm({ ...partnerForm, email: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowPartnerModal(false)} className="px-4 py-2 text-gray-600">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingPartner}
                  className="px-5 py-2 rounded-xl bg-[#123C35] text-white font-bold disabled:opacity-60"
                >
                  {isSavingPartner ? 'Saving...' : 'Save Partner'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
