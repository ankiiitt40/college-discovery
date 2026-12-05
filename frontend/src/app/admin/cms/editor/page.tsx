'use client';

import { authFetch } from '@/lib/authFetch';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const cmsSectionSchema = z
  .object({
    badge: z.string().max(120, 'Badge must be 120 characters or fewer').optional(),
    headline_primary: z.string().optional(),
    headline_italic: z.string().optional(),
    supporting_text: z.string().optional(),
    search_placeholder: z.string().optional(),
    cta_button_text: z.string().optional(),
    live_text: z.string().optional(),
    title: z.string().optional(),
    title_italic: z.string().optional(),
    subtitle: z.string().optional(),
    button_text: z.string().optional(),
  })
  .superRefine((val, ctx) => {
    if (val.headline_primary !== undefined && val.headline_primary.trim().length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['headline_primary'],
        message: 'Headline must be at least 2 characters',
      });
    }
    if (val.supporting_text !== undefined && val.supporting_text.trim().length < 10) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['supporting_text'],
        message: 'Supporting text must be at least 10 characters',
      });
    }
    if (val.live_text !== undefined && val.live_text.trim().length < 5) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['live_text'],
        message: 'Ticker text must be at least 5 characters',
      });
    }
    if (val.title !== undefined && val.title.trim().length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['title'],
        message: 'Heading must be at least 2 characters',
      });
    }
  });

type CmsSectionFormValues = z.infer<typeof cmsSectionSchema>;
import {
  ArrowLeft,
  Smartphone,
  Tablet,
  Monitor,
  Eye,
  Save,
  CheckCircle2,
  Layers,
  Sparkles,
  GripVertical,
  Plus,
  Trash2,
  RotateCcw,
} from 'lucide-react';

interface SectionItem {
  id: string;
  name: string;
  key: string;
  visible: boolean;
  content: Record<string, any>;
}

