'use client';

import React, { useState, useEffect, useRef } from 'react';
import { authFetch } from '@/lib/authFetch';
import { useToast } from '@/components/Toast';
import { CollegeWithDetails, Programme } from '@shared/types/database.types';
import {
  X,
  Save,
  Upload,
  Image as ImageIcon,
  Building2,
  GraduationCap,
  BarChart3,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Plus,
} from 'lucide-react';

type EditorTab = 'basic' | 'media' | 'programmes' | 'data' | 'editorial';

interface UnifiedCollegeEditorModalProps {
  open: boolean;
  initialCollege: Partial<CollegeWithDetails> | null;
  idempotencyKey: string;
  onClose: () => void;
  onSaved: (savedCollege: CollegeWithDetails) => void;
  onInvalidate: () => void;
}

export function UnifiedCollegeEditorModal({
  open,
  initialCollege,
  idempotencyKey,
  onClose,
  onSaved,
  onInvalidate,
}: UnifiedCollegeEditorModalProps) {
  const { success, error, warning } = useToast();
  const [activeTab, setActiveTab] = useState<EditorTab>('basic');
  const [college, setCollege] = useState<Partial<CollegeWithDetails>>({});
  const [isDirty, setIsDirty] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const saveLockRef = useRef(false);
  const [uploadingField, setUploadingField] = useState<'logo_url' | 'banner_url' | null>(null);

  // Programme inline form
  const [progForm, setProgForm] = useState<Partial<Programme>>({
    degree_type: 'MMS',
    admission_route: 'CAP',
  });
  const [savingProg, setSavingProg] = useState(false);
  const progLockRef = useRef(false);

  // Quick Campaign inline form
  const [campProgId, setCampProgId] = useState('');
  const [campFormId, setCampFormId] = useState('');
  const [campCta, setCampCta] = useState('Apply Now');
  const [campEndDate, setCampEndDate] = useState('');
  const [campStatus, setCampStatus] = useState<'active' | 'paused' | 'closed'>('active');
  const [formTemplates, setFormTemplates] = useState<any[]>([]);
  const [savingCamp, setSavingCamp] = useState(false);

  // Cutoff inline form
  const [cutoffProgId, setCutoffProgId] = useState('');
  const [cutoffExam, setCutoffExam] = useState('MAH MBA CET');
  const [cutoffYear, setCutoffYear] = useState(2025);
  const [cutoffRound, setCutoffRound] = useState(1);
  const [cutoffCategory, setCutoffCategory] = useState('OPEN');
  const [cutoffPercentile, setCutoffPercentile] = useState('');
  const [savingCutoff, setSavingCutoff] = useState(false);

  // Editorial strengths/considerations text
  const [strengthsText, setStrengthsText] = useState('');
  const [considerationsText, setConsiderationsText] = useState('');

  useEffect(() => {
    if (open && initialCollege) {
      setCollege(initialCollege);
      setActiveTab('basic');
      setIsDirty(false);
      setStrengthsText((initialCollege.ttp_take_strengths || []).join('\n'));
      setConsiderationsText((initialCollege.ttp_take_considerations || []).join('\n'));
      const firstProgId = initialCollege.programmes?.[0]?.id || '';
      setCampProgId(firstProgId);
      setCutoffProgId(firstProgId);
    }
  }, [open, initialCollege]);

  // Lazy-load published form templates only when Programmes tab is opened
  useEffect(() => {
    if (open && activeTab === 'programmes' && formTemplates.length === 0) {
      authFetch('/api/admin/forms')
        .then((r) => (r.ok ? r.json() : { templates: [] }))
        .then((d) => setFormTemplates(d.templates || []))
        .catch(() => {});
    }
  }, [open, activeTab, formTemplates.length]);

  if (!open) return null;

  const isPersisted = Boolean(college.id);

  const updateField = (key: keyof CollegeWithDetails, value: any) => {
    setCollege((prev) => ({ ...prev, [key]: value }));
    setIsDirty(true);
  };

  const handleSaveCollege = async (overrideStatus?: 'draft' | 'published') => {
    if (!college.name?.trim()) {
      warning('College Name is required.');
      setActiveTab('basic');
      return;
    }
    if (saveLockRef.current || isSaving) return;

    saveLockRef.current = true;
    setIsSaving(true);
    try {
      const payload = {
        ...college,
        status: overrideStatus ?? college.status ?? 'published',
        ttp_take_strengths: strengthsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        ttp_take_considerations: considerationsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        idempotencyKey,
      };

      const res = await authFetch('/api/admin/colleges', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Idempotency-Key': idempotencyKey,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        error(data.error || 'Failed to save college');
        return;
      }

      const savedRow = data.college as CollegeWithDetails;
      setCollege((prev) => ({ ...prev, ...savedRow }));
      setIsDirty(false);
      success(`College "${savedRow.name}" saved (${savedRow.status})`);
      onSaved(savedRow);
      onInvalidate();
    } catch (err: any) {
      error(err.message || 'Network error while saving college');
    } finally {
      saveLockRef.current = false;
      setIsSaving(false);
    }
  };

  const handleImageUpload = async (field: 'logo_url' | 'banner_url', file: File) => {
    setUploadingField(field);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('category', field === 'logo_url' ? 'logo' : 'banner');
      const res = await authFetch('/api/admin/media', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) {
        error(data.error || 'Image upload failed');
        return;
      }
      updateField(field, data.url);
      success('Image uploaded & optimized');
    } catch (err: any) {
      error(err.message || 'Upload failed');
    } finally {
      setUploadingField(null);
    }
  };

  const handleAddProgramme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!college.id) {
      warning('Please save Basic Information first so this college has a database ID.');
      setActiveTab('basic');
      return;
    }
    if (!progForm.name?.trim() || progLockRef.current || savingProg) return;
    progLockRef.current = true;
    setSavingProg(true);
    try {
      const res = await authFetch('/api/admin/entities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_programme',
          collegeId: college.id,
          data: progForm,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        error(data.error || 'Failed to add programme');
        return;
      }
      success('Programme added');
      setProgForm({ degree_type: 'MMS', admission_route: 'CAP' });
      if (data.programme) {
        setCollege((prev) => ({
          ...prev,
          programmes: [...(prev.programmes || []), data.programme],
        }));
      }
      onInvalidate();
    } catch (err: any) {
      error(err.message || 'Failed to add programme');
    } finally {
      progLockRef.current = false;
      setSavingProg(false);
    }
  };

  const handleQuickCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!college.id || !campProgId || !campFormId) {
      warning('Select a programme and a published form template.');
      return;
    }
    setSavingCamp(true);
    try {
      const res = await authFetch('/api/admin/campaigns', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Idempotency-Key': `qcamp_${college.id}_${campProgId}_${campFormId}`,
        },
        body: JSON.stringify({
          name: `${college.short_code || college.name} Admissions`,
          college_id: college.id,
          programme_id: campProgId,
          form_template_id: campFormId,
          cta_label: campCta || 'Apply Now',
          end_at: campEndDate ? new Date(campEndDate).toISOString() : null,
          status: campStatus,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        error(data.error || 'Failed to save campaign');
        return;
      }
      success('Application campaign saved & linked!');
      onInvalidate();
    } catch (err: any) {
      error(err.message || 'Failed to save campaign');
    } finally {
      setSavingCamp(false);
    }
  };

  const handleAddCutoff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!college.id || !cutoffProgId || !cutoffPercentile) {
      warning('Select a programme and enter a valid CET percentile.');
      return;
    }
    setSavingCutoff(true);
    try {
      const res = await authFetch('/api/admin/entities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_cutoff',
          collegeId: college.id,
          programmeId: cutoffProgId,
          data: {
            entrance_exam: cutoffExam,
            academic_year: Number(cutoffYear),
            cap_round: Number(cutoffRound),
            category: cutoffCategory,
            percentile_cutoff: Number(cutoffPercentile),
            is_verified: true,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        error(data.error || 'Failed to save cutoff');
        return;
      }
      success('Cutoff saved');
      setCutoffPercentile('');
      onInvalidate();
    } catch (err: any) {
      error(err.message || 'Failed to save cutoff');
    } finally {
      setSavingCutoff(false);
    }
  };

  const tabs: { id: EditorTab; label: string; icon: React.ReactNode }[] = [
    { id: 'basic', label: 'Basic Info', icon: <Building2 className="w-3.5 h-3.5" /> },
    { id: 'media', label: 'Media', icon: <ImageIcon className="w-3.5 h-3.5" /> },
    { id: 'programmes', label: 'Programmes & Apply', icon: <GraduationCap className="w-3.5 h-3.5" /> },
    { id: 'data', label: 'Cutoffs & Data', icon: <BarChart3 className="w-3.5 h-3.5" /> },
    { id: 'editorial', label: 'Editorial & SEO', icon: <Sparkles className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center sm:p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white sm:rounded-3xl w-full max-w-4xl h-[100dvh] sm:h-auto sm:max-h-[90vh] shadow-2xl border border-gray-200 flex flex-col overflow-hidden">
        {/* Sticky Header */}
        <div className="bg-[#123C35] text-white px-5 py-4 flex items-center justify-between flex-shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-sm sm:text-base">
                {isPersisted ? `Edit College — ${college.name}` : 'Add New MBA CET College'}
              </h3>
              <span className="text-[10px] uppercase font-extrabold px-2 py-0.5 rounded-full bg-white/15 text-[#D9F36D]">
                {college.status || 'draft'}
              </span>
            </div>
            <p className="text-[11px] text-white/75 mt-0.5">
              Unified College Editor • Changes reflect live after saving
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (isDirty && !confirm('Discard unsaved changes?')) return;
              onClose();
            }}
            className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10"
            aria-label="Close editor"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="flex items-center gap-1 px-4 py-2.5 bg-[#FAF8F5] border-b border-gray-200 overflow-x-auto flex-shrink-0">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                activeTab === t.id
                  ? 'bg-[#123C35] text-white shadow-xs'
                  : 'text-gray-600 hover:bg-gray-200/70'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 text-xs">
          {/* TAB 1: BASIC INFO */}
          {activeTab === 'basic' && (
            <div className="space-y-4">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Full College Name *</label>
                <input
                  type="text"
                  value={college.name || ''}
                  onChange={(e) => updateField('name', e.target.value)}
                  placeholder="e.g. Jamnalal Bajaj Institute of Management Studies"
                  className="w-full p-2.5 border border-gray-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Short Code *</label>
                  <input
                    type="text"
                    value={college.short_code || ''}
                    onChange={(e) => updateField('short_code', e.target.value)}
                    placeholder="e.g. JBIMS"
                    className="w-full p-2.5 border border-gray-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">City *</label>
                  <input
                    type="text"
                    value={college.city || ''}
                    onChange={(e) => updateField('city', e.target.value)}
                    placeholder="Mumbai"
                    className="w-full p-2.5 border border-gray-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">State</label>
                  <input
                    type="text"
                    value={college.state || 'Maharashtra'}
                    onChange={(e) => updateField('state', e.target.value)}
                    className="w-full p-2.5 border border-gray-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Accreditation</label>
                  <input
                    type="text"
                    value={college.accreditation || ''}
                    onChange={(e) => updateField('accreditation', e.target.value)}
                    placeholder="e.g. AICTE, NBA, NAAC A+"
                    className="w-full p-2.5 border border-gray-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Official Website URL</label>
                  <input
                    type="url"
                    value={college.website_url || ''}
                    onChange={(e) => updateField('website_url', e.target.value)}
                    placeholder="https://jbims.edu"
                    className="w-full p-2.5 border border-gray-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Publication Status</label>
                  <select
                    value={college.status || 'published'}
                    onChange={(e) => updateField('status', e.target.value)}
                    className="w-full p-2.5 border border-gray-200 rounded-xl bg-white"
                  >
                    <option value="published">Published (Live on Website)</option>
                    <option value="draft">Draft (Hidden from Public)</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
                <div className="flex items-end pb-1">
                  <label className="flex items-center gap-2 cursor-pointer font-semibold text-gray-700">
                    <input
                      type="checkbox"
                      checked={Boolean(college.is_featured)}
                      onChange={(e) => updateField('is_featured', e.target.checked)}
                      className="rounded border-gray-300"
                    />
                    <span>Featured on Homepage Gallery</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: MEDIA & BRANDING */}
          {activeTab === 'media' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl border border-gray-200 bg-[#FAF8F5] space-y-3">
                  <label className="block font-bold text-gray-800">College Logo</label>
                  {college.logo_url && (
                    <img
                      src={college.logo_url}
                      alt="Logo preview"
                      className="h-14 w-14 rounded-xl object-contain bg-white border border-gray-200 p-1"
                    />
                  )}
                  <input
                    type="text"
                    value={college.logo_url || ''}
                    onChange={(e) => updateField('logo_url', e.target.value)}
                    placeholder="Paste logo URL or upload below"
                    className="w-full p-2 border border-gray-200 rounded-xl bg-white"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#123C35] text-white font-semibold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingField === 'logo_url' ? 'Uploading...' : 'Upload Logo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => e.target.files?.[0] && handleImageUpload('logo_url', e.target.files[0])}
                    />
                  </label>
                </div>

                <div className="p-4 rounded-2xl border border-gray-200 bg-[#FAF8F5] space-y-3">
                  <label className="block font-bold text-gray-800">Campus Banner Image</label>
                  {college.banner_url && (
                    <img
                      src={college.banner_url}
                      alt="Banner preview"
                      className="h-20 w-full rounded-xl object-cover border border-gray-200"
                    />
                  )}
                  <input
                    type="text"
                    value={college.banner_url || ''}
                    onChange={(e) => updateField('banner_url', e.target.value)}
                    placeholder="Paste banner URL or upload below"
                    className="w-full p-2 border border-gray-200 rounded-xl bg-white"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#123C35] text-white font-semibold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingField === 'banner_url' ? 'Uploading...' : 'Upload Banner'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => e.target.files?.[0] && handleImageUpload('banner_url', e.target.files[0])}
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: PROGRAMMES & QUICK CAMPAIGN */}
          {activeTab === 'programmes' && (
            <div className="space-y-5">
              {!isPersisted ? (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>Save Basic Info first to attach Programmes and Application Campaigns.</span>
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    <h4 className="font-bold text-gray-800">Existing Programmes ({college.programmes?.length || 0})</h4>
                    {(college.programmes || []).map((p) => (
                      <div key={p.id} className="p-3 rounded-xl border border-gray-200 flex items-center justify-between bg-[#FAF8F5]">
                        <div>
                          <span className="font-bold text-gray-900">{p.name}</span>
                          <span className="ml-2 text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                            {p.degree_type} • {p.admission_route}
                          </span>
                        </div>
                        <span className="text-gray-600 font-semibold">
                          {p.total_fees_inr ? `₹${(p.total_fees_inr / 100000).toFixed(1)}L` : '—'} • {p.seats_intake || '—'} seats
                        </span>
                      </div>
                    ))}
                  </div>

                  <form onSubmit={handleAddProgramme} className="p-4 rounded-2xl border border-gray-200 space-y-3">
                    <h4 className="font-bold text-gray-800 flex items-center gap-1.5">
                      <Plus className="w-3.5 h-3.5" /> Add Programme
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <input
                        type="text"
                        required
                        placeholder="Programme Name (e.g. MMS)"
                        value={progForm.name || ''}
                        onChange={(e) => setProgForm({ ...progForm, name: e.target.value })}
                        className="p-2 border border-gray-200 rounded-xl"
                      />
                      <select
                        value={progForm.degree_type || 'MMS'}
                        onChange={(e) => setProgForm({ ...progForm, degree_type: e.target.value as any })}
                        className="p-2 border border-gray-200 rounded-xl bg-white"
                      >
                        <option value="MMS">MMS</option>
                        <option value="PGDM">PGDM</option>
                        <option value="MBA">MBA</option>
                      </select>
                      <select
                        value={progForm.admission_route || 'CAP'}
                        onChange={(e) => setProgForm({ ...progForm, admission_route: e.target.value as any })}
                        className="p-2 border border-gray-200 rounded-xl bg-white"
                      >
                        <option value="CAP">CAP</option>
                        <option value="Non-CAP">Non-CAP (Direct)</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <input
                        type="number"
                        placeholder="Total Fees (INR)"
                        value={progForm.total_fees_inr || ''}
                        onChange={(e) => setProgForm({ ...progForm, total_fees_inr: parseFloat(e.target.value) })}
                        className="p-2 border border-gray-200 rounded-xl"
                      />
                      <input
                        type="number"
                        placeholder="Seats Intake"
                        value={progForm.seats_intake || ''}
                        onChange={(e) => setProgForm({ ...progForm, seats_intake: parseInt(e.target.value, 10) })}
                        className="p-2 border border-gray-200 rounded-xl"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={savingProg}
                      className="px-4 py-2 rounded-xl bg-[#123C35] text-white font-bold disabled:opacity-50"
                    >
                      {savingProg ? 'Saving...' : 'Add Programme'}
                    </button>
                  </form>

                  <form onSubmit={handleQuickCampaign} className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50/40 space-y-3">
                    <h4 className="font-bold text-emerald-950">Quick Campaign Setup (Link Apply Form)</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <select
                        value={campProgId}
                        onChange={(e) => setCampProgId(e.target.value)}
                        className="p-2 border border-gray-200 rounded-xl bg-white"
                      >
                        <option value="">Select Programme</option>
                        {(college.programmes || []).map((p) => (
                          <option key={p.id} value={p.id}>{p.name} ({p.degree_type})</option>
                        ))}
                      </select>
                      <select
                        value={campFormId}
                        onChange={(e) => setCampFormId(e.target.value)}
                        className="p-2 border border-gray-200 rounded-xl bg-white"
                      >
                        <option value="">Select Published Form Template</option>
                        {formTemplates.map((t) => (
                          <option key={t.id} value={t.id}>{t.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <input
                        type="text"
                        placeholder="CTA Label (Apply Now)"
                        value={campCta}
                        onChange={(e) => setCampCta(e.target.value)}
                        className="p-2 border border-gray-200 rounded-xl bg-white"
                      />
                      <input
                        type="date"
                        value={campEndDate}
                        onChange={(e) => setCampEndDate(e.target.value)}
                        className="p-2 border border-gray-200 rounded-xl bg-white"
                      />
                      <select
                        value={campStatus}
                        onChange={(e) => setCampStatus(e.target.value as any)}
                        className="p-2 border border-gray-200 rounded-xl bg-white"
                      >
                        <option value="active">Active</option>
                        <option value="paused">Paused</option>
                        <option value="closed">Closed</option>
                      </select>
                    </div>
                    <button
                      type="submit"
                      disabled={savingCamp}
                      className="px-4 py-2 rounded-xl bg-emerald-800 text-white font-bold disabled:opacity-50"
                    >
                      {savingCamp ? 'Linking...' : 'Save & Link Campaign'}
                    </button>
                  </form>
                </>
              )}
            </div>
          )}

          {/* TAB 4: CUTOFFS & DATA */}
          {activeTab === 'data' && (
            <div className="space-y-4">
              {!isPersisted ? (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900">
                  Save Basic Info first to add historical CET cutoffs.
                </div>
              ) : (
                <form onSubmit={handleAddCutoff} className="p-4 rounded-2xl border border-gray-200 space-y-3">
                  <h4 className="font-bold text-gray-800">Add Verified CET Cutoff</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <select
                      value={cutoffProgId}
                      onChange={(e) => setCutoffProgId(e.target.value)}
                      className="p-2 border border-gray-200 rounded-xl bg-white"
                    >
                      <option value="">Select Programme</option>
                      {(college.programmes || []).map((p) => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={cutoffExam}
                      onChange={(e) => setCutoffExam(e.target.value)}
                      placeholder="MAH MBA CET"
                      className="p-2 border border-gray-200 rounded-xl"
                    />
                    <input
                      type="text"
                      value={cutoffCategory}
                      onChange={(e) => setCutoffCategory(e.target.value)}
                      placeholder="OPEN / OBC / SC"
                      className="p-2 border border-gray-200 rounded-xl"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    <input
                      type="number"
                      value={cutoffYear}
                      onChange={(e) => setCutoffYear(Number(e.target.value))}
                      placeholder="Year"
                      className="p-2 border border-gray-200 rounded-xl"
                    />
                    <input
                      type="number"
                      value={cutoffRound}
                      onChange={(e) => setCutoffRound(Number(e.target.value))}
                      placeholder="Round (1-3)"
                      className="p-2 border border-gray-200 rounded-xl"
                    />
                    <input
                      type="number"
                      step="0.0000001"
                      value={cutoffPercentile}
                      onChange={(e) => setCutoffPercentile(e.target.value)}
                      placeholder="Percentile (e.g. 99.9145210)"
                      className="p-2 border border-gray-200 rounded-xl"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingCutoff}
                    className="px-4 py-2 rounded-xl bg-[#123C35] text-white font-bold disabled:opacity-50"
                  >
                    {savingCutoff ? 'Saving...' : 'Save Cutoff'}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* TAB 5: EDITORIAL & PREVIEW */}
          {activeTab === 'editorial' && (
            <div className="space-y-4">
              <div>
                <label className="block font-bold text-gray-700 mb-1">
                  TTP&apos;s Take — Key Strengths (one per line)
                </label>
                <textarea
                  rows={3}
                  value={strengthsText}
                  onChange={(e) => {
                    setStrengthsText(e.target.value);
                    setIsDirty(true);
                  }}
                  placeholder="Strong ROI&#10;Mumbai corporate location"
                  className="w-full p-2.5 border border-gray-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">
                  TTP&apos;s Take — Considerations (one per line)
                </label>
                <textarea
                  rows={3}
                  value={considerationsText}
                  onChange={(e) => {
                    setConsiderationsText(e.target.value);
                    setIsDirty(true);
                  }}
                  placeholder="Limited campus hostel seats"
                  className="w-full p-2.5 border border-gray-200 rounded-xl"
                />
              </div>
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="px-5 py-3.5 bg-[#FAF8F5] border-t border-gray-200 flex flex-wrap items-center justify-between gap-2 flex-shrink-0">
          <div className="text-[11px] font-semibold">
            {isDirty ? (
              <span className="text-amber-700">● Unsaved changes</span>
            ) : (
              <span className="text-emerald-700 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Up to date
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => handleSaveCollege('draft')}
              className="px-3.5 py-2 rounded-xl border border-gray-300 bg-white text-gray-700 font-bold hover:bg-gray-50 disabled:opacity-50"
            >
              Save as Draft
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => handleSaveCollege('published')}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-ttp-red text-white font-bold hover:bg-ttp-red/90 disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Saving...' : 'Save & Publish'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
