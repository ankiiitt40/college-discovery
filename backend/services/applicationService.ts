import 'server-only';
import crypto from 'crypto';
import { getPrivilegedServerSupabase, isSupabaseConfigured } from '../lib/supabase/serverClient';
import { normalizeToE164 } from '../shared/utils/phone';
import {
  ApplicationCampaign,
  ApplicationFormTemplate,
  ApplicationFormVersion,
  AdmissionPartner,
  AdmissionApplicationRecord,
  ApplicationWorkflowStatus,
  APPLICATION_STATUS_OPTIONS,
  FormSchemaDefinition,
  CampaignCtaLabel,
} from '../shared/types/application.types';
import { STANDARD_PGDM_FORM_SCHEMA, CAP_ASSISTANCE_FORM_SCHEMA } from './defaultFormTemplates';

function isMissingRelationError(err: any): boolean {
  if (!err) return false;
  return err.code === '42P01' || err.code === 'PGRST205' || String(err.message || '').includes('does not exist');
}

/**
 * Generates a unique human-readable application reference e.g. TTP-2026-A8F2B9
 */
function generateApplicationRef(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `TTP-${year}-${suffix}`;
}

/**
 * Protects CSV and XLSX cells against formula injection (=, +, -, @, \t, \r)
 */
export function sanitizeSpreadsheetCell(value: any): string {
  if (value === null || value === undefined) return '';
  const str = typeof value === 'object' ? JSON.stringify(value) : String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

// ============================================================================
// 1. DYNAMIC FORM TEMPLATES & IMMUTABLE VERSIONING
// ============================================================================
export async function listFormTemplates(): Promise<{ templates: ApplicationFormTemplate[]; migrationRequired?: boolean }> {
  if (!isSupabaseConfigured()) return { templates: [] };
  const supabase = getPrivilegedServerSupabase();

  const { data: templates, error } = await supabase
    .from('application_form_templates')
    .select('*')
    .order('updated_at', { ascending: false });

  if (error) {
    if (isMissingRelationError(error)) {
      // Return built-in template presets clearly labeled as unmigrated defaults
      return {
        migrationRequired: true,
        templates: [
          {
            id: 'preset-pgdm-standard',
            name: 'PGDM Standard Application Form',
            slug: 'pgdm-standard-form',
            description: 'Default 3-step PGDM application with conditional entrance exam & work experience fields.',
            heading: 'Direct PGDM Admission Application',
            success_message: 'Your application has been registered with The Top Percentile Admissions Desk.',
            consent_ttp_text: 'I authorize The Top Percentile (TTP) to process my application details and coordinate admissions guidance.',
            consent_partner_text: 'I authorize TTP to share my application profile with the selected college / authorized admission partner.',
            status: 'published',
            current_version_id: 'preset-pgdm-v1',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            latest_version: {
              id: 'preset-pgdm-v1',
              template_id: 'preset-pgdm-standard',
              version_number: 1,
              schema_json: STANDARD_PGDM_FORM_SCHEMA,
              is_published: true,
              published_at: new Date().toISOString(),
              created_at: new Date().toISOString(),
            },
          },
          {
            id: 'preset-cap-assistance',
            name: 'CAP Counselling Assistance Form',
            slug: 'cap-assistance-form',
            description: 'State CET CAP preference & document verification counselling form.',
            heading: 'Request CAP Admission Assistance',
            success_message: 'Your CAP assistance request has been received. A 99.9%ile CET mentor will reach out.',
            consent_ttp_text: 'I authorize The Top Percentile (TTP) to evaluate my CET score and CAP category eligibility.',
            consent_partner_text: 'I consent to receive CAP round preference notifications from TTP.',
            status: 'published',
            current_version_id: 'preset-cap-v1',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            latest_version: {
              id: 'preset-cap-v1',
              template_id: 'preset-cap-assistance',
              version_number: 1,
              schema_json: CAP_ASSISTANCE_FORM_SCHEMA,
              is_published: true,
              published_at: new Date().toISOString(),
              created_at: new Date().toISOString(),
            },
          },
        ],
      };
    }
    throw new Error(`Failed to list form templates: ${error.message}`);
  }

  const { data: versions } = await supabase
    .from('application_form_versions')
    .select('*')
    .order('version_number', { ascending: false });

  const versionMap = new Map<string, ApplicationFormVersion>();
  (versions || []).forEach((v: any) => {
    if (!versionMap.has(v.template_id)) {
      versionMap.set(v.template_id, v as ApplicationFormVersion);
    }
  });

  return {
    templates: (templates || []).map((t: any) => ({
      ...t,
      latest_version: versionMap.get(t.id) || null,
    })),
  };
}

export async function saveAndPublishFormTemplate(params: {
  id?: string;
  name: string;
  slug?: string;
  description?: string;
  heading: string;
  success_message: string;
  consent_ttp_text: string;
  consent_partner_text: string;
  schema_json: FormSchemaDefinition;
  publish: boolean;
  actorId: string;
}): Promise<{ template: ApplicationFormTemplate; version: ApplicationFormVersion }> {
  const supabase = getPrivilegedServerSupabase();
  const cleanSlug =
    params.slug?.trim() ||
    params.name
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');

  // 1. Upsert Template
  let templateId = params.id;
  if (templateId && !templateId.startsWith('preset-')) {
    const { data: updated, error: updErr } = await supabase
      .from('application_form_templates')
      .update({
        name: params.name,
        description: params.description || null,
        heading: params.heading,
        success_message: params.success_message,
        consent_ttp_text: params.consent_ttp_text,
        consent_partner_text: params.consent_partner_text,
        status: params.publish ? 'published' : 'draft',
        updated_at: new Date().toISOString(),
      })
      .eq('id', templateId)
      .select()
      .single();
    if (updErr) throw new Error(updErr.message);
    templateId = updated.id;
  } else {
    const { data: inserted, error: insErr } = await supabase
      .from('application_form_templates')
      .upsert(
        {
          name: params.name,
          slug: cleanSlug,
          description: params.description || null,
          heading: params.heading,
          success_message: params.success_message,
          consent_ttp_text: params.consent_ttp_text,
          consent_partner_text: params.consent_partner_text,
          status: params.publish ? 'published' : 'draft',
          created_by: params.actorId,
        },
        { onConflict: 'slug' }
      )
      .select()
      .single();
    if (insErr) throw new Error(insErr.message);
    templateId = inserted.id;
  }

  // 2. Create a new immutable version number (existing published versions remain untouched!)
  const { data: existingVersions } = await supabase
    .from('application_form_versions')
    .select('version_number')
    .eq('template_id', templateId)
    .order('version_number', { ascending: false })
    .limit(1);

  const nextVersionNumber = existingVersions && existingVersions.length > 0 ? existingVersions[0].version_number + 1 : 1;

  const { data: version, error: verErr } = await supabase
    .from('application_form_versions')
    .insert({
      template_id: templateId,
      version_number: nextVersionNumber,
      schema_json: params.schema_json,
      is_published: params.publish,
      published_at: params.publish ? new Date().toISOString() : null,
      created_by: params.actorId,
    })
    .select()
    .single();

  if (verErr) throw new Error(`Failed to save form version: ${verErr.message}`);

  // 3. Point template current_version_id if published
  if (params.publish) {
    await supabase
      .from('application_form_templates')
      .update({ current_version_id: version.id, status: 'published' })
      .eq('id', templateId);
  }

  const { data: finalTemplate } = await supabase
    .from('application_form_templates')
    .select('*')
    .eq('id', templateId)
    .single();

  return { template: finalTemplate as ApplicationFormTemplate, version: version as ApplicationFormVersion };
}

// ============================================================================
// 2. APPLICATION CAMPAIGNS & PUBLIC CTA RESOLUTION
// ============================================================================
export async function listCampaigns(publicOnly: boolean = false): Promise<{ campaigns: ApplicationCampaign[]; migrationRequired?: boolean }> {
  if (!isSupabaseConfigured()) return { campaigns: [] };
  const supabase = getPrivilegedServerSupabase();

  let query = publicOnly
    ? supabase
        .from('application_campaigns')
        .select(`
          id, name, slug, college_id, programme_id, status, academic_year, start_at, end_at, cta_label, admission_route,
          colleges!inner(name, slug, status),
          programmes!inner(name, degree_type, admission_route, status)
        `)
        .in('status', ['active', 'closed'])
        .eq('colleges.status', 'published')
        .eq('programmes.status', 'published')
        .order('updated_at', { ascending: false })
    : supabase
        .from('application_campaigns')
        .select(`
          *,
          colleges(name, slug),
          programmes(name, degree_type, admission_route),
          admission_partners(name),
          application_form_templates(*),
          application_form_versions(*)
        `)
        .order('updated_at', { ascending: false });

  const { data, error } = await query;
  if (error) {
    if (isMissingRelationError(error)) {
      return { migrationRequired: true, campaigns: [] };
    }
    throw new Error(`Failed to fetch campaigns: ${error.message}`);
  }

  const campaigns: ApplicationCampaign[] = (data || []).map((row: any) => ({
    ...row,
    college_name: row.colleges?.name,
    college_slug: row.colleges?.slug,
    programme_name: row.programmes?.name,
    degree_type: row.programmes?.degree_type,
    admission_route: row.programmes?.admission_route,
    partner_name: row.admission_partners?.name,
    form_template: row.application_form_templates || null,
    form_version: row.application_form_versions || null,
  }));

  return { campaigns };
}

export async function saveCampaign(params: Partial<ApplicationCampaign>): Promise<ApplicationCampaign> {
  const supabase = getPrivilegedServerSupabase();

  const cleanSlug =
    params.slug?.trim() ||
    (params.name || `campaign-${Date.now()}`)
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');

  // Resolve published form_version_id from form_template_id if not passed
  let formVersionId = params.form_version_id;
  if (!formVersionId && params.form_template_id) {
    const { data: tpl } = await supabase
      .from('application_form_templates')
      .select('current_version_id')
      .eq('id', params.form_template_id)
      .maybeSingle();
    formVersionId = tpl?.current_version_id || null;

    if (!formVersionId) {
      const { data: latestVer } = await supabase
        .from('application_form_versions')
        .select('id')
        .eq('template_id', params.form_template_id)
        .order('version_number', { ascending: false })
        .limit(1)
        .maybeSingle();
      formVersionId = latestVer?.id || null;
    }
  }

  const payload = {
    name: params.name,
    slug: cleanSlug,
    college_id: params.college_id,
    programme_id: params.programme_id,
    academic_year: params.academic_year || '2026-2027',
    form_template_id: params.form_template_id,
    form_version_id: formVersionId,
    partner_id: params.partner_id || null,
    cta_label: params.cta_label || 'Apply Now',
    start_date: params.start_date || null,
    end_date: params.end_date || null,
    official_apply_url: params.official_apply_url || null,
    require_login: Boolean(params.require_login),
    submission_limit: params.submission_limit || null,
    status: params.status || 'active',
    assigned_counsellor_id: params.assigned_counsellor_id || null,
    placements: params.placements || ['card', 'profile', 'applications'],
    updated_at: new Date().toISOString(),
  };

  if (params.id) {
    const { data, error } = await supabase
      .from('application_campaigns')
      .update(payload)
      .eq('id', params.id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as ApplicationCampaign;
  }

  const { data, error } = await supabase
    .from('application_campaigns')
    .upsert(payload, { onConflict: 'slug' })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as ApplicationCampaign;
}

// ============================================================================
// 3. ADMISSION PARTNERS DIRECTORY
// ============================================================================
export async function listPartners(): Promise<{ partners: AdmissionPartner[]; migrationRequired?: boolean }> {
  if (!isSupabaseConfigured()) return { partners: [] };
  const supabase = getPrivilegedServerSupabase();
  const { data, error } = await supabase
    .from('admission_partners')
    .select('*')
    .order('name', { ascending: true });

  if (error) {
    if (isMissingRelationError(error)) return { migrationRequired: true, partners: [] };
    throw new Error(error.message);
  }
  return { partners: (data || []) as AdmissionPartner[] };
}

export async function savePartner(params: Partial<AdmissionPartner>): Promise<AdmissionPartner> {
  const supabase = getPrivilegedServerSupabase();
  const payload = {
    name: params.name,
    organization_type: params.organization_type || 'College',
    contact_person: params.contact_person || 'Admissions Office',
    email: params.email?.trim().toLowerCase(),
    phone: params.phone || null,
    status: params.status || 'active',
    allowed_export_fields: params.allowed_export_fields || [
      'application_ref',
      'applicant_name',
      'applicant_email',
      'applicant_phone_e164',
      'entrance_exam',
      'entrance_percentile',
      'answers_json',
      'created_at',
    ],
    contract_reference: params.contract_reference || null,
    internal_notes: params.internal_notes || null,
    updated_at: new Date().toISOString(),
  };

  if (params.id) {
    const { data, error } = await supabase
      .from('admission_partners')
      .update(payload)
      .eq('id', params.id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as AdmissionPartner;
  }

  const { data, error } = await supabase
    .from('admission_partners')
    .insert(payload)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as AdmissionPartner;
}

// ============================================================================
// 4. STUDENT APPLICATION SUBMISSION (SERVER-ENFORCED VALIDATION & DEDUP)
// ============================================================================
export async function submitStudentApplication(params: {
  userId?: string | null;
  campaignId?: string | null;
  formVersionId?: string | null;
  collegeId: string;
  programmeId: string;
  applicantName: string;
  applicantPhone: string;
  applicantEmail: string;
  applicantCity?: string;
  applicantState?: string;
  entranceExam?: string;
  entrancePercentile?: number | null;
  answersJson: Record<string, any>;
  consentTtpProcessing: boolean;
  consentPartnerSharing: boolean;
  consentTtpPromo: boolean;
  consentOtherPromo: boolean;
  attribution: {
    sourcePage?: string;
    ctaPlacement?: string;
    utmSource?: string;
    utmMedium?: string;
    utmCampaign?: string;
    referralCode?: string;
  };
  ipAddress: string;
  userAgent: string;
}): Promise<{
  application: AdmissionApplicationRecord | null;
  isDuplicate: boolean;
  message: string;
}> {
  const supabase = getPrivilegedServerSupabase();

  // 1. Strict Phone E.164 & Email Normalization
  const e164Phone = normalizeToE164(params.applicantPhone);
  if (!e164Phone) {
    throw new Error('VALIDATION_ERROR: Please provide a valid 10-digit Indian mobile number.');
  }
  const cleanEmail = params.applicantEmail.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('VALIDATION_ERROR: Please provide a valid email address.');
  }
  if (!params.consentTtpProcessing) {
    throw new Error('VALIDATION_ERROR: Explicit consent to process your application via TTP is required.');
  }

  // 2. Resolve or Auto-create Default Campaign if direct programme submission without explicit campaignId
  let resolvedCampaignId = params.campaignId;
  let resolvedFormVersionId: string | null = null;
  let campaignAcademicYear = '2026-2027';
  let partnerName = 'Institutional Admissions Office';
  let consentWording = 'I authorize TTP to process my application details and coordinate admissions guidance.';

  if (resolvedCampaignId && !resolvedCampaignId.startsWith('virtual-')) {
    const { data: camp } = await supabase
      .from('application_campaigns')
      .select('*, admission_partners(name), application_form_templates(consent_ttp_text, consent_partner_text), application_form_versions(id, schema_json)')
      .eq('id', resolvedCampaignId)
      .maybeSingle();

    if (!camp) throw new Error('CAMPAIGN_NOT_FOUND: Selected application campaign is invalid or no longer exists.');
    if (camp.status !== 'active') {
      throw new Error(`CAMPAIGN_UNAVAILABLE: Applications for "${camp.name}" are currently ${camp.status}.`);
    }
    if (camp.college_id !== params.collegeId || camp.programme_id !== params.programmeId) {
      throw new Error('VALIDATION_ERROR: Submitted college or programme does not match the selected campaign.');
    }
    const nowMs = Date.now();
    if (camp.start_at && new Date(camp.start_at).getTime() > nowMs) {
      throw new Error('CAMPAIGN_UNAVAILABLE: Applications for this campaign have not opened yet.');
    }
    if (camp.end_at && new Date(camp.end_at).getTime() < nowMs) {
      throw new Error('CAMPAIGN_UNAVAILABLE: Applications for this campaign have closed.');
    }
    if (camp.require_login && !params.userId) {
      throw new Error('AUTH_REQUIRED: Please sign in to apply to this campaign.');
    }

    resolvedFormVersionId = camp.form_version_id || camp.application_form_versions?.id;
    campaignAcademicYear = camp.academic_year || '2026-2027';
    if (camp.admission_partners?.name) partnerName = camp.admission_partners.name;
    if (camp.application_form_templates?.consent_ttp_text) {
      consentWording = camp.application_form_templates.consent_ttp_text;
    }

    // Server-side validation against immutable form version fields
    const schema: FormSchemaDefinition | undefined = camp.application_form_versions?.schema_json;
    if (schema && Array.isArray(schema.fields)) {
      for (const field of schema.fields) {
        if (!field.required) continue;
        // Skip validation if conditional field is currently hidden
        if (field.condition) {
          const depVal = String(params.answersJson?.[field.condition.dependsOnFieldKey] ?? '');
          if (field.condition.operator === 'equals' && depVal !== field.condition.value) continue;
          if (field.condition.operator === 'not_equals' && depVal === field.condition.value) continue;
        }
        const val = params.answersJson?.[field.key];
        if (val === undefined || val === null || String(val).trim() === '') {
          throw new Error(`VALIDATION_ERROR: Required field "${field.label}" is missing.`);
        }
      }
    }
  } else {
    // Check if an active campaign already exists for this programme, else bootstrap one cleanly
    const { data: existingCamp } = await supabase
      .from('application_campaigns')
      .select('id, form_version_id, academic_year, status')
      .eq('college_id', params.collegeId)
      .eq('programme_id', params.programmeId)
      .eq('status', 'active')
      .maybeSingle();

    if (existingCamp) {
      resolvedCampaignId = existingCamp.id;
      resolvedFormVersionId = existingCamp.form_version_id;
      campaignAcademicYear = existingCamp.academic_year;
    } else {
      throw new Error('VALIDATION_ERROR: Applications for this programme are currently closed.');
    }
  }

  // Common Form Version Validation across BOTH explicit and programme-resolved campaign paths
  if (params.formVersionId && resolvedFormVersionId && params.formVersionId !== resolvedFormVersionId) {
    throw new Error('VALIDATION_ERROR: Application form version has been updated. Please refresh and review the latest form.');
  }

  // 3. Check for Existing Application by (campaign_id, applicant_phone_e164)
  const { data: existingApp } = await supabase
    .from('admission_applications')
    .select('*')
    .eq('campaign_id', resolvedCampaignId!)
    .eq('applicant_phone_e164', e164Phone)
    .maybeSingle();

  if (existingApp) {
    const isVerifiedOwner = Boolean(params.userId && existingApp.user_id && existingApp.user_id === params.userId);
    return {
      application: isVerifiedOwner ? (existingApp as AdmissionApplicationRecord) : null,
      isDuplicate: true,
      message: isVerifiedOwner
        ? `An active application (${existingApp.application_ref}) already exists for this campaign.`
        : 'An application may already exist for these details. Please sign in or contact admissions support.',
    };
  }

  // 4. Protect Existing Student Identity: only upsert when authenticated; for guests, insert-if-not-exists without overwriting
  const { data: studentRow } = await supabase
    .from('students')
    .upsert(
      {
        phone_number: e164Phone,
        full_name: params.applicantName.trim(),
        email: cleanEmail,
        city: params.applicantCity?.trim() || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'phone_number', ignoreDuplicates: true }
    )
    .select('id')
    .maybeSingle();

  // 5. Execute Transactional Application + Consent + Status History Persistence via PostgreSQL RPC
  const appRef = generateApplicationRef();
  const { data: txResult, error: txErr } = await supabase.rpc('submit_student_application_tx', {
    p_application_ref: appRef,
    p_user_id: params.userId || null,
    p_student_id: studentRow?.id || null,
    p_campaign_id: resolvedCampaignId!,
    p_college_id: params.collegeId,
    p_programme_id: params.programmeId,
    p_form_version_id: resolvedFormVersionId!,
    p_academic_year: campaignAcademicYear,
    p_applicant_name: params.applicantName.trim(),
    p_applicant_phone_e164: e164Phone,
    p_applicant_email: cleanEmail,
    p_applicant_city: params.applicantCity?.trim() || null,
    p_applicant_state: params.applicantState?.trim() || null,
    p_entrance_exam: params.entranceExam || params.answersJson?.primary_entrance_exam || null,
    p_entrance_percentile:
      params.entrancePercentile ??
      (params.answersJson?.cet_percentile || params.answersJson?.cat_percentile || params.answersJson?.cmat_percentile
        ? Number(params.answersJson?.cet_percentile || params.answersJson?.cat_percentile || params.answersJson?.cmat_percentile)
        : null),
    p_answers_json: params.answersJson || {},
    p_source_page: params.attribution?.sourcePage || 'colleges',
    p_utm_source: params.attribution?.utmSource || null,
    p_utm_medium: params.attribution?.utmMedium || null,
    p_utm_campaign: params.attribution?.utmCampaign || null,
    p_referral_code: params.attribution?.referralCode || null,
    p_idempotency_key: null,
    p_consent_ttp_processing: Boolean(params.consentTtpProcessing),
    p_consent_partner_sharing: Boolean(params.consentPartnerSharing),
    p_consent_ttp_promo: Boolean(params.consentTtpPromo),
    p_consent_other_promo: Boolean(params.consentOtherPromo),
    p_consent_version: 'v1.0',
    p_consent_wording: consentWording,
    p_recipient_name: params.consentPartnerSharing ? partnerName : 'TTP Admissions Desk Only',
    p_ip_address: params.ipAddress,
    p_user_agent: params.userAgent,
  });

  if (txErr) {
    if (txErr.code === '23505') {
      const { data: raceExisting } = await supabase
        .from('admission_applications')
        .select('*')
        .eq('campaign_id', resolvedCampaignId!)
        .eq('applicant_phone_e164', e164Phone)
        .maybeSingle();
      if (raceExisting) {
        const isVerifiedOwner = Boolean(params.userId && raceExisting.user_id && raceExisting.user_id === params.userId);
        return {
          application: isVerifiedOwner ? (raceExisting as AdmissionApplicationRecord) : null,
          isDuplicate: true,
          message: isVerifiedOwner
            ? `Application ${raceExisting.application_ref} was already recorded.`
            : 'An application may already exist for these details. Please sign in or contact admissions support.',
        };
      }
    }
    throw new Error(`Failed to submit application: ${txErr.message}`);
  }

  const createdApp = (txResult as any)?.application as AdmissionApplicationRecord;
  if (!createdApp?.id) {
    throw new Error('Failed to submit application: transactional RPC returned no application record.');
  }

  await supabase.from('application_events').insert({
    event_type: 'form_submitted',
    college_id: params.collegeId,
    programme_id: params.programmeId,
    campaign_id: resolvedCampaignId!,
    user_id: params.userId || null,
    source_page: params.attribution?.sourcePage || 'colleges',
    cta_placement: params.attribution?.ctaPlacement || 'card',
    utm_source: params.attribution?.utmSource || null,
    utm_medium: params.attribution?.utmMedium || null,
    utm_campaign: params.attribution?.utmCampaign || null,
  });

  // 8. Mirror into student_applications tracker if student is authenticated (never overwrite existing advanced progress)
  if (params.userId) {
    await supabase.from('student_applications').upsert(
      {
        user_id: params.userId,
        college_id: params.collegeId,
        programme_id: params.programmeId,
        status: 'Applied',
        application_number: appRef,
        applied_date: new Date().toISOString().split('T')[0],
        notes: `Submitted via TTP (${appRef})`,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,college_id,programme_id', ignoreDuplicates: true }
    );
  }

  return {
    application: createdApp as AdmissionApplicationRecord,
    isDuplicate: false,
    message: `Application ${appRef} submitted successfully!`,
  };
}

// ============================================================================
// 5. ADMIN CRM LISTING, DETAILS, STATUS UPDATES & NOTES
// ============================================================================
export async function listAdminApplications(filters: {
  collegeId?: string;
  programmeId?: string;
  campaignId?: string;
  status?: string;
  sharingStatus?: string;
  search?: string;
  page?: number;
  limit?: number;
}): Promise<{
  applications: AdmissionApplicationRecord[];
  totalCount: number;
  summaryStats: { total: number; newToday: number; qualified: number; shared: number; admitted: number };
  migrationRequired?: boolean;
}> {
  const supabase = getPrivilegedServerSupabase();
  const page = Math.max(1, filters.page || 1);
  const limit = Math.min(100, Math.max(1, filters.limit || 25));
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let query = supabase
    .from('admission_applications')
    .select(
      `
      *,
      colleges(name, slug),
      programmes(name, degree_type),
      application_campaigns(name, official_apply_url),
      application_consents(consent_ttp_processing, consent_partner_sharing, consent_ttp_promo, consent_other_promo, granted_at, consent_version)
    `,
      { count: 'exact' }
    )
    .order('created_at', { ascending: false })
    .range(from, to);

  if (filters.collegeId) query = query.eq('college_id', filters.collegeId);
  if (filters.programmeId) query = query.eq('programme_id', filters.programmeId);
  if (filters.campaignId) query = query.eq('campaign_id', filters.campaignId);
  if (filters.status && filters.status !== 'ALL') query = query.eq('status', filters.status);
  if (filters.sharingStatus && filters.sharingStatus !== 'ALL') query = query.eq('sharing_status', filters.sharingStatus);
  if (filters.search) {
    const q = filters.search.trim();
    query = query.or(`applicant_name.ilike.%${q}%,applicant_email.ilike.%${q}%,applicant_phone_e164.ilike.%${q}%,application_ref.ilike.%${q}%`);
  }

  const { data, count, error } = await query;
  if (error) {
    if (isMissingRelationError(error)) {
      return {
        migrationRequired: true,
        applications: [],
        totalCount: 0,
        summaryStats: { total: 0, newToday: 0, qualified: 0, shared: 0, admitted: 0 },
      };
    }
    throw new Error(`Failed to fetch applications: ${error.message}`);
  }

  // Compute aggregate stats safely
  const { data: allStatuses } = await supabase.from('admission_applications').select('status, sharing_status, created_at');
  const todayStr = new Date().toISOString().split('T')[0];
  const summaryStats = {
    total: allStatuses?.length || 0,
    newToday: (allStatuses || []).filter((r: any) => String(r.created_at).startsWith(todayStr)).length,
    qualified: (allStatuses || []).filter((r: any) => r.status === 'Qualified' || r.status === 'Ready to Share').length,
    shared: (allStatuses || []).filter((r: any) => r.sharing_status === 'Shared' || r.status === 'Shared with Partner').length,
    admitted: (allStatuses || []).filter((r: any) => r.status === 'Admission Confirmed').length,
  };

  const applications: AdmissionApplicationRecord[] = (data || []).map((row: any) => ({
    ...row,
    college_name: row.colleges?.name,
    college_slug: row.colleges?.slug,
    programme_name: row.programmes?.name,
    degree_type: row.programmes?.degree_type,
    campaign_name: row.application_campaigns?.name,
    official_apply_url: row.application_campaigns?.official_apply_url,
    consent: Array.isArray(row.application_consents) ? row.application_consents[0] || null : row.application_consents || null,
  }));

  return { applications, totalCount: count || 0, summaryStats };
}

export async function updateApplicationWorkflowStatus(params: {
  applicationId: string;
  newStatus: ApplicationWorkflowStatus;
  actorId: string;
  actorName: string;
  note?: string;
}): Promise<AdmissionApplicationRecord> {
  if (!APPLICATION_STATUS_OPTIONS.includes(params.newStatus)) {
    throw new Error('INVALID_STATUS: Unsupported workflow status.');
  }

  const supabase = getPrivilegedServerSupabase();
  const { data: current, error: curErr } = await supabase
    .from('admission_applications')
    .select('id, status, college_id, programme_id, campaign_id')
    .eq('id', params.applicationId)
    .single();

  if (curErr || !current) throw new Error('APPLICATION_NOT_FOUND');

  const updates: Record<string, any> = {
    status: params.newStatus,
    updated_at: new Date().toISOString(),
  };

  if (params.newStatus === 'Shared with Partner') {
    updates.sharing_status = 'Shared';
  }

  const { data: updated, error: updErr } = await supabase
    .from('admission_applications')
    .update(updates)
    .eq('id', params.applicationId)
    .select()
    .single();

  if (updErr) throw new Error(updErr.message);

  await supabase.from('application_status_history').insert({
    application_id: params.applicationId,
    previous_status: current.status,
    new_status: params.newStatus,
    changed_by: params.actorId,
    changed_by_name: params.actorName,
    note: params.note || null,
  });

  if (['Qualified', 'Shared with Partner', 'Official Application Submitted', 'Admission Confirmed'].includes(params.newStatus)) {
    const eventMap: Record<string, string> = {
      Qualified: 'qualified',
      'Shared with Partner': 'shared',
      'Official Application Submitted': 'official_submitted',
      'Admission Confirmed': 'admitted',
    };
    await supabase.from('application_events').insert({
      event_type: eventMap[params.newStatus],
      college_id: current.college_id,
      programme_id: current.programme_id,
      campaign_id: current.campaign_id,
    });
  }

  return updated as AdmissionApplicationRecord;
}

// ============================================================================
// 6. PARTNER EXPORT CENTRE (XLSX + CSV WITH CONSENT & FORMULA INJECTION GUARD)
// ============================================================================
export async function prepareApplicationExportData(params: {
  actorId: string;
  actorEmail: string;
  partnerId?: string | null;
  campaignId?: string | null;
  applicationIds?: string[];
  format: 'xlsx' | 'csv';
  selectedFields: string[];
  excludeAlreadyShared: boolean;
  requirePartnerConsent: boolean;
}): Promise<{
  fieldsList: string[];
  fieldLabels: Record<string, string>;
  sanitizedRows: Record<string, string>[];
  csvBuffer: Buffer | null;
  filename: string;
  contentType: string;
  exportRecord: any;
  recordCount: number;
}> {
  const supabase = getPrivilegedServerSupabase();

  // 1. Validate Partner Authorization & Allowed Fields
  let allowedFields = new Set(params.selectedFields);
  let partnerName = 'Internal_Admin_Export';
  if (params.partnerId) {
    const { data: partner } = await supabase
      .from('admission_partners')
      .select('*')
      .eq('id', params.partnerId)
      .single();
    if (!partner) throw new Error('PARTNER_NOT_FOUND');
    if (partner.status !== 'active') throw new Error('PARTNER_INACTIVE: Cannot export to inactive partner.');
    partnerName = partner.name.replace(/[^\w-]/g, '_');

    const partnerWhitelist = new Set<string>(partner.allowed_export_fields || []);
    allowedFields = new Set(params.selectedFields.filter((f) => partnerWhitelist.has(f)));
  }

  // Strictly prohibit exporting internal counselor notes or hidden fields in partner exports
  allowedFields.delete('internal_notes');
  allowedFields.delete('counselor_notes');

  if (allowedFields.size === 0) {
    throw new Error('EXPORT_VALIDATION_ERROR: No permitted export columns selected.');
  }

  // 2. Bounded Query with Consent Verification
  let query = supabase
    .from('admission_applications')
    .select(
      `
      *,
      colleges(name, short_code),
      programmes(name, degree_type),
      application_campaigns(name),
      application_consents!inner(consent_ttp_processing, consent_partner_sharing, withdrawn_at)
    `
    )
    .order('created_at', { ascending: false })
    .limit(2000);

  if (params.applicationIds && params.applicationIds.length > 0) {
    query = query.in('id', params.applicationIds);
  }
  if (params.campaignId) {
    query = query.eq('campaign_id', params.campaignId);
  }
  if (params.excludeAlreadyShared) {
    query = query.neq('sharing_status', 'Shared');
  }
  if (params.requirePartnerConsent || params.partnerId) {
    query = query.eq('application_consents.consent_partner_sharing', true);
    query = query.is('application_consents.withdrawn_at', null);
    query = query.neq('status', 'Withdrawn');
  }

  const { data: rows, error } = await query;
  if (error) throw new Error(`Export query failed: ${error.message}`);

  let exportRows = rows || [];

  // Enforce partner_programme_mappings authorization when exporting for a specific partner
  if (params.partnerId) {
    const { data: mappings, error: mapErr } = await supabase
      .from('partner_programme_mappings')
      .select('college_id, programme_id')
      .eq('partner_id', params.partnerId)
      .eq('is_active', true);

    if (mapErr) {
      throw new Error(`Partner authorization check failed: ${mapErr.message}`);
    }

    const allowedPairs = new Set(
      (mappings || []).map((m: any) => `${m.college_id}:${m.programme_id}`)
    );
    exportRows = exportRows.filter((r: any) => allowedPairs.has(`${r.college_id}:${r.programme_id}`));
  }
  const fieldsList = Array.from(allowedFields);

  const FIELD_LABELS: Record<string, string> = {
    application_ref: 'Application ID',
    applicant_name: 'Student Name',
    applicant_email: 'Email Address',
    applicant_phone_e164: 'Mobile Number',
    applicant_city: 'City',
    college_name: 'College',
    programme_name: 'Programme',
    academic_year: 'Academic Year',
    entrance_exam: 'Entrance Exam',
    entrance_percentile: 'Percentile',
    status: 'Status',
    answers_json: 'Form Answers',
    created_at: 'Submitted On',
  };

  const mapRowValue = (app: any, key: string): string => {
    if (key === 'college_name') return sanitizeSpreadsheetCell(app.colleges?.name || '');
    if (key === 'programme_name') return sanitizeSpreadsheetCell(app.programmes?.name || '');
    return sanitizeSpreadsheetCell(app[key]);
  };

  const sanitizedRows = exportRows.map((app: any) => {
    const rowObj: Record<string, string> = {};
    fieldsList.forEach((f) => {
      rowObj[f] = mapRowValue(app, f);
    });
    return rowObj;
  });

  const dateStamp = new Date().toISOString().split('T')[0];
  const exportRef = `EXP-${new Date().getFullYear()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

  let csvBuffer: Buffer | null = null;
  if (params.format === 'csv') {
    const escapeCsv = (s: string) => `"${String(s).replace(/"/g, '""')}"`;
    const headerLine = fieldsList.map((f) => escapeCsv(FIELD_LABELS[f] || f)).join(',');
    const dataLines = sanitizedRows.map((r) => fieldsList.map((f) => escapeCsv(r[f] || '')).join(','));
    csvBuffer = Buffer.from([headerLine, ...dataLines].join('\r\n'), 'utf8');
  }

  // Record Export Audit History (Status starts as 'Exported', NOT 'Shared', until admin confirms sharing)
  const { data: exportRecord, error: exportInsertErr } = await supabase
    .from('application_exports')
    .insert({
      export_ref: exportRef,
      exported_by: params.actorId,
      exported_by_email: params.actorEmail,
      partner_id: params.partnerId || null,
      campaign_id: params.campaignId || null,
      export_format: params.format,
      selected_fields: fieldsList,
      filters_json: {
        excludeAlreadyShared: params.excludeAlreadyShared,
        requirePartnerConsent: params.requirePartnerConsent,
      },
      record_count: exportRows.length,
      sharing_status: 'Exported',
    })
    .select()
    .single();

  if (exportInsertErr || !exportRecord) {
    throw new Error(`Export audit persistence failed: ${exportInsertErr?.message || 'missing record'}`);
  }

  if (exportRows.length > 0) {
    const items = exportRows.map((app: any) => ({
      export_id: exportRecord.id,
      application_id: app.id,
    }));
    const { error: itemsInsertErr } = await supabase.from('application_export_items').insert(items);
    if (itemsInsertErr) {
      throw new Error(`Export item audit persistence failed: ${itemsInsertErr.message}`);
    }

    await supabase
      .from('admission_applications')
      .update({ sharing_status: 'Exported' })
      .in(
        'id',
        exportRows.map((r: any) => r.id)
      )
      .eq('sharing_status', 'Not Shared');
  }

  return {
    fieldsList,
    fieldLabels: FIELD_LABELS,
    sanitizedRows,
    csvBuffer,
    filename: `TTP_${partnerName}_${exportRef}_${dateStamp}.${params.format}`,
    contentType:
      params.format === 'xlsx'
        ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        : 'text/csv; charset=utf-8',
    exportRecord,
    recordCount: exportRows.length,
  };
}

