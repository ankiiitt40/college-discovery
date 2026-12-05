'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import {
  X,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  Loader2,
  ExternalLink,
  AlertCircle,
  Lock,
} from 'lucide-react';
import { useApplicationDrawerStore } from '@/lib/stores/useApplicationDrawerStore';
import { useToast } from '@/components/Toast';
import { authFetch } from '@/lib/authFetch';
import { FormSchemaDefinition, FormFieldSchema } from '@shared/types/application.types';

export function ApplicationDrawer() {
  const { isOpen, payload, closeDrawer } = useApplicationDrawerStore();
  const { success, error, warning } = useToast();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedProgrammeId, setSelectedProgrammeId] = useState<string>('');
  const [submittedApp, setSubmittedApp] = useState<any | null>(null);
  const [isDuplicateWarning, setIsDuplicateWarning] = useState(false);

  // Synchronous submission lock + stable idempotency key per draft attempt
  const isSubmittingRef = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const idempotencyKeyRef = useRef<string>('');

  // Personal Details (Step 1)
  const [applicantName, setApplicantName] = useState('');
  const [applicantPhone, setApplicantPhone] = useState('');
  const [applicantEmail, setApplicantEmail] = useState('');
  const [applicantCity, setApplicantCity] = useState('');
  const [applicantState, setApplicantState] = useState('Maharashtra');

  // Dynamic Form Answers (Step 2 & 3)
  const [answers, setAnswers] = useState<Record<string, any>>({});

  // Explicit Separate Consents (Step 3 — all unchecked by default)
  const [consentTtpProcessing, setConsentTtpProcessing] = useState(false);
  const [consentPartnerSharing, setConsentPartnerSharing] = useState(false);
  const [consentTtpPromo, setConsentTtpPromo] = useState(false);
  const [consentOtherPromo, setConsentOtherPromo] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Fetch active campaigns + fallback schemas for the selected college when drawer opens
  const { data: campaignData } = useQuery({
    queryKey: ['public-campaigns', payload?.college?.id, 'drawer'],
    queryFn: async () => {
      const res = await fetch(
        `/api/public/campaigns?collegeId=${encodeURIComponent(payload?.college?.id || '')}&includeSchemas=true`
      );
      return res.json();
    },
    enabled: isOpen && !!payload?.college?.id,
    staleTime: 2 * 60 * 1000,
  });

  // Prefill authenticated student details cleanly if logged in
  const { data: userMe } = useQuery({
    queryKey: ['apply-prefill-me'],
    queryFn: async () => {
      const res = await authFetch('/api/auth/me');
      return res.json();
    },
    enabled: isOpen,
    staleTime: 3 * 60 * 1000,
  });

  useEffect(() => {
    if (isOpen && payload) {
      setStep(1);
      setSubmittedApp(null);
      setIsDuplicateWarning(false);
      setFormErrors({});
      setConsentTtpProcessing(false);
      setConsentPartnerSharing(false);
      setConsentTtpPromo(false);
      setConsentOtherPromo(false);

      // Preserve in-flight lock and idempotency key if submission is still pending
      if (!isSubmittingRef.current) {
        setIsSubmitting(false);
        idempotencyKeyRef.current = `app_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      }

      const defaultProg = payload.programme || payload.college.programmes[0];
      setSelectedProgrammeId(defaultProg?.id || '');
      setAnswers({});

      // Track form_start beacon
      fetch('/api/public/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventType: 'form_start',
          collegeId: payload.college.id,
          programmeId: defaultProg?.id,
          campaignId: payload.campaign?.id,
          sourcePage: payload.sourcePage || 'colleges',
          ctaPlacement: payload.ctaPlacement || 'card',
        }),
      }).catch(() => {});
    }
  }, [isOpen, payload]);

  useEffect(() => {
    if (userMe?.authenticated && userMe?.user) {
      if (!applicantName && userMe.user.fullName) setApplicantName(userMe.user.fullName);
      if (!applicantEmail && userMe.user.email) setApplicantEmail(userMe.user.email);
      if (!applicantPhone && userMe.user.phone) setApplicantPhone(userMe.user.phone);
    }
  }, [userMe]);

  const activeProgramme = useMemo(() => {
    if (!payload?.college) return null;
    return payload.college.programmes.find((p) => p.id === selectedProgrammeId) || payload.college.programmes[0] || null;
  }, [payload, selectedProgrammeId]);

  const activeCampaign = useMemo(() => {
    if (payload?.campaign && payload.campaign.programme_id === activeProgramme?.id) return payload.campaign;
    const list = campaignData?.campaigns || [];
    return list.find((c: any) => c.programme_id === activeProgramme?.id && c.status === 'active') || null;
  }, [payload, campaignData, activeProgramme]);

  // On-demand fetch of the exact published custom form version for the selected campaign
  const { data: onDemandFormData } = useQuery({
    queryKey: ['public-campaign-form', activeCampaign?.id],
    queryFn: async () => {
      const res = await fetch(`/api/public/campaigns/${encodeURIComponent(activeCampaign.id)}/form`);
      if (!res.ok) throw new Error('Failed to load campaign form');
      return res.json();
    },
    enabled: isOpen && !!activeCampaign?.id && !String(activeCampaign.id).startsWith('virtual-'),
    staleTime: 60 * 1000,
  });

  // Resolve active FormSchemaDefinition (On-demand published DB version -> campaign version -> route fallback)
  const formSchema: FormSchemaDefinition = useMemo(() => {
    if (onDemandFormData?.schema) {
      return onDemandFormData.schema;
    }
    if (activeCampaign?.form_version?.schema_json) {
      return activeCampaign.form_version.schema_json;
    }
    if (activeProgramme?.admission_route === 'CAP' && campaignData?.defaultSchemas?.CAP) {
      return campaignData.defaultSchemas.CAP;
    }
    if (campaignData?.defaultSchemas?.PGDM) {
      return campaignData.defaultSchemas.PGDM;
    }
    return {
      steps: [
        { stepNumber: 1, title: 'Personal Details' },
        { stepNumber: 2, title: 'Academic & Entrance Exams' },
        { stepNumber: 3, title: 'Preferences & Consent' },
      ],
      fields: [],
    };
  }, [onDemandFormData, activeCampaign, activeProgramme, campaignData]);

  // Evaluate conditional field visibility
  const isFieldVisible = (field: FormFieldSchema): boolean => {
    if (!field.condition) return true;
    const depVal = String(answers[field.condition.dependsOnFieldKey] ?? '');
    if (field.condition.operator === 'equals') return depVal === field.condition.value;
    if (field.condition.operator === 'not_equals') return depVal !== field.condition.value;
    if (field.condition.operator === 'contains') return depVal.includes(field.condition.value);
    if (field.condition.operator === 'not_empty') return depVal.trim().length > 0;
    return true;
  };

  const stepFields = (targetStep: number) =>
    (formSchema.fields || []).filter((f) => f.step === targetStep && isFieldVisible(f));

  const validateStep = (targetStep: 1 | 2 | 3): boolean => {
    const errs: Record<string, string> = {};

    if (targetStep === 1) {
      if (!applicantName.trim() || applicantName.trim().length < 2) errs.applicantName = 'Full name is required';
      const digits = applicantPhone.replace(/\D/g, '');
      if (digits.length < 10) errs.applicantPhone = 'Valid 10-digit mobile number is required';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(applicantEmail.trim())) errs.applicantEmail = 'Valid email address is required';
    }

    if (targetStep === 2 || targetStep === 3) {
      const fieldsToCheck = stepFields(targetStep);
      for (const fld of fieldsToCheck) {
        if (fld.required) {
          const val = answers[fld.key];
          if (val === undefined || val === null || String(val).trim() === '') {
            errs[fld.key] = `${fld.label} is required`;
          }
        }
      }
    }

    if (targetStep === 3 && !consentTtpProcessing) {
      errs.consentTtpProcessing = 'Consent to process your application is required.';
    }

    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleNextStep = () => {
    if (validateStep(step)) {
      setStep((s) => (s < 3 ? ((s + 1) as 1 | 2 | 3) : s));
    }
  };

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payload?.college || !activeProgramme) return;
    if (!validateStep(3)) return;
    if (isSubmittingRef.current) return; // Immediate synchronous lock

    isSubmittingRef.current = true;
    setIsSubmitting(true);

    try {
      const res = await authFetch('/api/applications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Idempotency-Key': idempotencyKeyRef.current,
        },
        body: JSON.stringify({
          idempotencyKey: idempotencyKeyRef.current,
          campaignId: activeCampaign?.id || null,
          formVersionId: onDemandFormData?.formVersionId || activeCampaign?.form_version_id || null,
          collegeId: payload.college.id,
          programmeId: activeProgramme.id,
          applicantName: applicantName.trim(),
          applicantPhone: applicantPhone.trim(),
          applicantEmail: applicantEmail.trim(),
          applicantCity: applicantCity.trim(),
          applicantState: applicantState.trim(),
          entranceExam: answers.primary_entrance_exam || (activeProgramme.admission_route === 'CAP' ? 'MAH MBA CET' : undefined),
          entrancePercentile: answers.cet_percentile
            ? Number(answers.cet_percentile)
            : answers.cat_percentile
            ? Number(answers.cat_percentile)
            : answers.cmat_percentile
            ? Number(answers.cmat_percentile)
            : null,
          answersJson: answers,
          consentTtpProcessing,
          consentPartnerSharing,
          consentTtpPromo,
          consentOtherPromo,
          attribution: {
            sourcePage: payload.sourcePage || (typeof window !== 'undefined' ? window.location.pathname : 'colleges'),
            ctaPlacement: payload.ctaPlacement || 'card',
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        error(data.error || 'Could not submit application. Please check details.');
        return;
      }

      setSubmittedApp(data.application);
      setIsDuplicateWarning(Boolean(data.isDuplicate));
      if (data.isDuplicate) {
        warning(data.message);
      } else {
        success(`Application ${data.application?.application_ref} submitted!`);
      }
    } catch (err: any) {
      error(err.message || 'Network error submitting application.');
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  if (!payload) return null;
  const college = payload.college;

  const renderField = (field: FormFieldSchema) => {
    const val = answers[field.key] ?? '';
    const errMsg = formErrors[field.key];

    if (field.type === 'info') {
      return (
        <div key={field.id} className="p-3 rounded-xl bg-[#E4EDE6]/60 border border-[#C9D9CD] text-xs text-[#123C35]">
          {field.label}
        </div>
      );
    }

    return (
      <div key={field.id} className="space-y-1">
        <label className="block text-xs font-bold text-[#172126]">
          {field.label} {field.required && <span className="text-red-600">*</span>}
        </label>

        {field.type === 'select' && (
          <select
            value={val}
            onChange={(e) => setAnswers((prev) => ({ ...prev, [field.key]: e.target.value }))}
            className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-white border border-[#E2DDD2] focus:border-[#123C35] outline-none"
          >
            <option value="">{field.placeholder || 'Select an option...'}</option>
            {(field.options || []).map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        )}

        {field.type === 'radio' && (
          <div className="flex flex-wrap gap-2">
            {(field.options || []).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setAnswers((prev) => ({ ...prev, [field.key]: opt }))}
                className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
                  val === opt
                    ? 'bg-[#123C35] text-white border-[#123C35]'
                    : 'bg-white text-[#172126] border-[#E2DDD2] hover:bg-[#FAF8F5]'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        )}

        {field.type === 'long_text' && (
          <textarea
            rows={3}
            value={val}
            placeholder={field.placeholder || ''}
            onChange={(e) => setAnswers((prev) => ({ ...prev, [field.key]: e.target.value }))}
            className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-white border border-[#E2DDD2] focus:border-[#123C35] outline-none"
          />
        )}

        {['short_text', 'email', 'phone', 'number', 'percentage', 'percentile', 'date'].includes(field.type) && (
          <input
            type={
              field.type === 'email'
                ? 'email'
                : field.type === 'date'
                ? 'date'
                : ['number', 'percentage', 'percentile'].includes(field.type)
                ? 'number'
                : 'text'
            }
            step={field.type === 'percentile' ? '0.0001' : field.type === 'percentage' ? '0.01' : undefined}
            min={field.min}
            max={field.max}
            value={val}
            placeholder={field.placeholder || ''}
            onChange={(e) => setAnswers((prev) => ({ ...prev, [field.key]: e.target.value }))}
            className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-white border border-[#E2DDD2] focus:border-[#123C35] outline-none"
          />
        )}

        {field.helpText && <p className="text-[10px] text-[#6B7280]">{field.helpText}</p>}
        {errMsg && <p className="text-[11px] font-semibold text-red-600">{errMsg}</p>}
      </div>
    );
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="apply-drawer-title"
          className="fixed inset-0 z-[100] flex justify-end"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeDrawer}
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
          />

          {/* Responsive Drawer Surface */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            className="relative w-full sm:max-w-lg bg-[#FAF8F5] text-[#172126] h-full shadow-2xl flex flex-col z-10 border-l border-[#E2DDD2] overflow-hidden"
          >
            {/* Header */}
            <div className="px-6 py-4 bg-[#123C35] text-white flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#D9F36D] text-[#123C35] uppercase tracking-wider">
                    {activeCampaign?.cta_label || (activeProgramme?.admission_route === 'CAP' ? 'CAP Assistance' : 'Apply via TTP')}
                  </span>
                  <span className="text-[11px] text-white/75 font-medium">
                    {activeCampaign?.academic_year || '2026-2027'}
                  </span>
                </div>
                <h2 id="apply-drawer-title" className="text-base font-extrabold mt-1 line-clamp-1">
                  {college.name}
                </h2>
              </div>

              <button
                type="button"
                onClick={closeDrawer}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
                aria-label="Close application drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Confirmation Screen */}
            {submittedApp ? (
              <div className="flex-1 overflow-y-auto p-6 sm:p-8 flex flex-col justify-center space-y-6">
                <div className="p-6 rounded-3xl bg-white border border-[#E2DDD2] shadow-sm text-center space-y-4">
                  <div className="w-14 h-14 rounded-2xl bg-[#E4EDE6] text-[#123C35] flex items-center justify-center mx-auto">
                    {isDuplicateWarning ? <AlertCircle className="w-7 h-7 text-amber-600" /> : <CheckCircle2 className="w-7 h-7" />}
                  </div>

                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#123C35] bg-[#D9F36D] px-2.5 py-1 rounded-full">
                      {isDuplicateWarning ? 'Existing Application Found' : 'TTP Application Confirmed'}
                    </span>
                    <h3 className="text-xl font-extrabold text-[#172126] mt-3">
                      {isDuplicateWarning ? 'Application Already Submitted' : 'Application Received'}
                    </h3>
                    <p className="text-xs text-[#6B7280] mt-1">
                      {activeCampaign?.form_template?.success_message ||
                        'Your application profile has been securely recorded by The Top Percentile admissions desk.'}
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E2DDD2] text-left space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-[#6B7280]">Application Reference:</span>
                      <span className="font-mono font-black text-[#123C35]">{submittedApp.application_ref}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#6B7280]">Institution:</span>
                      <span className="font-bold text-[#172126] text-right max-w-[200px] truncate">{college.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#6B7280]">Programme:</span>
                      <span className="font-bold text-[#123C35]">{activeProgramme?.degree_type}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#6B7280]">Status:</span>
                      <span className="font-bold text-emerald-700">Received by TTP ({submittedApp.status})</span>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 text-left">
                    <strong>Important Note:</strong> Submitting this form registers your application/counselling workflow via TTP. It does not automatically finalize the college&apos;s official admission portal or guarantee a seat.
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                    {activeCampaign?.official_apply_url && (
                      <a
                        href={activeCampaign.official_apply_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 py-2.5 px-4 rounded-xl bg-[#D9F36D] text-[#123C35] text-xs font-extrabold flex items-center justify-center gap-1.5"
                      >
                        <span>Visit Official Portal</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <Link
                      href="/dashboard"
                      onClick={closeDrawer}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-[#123C35] text-white text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <span>Track in My Applications</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#D9F36D]" />
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitApplication} className="flex-1 flex flex-col overflow-hidden">
                {/* Programme Selector + Progress Indicator */}
                <div className="px-6 py-4 bg-white border-b border-[#E2DDD2] space-y-3">
                  {college.programmes.length > 1 && (
                    <div>
                      <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#6B7280] mb-1">
                        Select Programme Track
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {college.programmes.map((prog) => (
                          <button
                            key={prog.id}
                            type="button"
                            onClick={() => setSelectedProgrammeId(prog.id)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                              selectedProgrammeId === prog.id
                                ? 'bg-[#123C35] text-white border-[#123C35]'
                                : 'bg-[#FAF8F5] text-[#172126] border-[#E2DDD2]'
                            }`}
                          >
                            {prog.degree_type} ({prog.admission_route})
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Step Indicator */}
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-[#123C35]">
                      Step {step} of 3 • {step === 1 ? 'Personal Details' : step === 2 ? 'Academics & Exams' : 'Preferences & Consent'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3].map((s) => (
                        <span
                          key={s}
                          className={`h-2 rounded-full transition-all ${
                            step === s ? 'w-6 bg-[#123C35]' : step > s ? 'w-3 bg-emerald-600' : 'w-3 bg-[#E2DDD2]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Form Body */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                  {step === 1 && (
                    <div className="space-y-4">
                      {userMe?.authenticated && (
                        <div className="p-2.5 rounded-xl bg-[#E4EDE6] border border-[#C9D9CD] text-[11px] font-semibold text-[#123C35] flex items-center gap-2">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Prefilled from your signed-in student profile</span>
                        </div>
                      )}

                      <div className="space-y-1">
                        <label className="block text-xs font-bold text-[#172126]">
                          Full Name <span className="text-red-600">*</span>
                        </label>
                        <input
                          type="text"
                          value={applicantName}
                          onChange={(e) => setApplicantName(e.target.value)}
                          placeholder="Enter your full name"
                          className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-white border border-[#E2DDD2] focus:border-[#123C35] outline-none"
                        />
                        {formErrors.applicantName && <p className="text-[11px] text-red-600 font-semibold">{formErrors.applicantName}</p>}
                      </div>

                      <div className="space-y-1">
                        <label className="block text-xs font-bold text-[#172126]">
                          Mobile Number <span className="text-red-600">*</span>
                        </label>
                        <div className="flex">
                          <span className="px-3 py-2.5 text-xs font-bold bg-[#EFECE4] border border-r-0 border-[#E2DDD2] rounded-l-xl text-[#172126]">
                            +91
                          </span>
                          <input
                            type="tel"
                            value={applicantPhone}
                            onChange={(e) => setApplicantPhone(e.target.value)}
                            placeholder="10-digit mobile number"
                            className="flex-1 px-3.5 py-2.5 text-xs rounded-r-xl bg-white border border-[#E2DDD2] focus:border-[#123C35] outline-none"
                          />
                        </div>
                        {formErrors.applicantPhone && <p className="text-[11px] text-red-600 font-semibold">{formErrors.applicantPhone}</p>}
                      </div>

                      <div className="space-y-1">
                        <label className="block text-xs font-bold text-[#172126]">
                          Email Address <span className="text-red-600">*</span>
                        </label>
                        <input
                          type="email"
                          value={applicantEmail}
                          onChange={(e) => setApplicantEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-white border border-[#E2DDD2] focus:border-[#123C35] outline-none"
                        />
                        {formErrors.applicantEmail && <p className="text-[11px] text-red-600 font-semibold">{formErrors.applicantEmail}</p>}
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="block text-xs font-bold text-[#172126]">City</label>
                          <input
                            type="text"
                            value={applicantCity}
                            onChange={(e) => setApplicantCity(e.target.value)}
                            placeholder="e.g. Mumbai / Pune"
                            className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-white border border-[#E2DDD2] focus:border-[#123C35] outline-none"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-xs font-bold text-[#172126]">State</label>
                          <input
                            type="text"
                            value={applicantState}
                            onChange={(e) => setApplicantState(e.target.value)}
                            className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-white border border-[#E2DDD2] focus:border-[#123C35] outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {step === 2 && (
                    <div className="space-y-4">
                      {stepFields(2).map(renderField)}
                    </div>
                  )}

                  {step === 3 && (
                    <div className="space-y-4">
                      {stepFields(3).map(renderField)}

                      {/* Explicit Separated Consent Architecture */}
                      <div className="p-4 rounded-2xl bg-white border border-[#E2DDD2] space-y-3">
                        <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#123C35]">
                          <Lock className="w-3.5 h-3.5" />
                          <span>Data Processing & Sharing Permissions</span>
                        </div>

                        <label className="flex items-start gap-2.5 text-xs cursor-pointer">
                          <input
                            type="checkbox"
                            checked={consentTtpProcessing}
                            onChange={(e) => setConsentTtpProcessing(e.target.checked)}
                            className="mt-0.5 rounded border-gray-300 text-[#123C35]"
                          />
                          <span>
                            <strong>Required:</strong>{' '}
                            {activeCampaign?.form_template?.consent_ttp_text ||
                              'I authorize The Top Percentile (TTP) to process my application details and coordinate admissions guidance.'}
                          </span>
                        </label>
                        {formErrors.consentTtpProcessing && (
                          <p className="text-[11px] font-semibold text-red-600">{formErrors.consentTtpProcessing}</p>
                        )}

                        <label className="flex items-start gap-2.5 text-xs cursor-pointer">
                          <input
                            type="checkbox"
                            checked={consentPartnerSharing}
                            onChange={(e) => setConsentPartnerSharing(e.target.checked)}
                            className="mt-0.5 rounded border-gray-300 text-[#123C35]"
                          />
                          <span>
                            {activeCampaign?.form_template?.consent_partner_text ||
                              `I explicitly authorize TTP to share my application details with ${college.name} / its authorized admission office.`}
                          </span>
                        </label>

                        <label className="flex items-start gap-2.5 text-[11px] text-[#6B7280] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={consentTtpPromo}
                            onChange={(e) => setConsentTtpPromo(e.target.checked)}
                            className="mt-0.5 rounded border-gray-300 text-[#123C35]"
                          />
                          <span>Optional: Send me CAP alerts, cutoff circulars & webinar updates from TTP.</span>
                        </label>

                        <label className="flex items-start gap-2.5 text-[11px] text-[#6B7280] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={consentOtherPromo}
                            onChange={(e) => setConsentOtherPromo(e.target.checked)}
                            className="mt-0.5 rounded border-gray-300 text-[#123C35]"
                          />
                          <span>Optional: Receive information about relevant partner B-Schools.</span>
                        </label>
                      </div>
                    </div>
                  )}
                </div>

                {/* Sticky Footer Controls */}
                <div className="p-5 bg-white border-t border-[#E2DDD2] flex items-center justify-between gap-3">
                  {step > 1 ? (
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3)}
                      className="px-4 py-2.5 rounded-xl border border-[#E2DDD2] bg-[#FAF8F5] text-xs font-bold text-[#172126] flex items-center gap-1.5"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Back</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1 text-[11px] text-[#6B7280]">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#123C35]" />
                      <span>Verified Portal</span>
                    </div>
                  )}

                  {step < 3 ? (
                    <button
                      type="button"
                      onClick={handleNextStep}
                      className="px-6 py-2.5 rounded-xl bg-[#123C35] hover:bg-[#1B544B] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all"
                    >
                      <span>Continue</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#D9F36D]" />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="px-6 py-2.5 rounded-xl bg-[#D9F36D] hover:bg-[#c8e458] disabled:opacity-60 text-[#123C35] text-xs font-extrabold flex items-center gap-2 shadow-sm transition-all"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Submitting Application...</span>
                        </>
                      ) : (
                        <>
                          <span>Submit Application</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  )}
                </div>
              </form>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