export default function VisualPageEditor() {
  const [activePage, setActivePage] = useState('home');
  const [deviceMode, setDeviceMode] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [selectedSectionKey, setSelectedSectionKey] = useState<string>('hero');
  const [saveStatus, setSaveStatus] = useState<string>('');
  const [loading, setLoading] = useState(true);

  // Sections State
  const [sections, setSections] = useState<SectionItem[]>([
    {
      id: '1',
      name: 'Hero Section',
      key: 'hero',
      visible: true,
      content: {
        badge: 'For Maharashtra MBA & MMS Aspirants',
        headline_primary: 'Find your college.',
        headline_italic: 'Shape your future.',
        supporting_text: "Explore Maharashtra's top MBA colleges, compare placements and fees, discover verified 7-decimal cutoffs, and never miss an application deadline.",
        search_placeholder: 'Search JBIMS, SIMSREE, Welingkar...',
        cta_button_text: 'Explore Colleges',
      },
    },
    {
      id: '2',
      name: 'Admissions Wire Ticker',
      key: 'ticker',
      visible: true,
      content: {
        badge: 'Admissions Wire',
        live_text: 'DTE Maharashtra CAP admissions Round 1 cutoff analysis is now live',
      },
    },
    {
      id: '3',
      name: 'Discover Options (4 Cards)',
      key: 'discover',
      visible: true,
      content: {
        title: "There's more than",
        title_italic: 'one way to get there.',
        subtitle: 'Find colleges that match your scores, aspirations and budget.',
      },
    },
    {
      id: '4',
      name: 'Featured 3D Gallery',
      key: 'featured',
      visible: true,
      content: {
        title: 'Benchmark MBA Institutes',
        subtitle: 'Discover top Maharashtra colleges with audited placement CTCs and official CAP cutoffs.',
      },
    },
    {
      id: '5',
      name: 'Talk to a Mentor',
      key: 'mentorship',
      visible: true,
      content: {
        title: 'Need 1-on-1 Guidance for CAP Rounds?',
        subtitle: 'Connect with top 99.9%ile CET alumni for realistic college targeting.',
        button_text: 'Schedule Free Mentorship Session',
      },
    },
  ]);

  const [hasLoadedServerCms, setHasLoadedServerCms] = useState(false);
  const saveLockRef = useRef(false);

  useEffect(() => {
    authFetch('/api/admin/cms?slug=home')
      .then((res) => res.json())
      .then((data) => {
        if (data.page && data.page.cms_sections && data.page.cms_sections.length > 0) {
          // Merge server data
          const serverSections = data.page.cms_sections.map((s: any) => ({
            id: s.id,
            name: s.section_name,
            key: s.section_key,
            visible: s.is_visible,
            content: s.content || {},
          }));
          setSections((prev) => {
            const keys = serverSections.map((s: any) => s.key);
            const untouched = prev.filter((p) => !keys.includes(p.key));
            return [...serverSections, ...untouched];
          });
          setHasLoadedServerCms(true);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const activeSection = sections.find((s) => s.key === selectedSectionKey) || sections[0];

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<CmsSectionFormValues>({
    resolver: zodResolver(cmsSectionSchema),
    defaultValues: activeSection?.content || {},
    mode: 'onChange',
  });

  useEffect(() => {
    if (activeSection) {
      reset(activeSection.content || {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSectionKey, hasLoadedServerCms]);

  const liveFormContent = watch();
  const previewContent = {
    ...(activeSection?.content || {}),
    ...liveFormContent,
  };

  const toggleVisibility = (key: string) => {
    setSections((prev) =>
      prev.map((s) => (s.key === key ? { ...s, visible: !s.visible } : s))
    );
  };

  const onSubmitSection = async (formData: CmsSectionFormValues) => {
    if (saveLockRef.current) return;
    saveLockRef.current = true;
    setSaveStatus('Saving changes live...');
    try {
      const mergedContent = {
        ...(activeSection?.content || {}),
        ...formData,
      };
      const res = await authFetch('/api/admin/cms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pageSlug: activePage,
          sectionKey: activeSection.key,
          content: mergedContent,
          isVisible: activeSection.visible,
        }),
      });

      if (res.ok) {
        setSections((prev) =>
          prev.map((s) => (s.key === activeSection.key ? { ...s, content: mergedContent } : s))
        );
        reset(mergedContent);
        setSaveStatus('Published successfully! Visible on homepage.');
        setTimeout(() => setSaveStatus(''), 3000);
      } else {
        setSaveStatus('Failed to publish changes.');
      }
    } catch {
      setSaveStatus('Error publishing.');
    } finally {
      saveLockRef.current = false;
    }
  };

  return (
    <div className="h-screen flex flex-col bg-[#FAF8F5] text-[#172126] overflow-hidden">
      
      {/* Top Header Bar */}
      <header className="h-14 bg-white border-b border-[#E2DDD2] px-4 flex items-center justify-between flex-shrink-0 z-30">
        <div className="flex items-center gap-3">
          <Link
            href="/admin"
            className="p-1.5 rounded-lg hover:bg-[#FAF8F5] text-[#6B7280] hover:text-[#172126]"
            title="Back to Admin Dashboard"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="h-4 w-px bg-[#E2DDD2]" />
          <div>
            <span className="text-xs font-bold text-[#172126] block">Visual Page Editor</span>
            <span className="text-[10px] text-[#6B7280] block">Page: {activePage.toUpperCase()}</span>
          </div>
        </div>

        {/* Viewport Switcher */}
        <div className="hidden sm:flex items-center gap-1 bg-[#F7F5EF] p-1 rounded-xl border border-[#E2DDD2]">
          <button
            onClick={() => setDeviceMode('desktop')}
            className={`p-1.5 rounded-lg transition-colors ${
              deviceMode === 'desktop' ? 'bg-white shadow-xs text-[#123C35]' : 'text-[#6B7280]'
            }`}
            title="Desktop view"
          >
            <Monitor className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setDeviceMode('tablet')}
            className={`p-1.5 rounded-lg transition-colors ${
              deviceMode === 'tablet' ? 'bg-white shadow-xs text-[#123C35]' : 'text-[#6B7280]'
            }`}
            title="Tablet view"
          >
            <Tablet className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setDeviceMode('mobile')}
            className={`p-1.5 rounded-lg transition-colors ${
              deviceMode === 'mobile' ? 'bg-white shadow-xs text-[#123C35]' : 'text-[#6B7280]'
            }`}
            title="Mobile view"
          >
            <Smartphone className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {isDirty && (
            <span className="text-[11px] font-bold text-amber-800 bg-amber-100 px-2.5 py-1 rounded-lg">
              Unsaved edits
            </span>
          )}
          {saveStatus && (
            <span className="text-xs font-bold text-[#123C35] bg-[#E4EDE6] px-2.5 py-1 rounded-lg">
              {saveStatus}
            </span>
          )}
          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleSubmit(onSubmitSection)}
            className="px-4 py-2 rounded-xl bg-[#123C35] hover:bg-[#1B544B] disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all"
          >
            <Save className="w-3.5 h-3.5 text-[#D9F36D]" />
            <span>{isSubmitting ? 'Publishing...' : 'Publish Live'}</span>
          </button>
        </div>
      </header>

      {/* Main 3-Panel Workspace */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* PANEL 1: LEFT - Page Sections List */}
        <aside className="w-72 bg-white border-r border-[#E2DDD2] flex flex-col flex-shrink-0">
          <div className="p-3.5 border-b border-[#E2DDD2] bg-[#FAF8F5]">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B7280]">
              Page Sections ({sections.length})
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {sections.map((section) => {
              const isSelected = selectedSectionKey === section.key;
              return (
                <div
                  key={section.key}
                  onClick={() => setSelectedSectionKey(section.key)}
                  className={`flex items-center justify-between p-2.5 rounded-xl text-xs font-semibold cursor-pointer transition-all border ${
                    isSelected
                      ? 'bg-[#123C35] text-white border-[#123C35]'
                      : 'bg-white text-[#172126] border-[#EFECE4] hover:border-[#123C35]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <GripVertical className={`w-3.5 h-3.5 ${isSelected ? 'text-white/60' : 'text-gray-400'}`} />
                    <span>{section.name}</span>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleVisibility(section.key);
                    }}
                    className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                      section.visible
                        ? isSelected ? 'bg-white/20 text-[#D9F36D]' : 'bg-[#E4EDE6] text-[#123C35]'
                        : isSelected ? 'bg-red-500/30 text-white' : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {section.visible ? 'VISIBLE' : 'HIDDEN'}
                  </button>
                </div>
              );
            })}
          </div>
        </aside>

        {/* PANEL 2: CENTRE - Real Website Component Preview */}
        <main className="flex-1 bg-[#EDEAE3] p-4 sm:p-6 overflow-y-auto flex justify-center">
          <div
            className={`bg-[#F7F5EF] rounded-3xl border border-[#D5CEBF] shadow-2xl transition-all duration-300 overflow-y-auto ${
              deviceMode === 'desktop'
                ? 'w-full max-w-5xl'
                : deviceMode === 'tablet'
                ? 'w-[768px]'
                : 'w-[390px]'
            }`}
          >
            {/* Live Component Preview Container */}
            <div className="p-6 sm:p-10 space-y-8">
              
              {/* Active Section Highlight Tag */}
              <div className="flex items-center justify-between pb-2 border-b border-[#E2DDD2]">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E4EDE6] text-[#123C35] text-[10px] font-black uppercase">
                  <span>LIVE PREVIEW: {activeSection?.name}</span>
                </div>
                <span className="text-[10px] text-[#6B7280]">Real rendered NYC components</span>
              </div>

              {/* Render Section Live Preview */}
              {selectedSectionKey === 'hero' && (
                <div className="space-y-6 pt-4">
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#E2DDD2] shadow-xs text-[#123C35] text-[11px] font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#123C35]" />
                    <span>{previewContent.badge}</span>
                  </div>

                  <h1 className="text-4xl sm:text-5xl font-bold text-[#123C35] tracking-tight leading-[1.05]">
                    {previewContent.headline_primary} <br />
                    <span className="font-serif italic font-normal text-[#172126]">
                      {previewContent.headline_italic}
                    </span>
                  </h1>

                  <p className="text-sm text-[#4B5563] max-w-xl leading-relaxed">
                    {previewContent.supporting_text}
                  </p>

                  <div className="max-w-md p-1.5 rounded-2xl bg-white border border-[#D5CEBF] shadow-sm flex items-center justify-between">
                    <span className="text-xs text-[#9CA3AF] pl-3">
                      {previewContent.search_placeholder}
                    </span>
                    <button className="px-4 py-2 rounded-xl bg-[#123C35] text-white text-xs font-bold">
                      {previewContent.cta_button_text} ↗
                    </button>
                  </div>
                </div>
              )}

              {selectedSectionKey === 'ticker' && (
                <div className="p-4 rounded-2xl bg-[#123C35] text-white flex items-center gap-3">
                  <span className="text-[10px] font-bold uppercase text-[#D9F36D] bg-white/10 px-2 py-0.5 rounded">
                    {previewContent.badge}
                  </span>
                  <span className="text-xs text-[#E4EDE6]">{previewContent.live_text}</span>
                </div>
              )}

              {selectedSectionKey === 'discover' && (
                <div className="space-y-2">
                  <h2 className="text-2xl font-bold text-[#172126]">
                    {previewContent.title}{' '}
                    <span className="font-serif italic font-normal text-[#123C35]">
                      {previewContent.title_italic}
                    </span>
                  </h2>
                  <p className="text-xs text-[#6B7280]">{previewContent.subtitle}</p>
                </div>
              )}

              {selectedSectionKey === 'mentorship' && (
                <div className="p-8 rounded-3xl bg-[#123C35] text-white space-y-4 text-center">
                  <h3 className="text-2xl font-bold">{previewContent.title}</h3>
                  <p className="text-xs text-slate-300 max-w-md mx-auto">{previewContent.subtitle}</p>
                  <button className="px-6 py-2.5 rounded-xl bg-[#D9F36D] text-[#123C35] text-xs font-bold">
                    {previewContent.button_text}
                  </button>
                </div>
              )}

            </div>
          </div>
        </main>

        {/* PANEL 3: RIGHT - Properties & Content Editor */}
        <aside className="w-80 bg-white border-l border-[#E2DDD2] flex flex-col flex-shrink-0 overflow-y-auto">
          <div className="p-3.5 border-b border-[#E2DDD2] bg-[#FAF8F5] flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B7280]">
              Edit: {activeSection?.name}
            </span>
            {isDirty && (
              <span className="text-[10px] font-bold text-amber-700">Modified</span>
            )}
          </div>

          <form onSubmit={handleSubmit(onSubmitSection)} className="p-4 space-y-5">
            {selectedSectionKey === 'hero' && (
              <>
                <div>
                  <label className="block text-xs font-bold text-[#172126] mb-1">Intro Label</label>
                  <input
                    type="text"
                    {...register('badge')}
                    className="w-full px-3 py-2 text-xs border rounded-xl border-[#D5CEBF] bg-[#FAF8F5]"
                  />
                  {errors.badge && (
                    <p className="text-[11px] text-red-600 mt-1">{errors.badge.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#172126] mb-1">Headline Primary</label>
                  <input
                    type="text"
                    {...register('headline_primary')}
                    className="w-full px-3 py-2 text-xs border rounded-xl border-[#D5CEBF] bg-[#FAF8F5] font-bold"
                  />
                  {errors.headline_primary && (
                    <p className="text-[11px] text-red-600 mt-1">{errors.headline_primary.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#172126] mb-1">Headline Italic</label>
                  <input
                    type="text"
                    {...register('headline_italic')}
                    className="w-full px-3 py-2 text-xs border rounded-xl border-[#D5CEBF] bg-[#FAF8F5] font-serif italic"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#172126] mb-1">Supporting Copy</label>
                  <textarea
                    rows={4}
                    {...register('supporting_text')}
                    className="w-full px-3 py-2 text-xs border rounded-xl border-[#D5CEBF] bg-[#FAF8F5]"
                  />
                  {errors.supporting_text && (
                    <p className="text-[11px] text-red-600 mt-1">{errors.supporting_text.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#172126] mb-1">Search Placeholder</label>
                  <input
                    type="text"
                    {...register('search_placeholder')}
                    className="w-full px-3 py-2 text-xs border rounded-xl border-[#D5CEBF] bg-[#FAF8F5]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#172126] mb-1">CTA Button Text</label>
                  <input
                    type="text"
                    {...register('cta_button_text')}
                    className="w-full px-3 py-2 text-xs border rounded-xl border-[#D5CEBF] bg-[#FAF8F5] font-bold"
                  />
                </div>
              </>
            )}

            {selectedSectionKey === 'ticker' && (
              <>
                <div>
                  <label className="block text-xs font-bold text-[#172126] mb-1">Ticker Badge</label>
                  <input
                    type="text"
                    {...register('badge')}
                    className="w-full px-3 py-2 text-xs border rounded-xl border-[#D5CEBF] bg-[#FAF8F5]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#172126] mb-1">Live Update Text</label>
                  <textarea
                    rows={3}
                    {...register('live_text')}
                    className="w-full px-3 py-2 text-xs border rounded-xl border-[#D5CEBF] bg-[#FAF8F5]"
                  />
                  {errors.live_text && (
                    <p className="text-[11px] text-red-600 mt-1">{errors.live_text.message}</p>
                  )}
                </div>
              </>
            )}

            {selectedSectionKey === 'discover' && (
              <>
                <div>
                  <label className="block text-xs font-bold text-[#172126] mb-1">Section Title</label>
                  <input
                    type="text"
                    {...register('title')}
                    className="w-full px-3 py-2 text-xs border rounded-xl border-[#D5CEBF] bg-[#FAF8F5]"
                  />
                  {errors.title && (
                    <p className="text-[11px] text-red-600 mt-1">{errors.title.message}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#172126] mb-1">Title Italic</label>
                  <input
                    type="text"
                    {...register('title_italic')}
                    className="w-full px-3 py-2 text-xs border rounded-xl border-[#D5CEBF] bg-[#FAF8F5] font-serif italic"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#172126] mb-1">Subtitle</label>
                  <textarea
                    rows={3}
                    {...register('subtitle')}
                    className="w-full px-3 py-2 text-xs border rounded-xl border-[#D5CEBF] bg-[#FAF8F5]"
                  />
                </div>
              </>
            )}

            {selectedSectionKey === 'mentorship' && (
              <>
                <div>
                  <label className="block text-xs font-bold text-[#172126] mb-1">Heading</label>
                  <input
                    type="text"
                    {...register('title')}
                    className="w-full px-3 py-2 text-xs border rounded-xl border-[#D5CEBF] bg-[#FAF8F5]"
                  />
                  {errors.title && (
                    <p className="text-[11px] text-red-600 mt-1">{errors.title.message}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#172126] mb-1">Subtitle</label>
                  <textarea
                    rows={3}
                    {...register('subtitle')}
                    className="w-full px-3 py-2 text-xs border rounded-xl border-[#D5CEBF] bg-[#FAF8F5]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#172126] mb-1">Button Text</label>
                  <input
                    type="text"
                    {...register('button_text')}
                    className="w-full px-3 py-2 text-xs border rounded-xl border-[#D5CEBF] bg-[#FAF8F5]"
                  />
                </div>
              </>
            )}

            <div className="pt-4 border-t border-[#EFECE4]">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 rounded-xl bg-[#123C35] hover:bg-[#1B544B] disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm"
              >
                <Save className="w-3.5 h-3.5 text-[#D9F36D]" />
                <span>{isSubmitting ? 'Saving...' : 'Save Section'}</span>
              </button>
            </div>
          </form>
        </aside>

      </div>
    </div>
  );
}