export async function confirmExportShared(exportId: string, actorId: string): Promise<void> {
  const supabase = getPrivilegedServerSupabase();
  const { error: exportErr } = await supabase
    .from('application_exports')
    .update({
      sharing_status: 'Shared',
      shared_confirmed_at: new Date().toISOString(),
      shared_confirmed_by: actorId,
    })
    .eq('id', exportId);

  if (exportErr) {
    throw new Error(`Failed to confirm export delivery: ${exportErr.message}`);
  }

  const { data: items, error: itemsErr } = await supabase
    .from('application_export_items')
    .select('application_id')
    .eq('export_id', exportId);

  if (itemsErr) {
    throw new Error(`Failed to load export items: ${itemsErr.message}`);
  }

  if (items && items.length > 0) {
    const { error: appUpdateErr } = await supabase
      .from('admission_applications')
      .update({ sharing_status: 'Shared' })
      .in(
        'id',
        items.map((i: any) => i.application_id)
      );
    if (appUpdateErr) {
      throw new Error(`Failed to update application sharing status: ${appUpdateErr.message}`);
    }
  }
}

export async function getFunnelAnalytics() {
  if (!isSupabaseConfigured()) return { funnel: [], migrationRequired: true };
  const supabase = getPrivilegedServerSupabase();

  const { data: events, error } = await supabase.from('application_events').select('event_type');
  if (error) {
    if (isMissingRelationError(error)) return { funnel: [], migrationRequired: true };
    throw new Error(error.message);
  }

  const counts: Record<string, number> = {};
  (events || []).forEach((e: any) => {
    counts[e.event_type] = (counts[e.event_type] || 0) + 1;
  });

  const { data: apps } = await supabase.from('admission_applications').select('status, sharing_status');
  const appRows = apps || [];

  return {
    funnel: [
      { stage: 'CTA Impressions', count: counts['cta_impression'] || 0 },
      { stage: 'Apply Clicks', count: counts['apply_click'] || 0 },
      { stage: 'Form Started', count: counts['form_start'] || 0 },
      { stage: 'Submitted', count: appRows.length },
      { stage: 'Qualified', count: appRows.filter((a: any) => ['Qualified', 'Ready to Share', 'Shared with Partner', 'Official Application Submitted', 'Interview Scheduled', 'Offer Received', 'Admission Confirmed'].includes(a.status)).length },
      { stage: 'Shared with Partner', count: appRows.filter((a: any) => a.sharing_status === 'Shared' || a.status === 'Shared with Partner').length },
      { stage: 'Official Applied', count: appRows.filter((a: any) => ['Official Application Submitted', 'Interview Scheduled', 'Offer Received', 'Admission Confirmed'].includes(a.status)).length },
      { stage: 'Admitted', count: appRows.filter((a: any) => a.status === 'Admission Confirmed').length },
    ],
  };
}
