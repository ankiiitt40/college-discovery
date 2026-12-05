import 'server-only';

import {
  CollegeWithDetails,
  Programme,
  Cutoff,
  AdmissionCycle,
  LeadRecord,
  LeadStatus,
  PublishingStatus,
} from '@shared/types/database.types';
import { getPrivilegedServerSupabase, isSupabaseConfigured } from '../lib/supabase/serverClient';
import { BENCHMARK_COLLEGES } from './collegeService';
import { normalizeToE164, toDisplayPhone } from '../shared/utils/phone';

export interface TickerNotification {
  id: string;
  badge: string;
  text: string;
  linkUrl: string;
  isActive: boolean;
  expiresAt: string | null;
}

export interface AuditLog {
  id: string;
  actor: string;
  action: string;
  entity: string;
  entityId: string;
  details: string;
  timestamp: string;
}

// Strict dev-only memory fallback ONLY when Supabase credentials are not configured
const localDevColleges: CollegeWithDetails[] = [...BENCHMARK_COLLEGES];
const localDevTickers: TickerNotification[] = [
  {
    id: 'ticker-1',
    badge: 'LIVE UPDATE',
    text: 'DTE Maharashtra CAP Admissions Round 1 Cutoff Analysis released for 2024-25',
    linkUrl: '/cap-admissions',
    isActive: true,
    expiresAt: null,
  },
  {
    id: 'ticker-2',
    badge: 'CLOSING SOON',
    text: 'WeSchool Welingkar PGDM Phase 2 Application deadline approaching on 31 Jan',
    linkUrl: '/open-applications',
    isActive: true,
    expiresAt: null,
  },
  {
    id: 'ticker-3',
    badge: 'VERIFIED',
    text: 'JBIMS Mumbai 2024 Final Placement Report verified with Avg CTC of 28.02 LPA',
    linkUrl: '/colleges/jbims-mumbai',
    isActive: true,
    expiresAt: null,
  },
];
const localDevLeads: LeadRecord[] = [];
const localDevAuditLogs: AuditLog[] = [];

function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}

function assertDatabaseConfigured(operation: string): void {
  if (isProduction() && !isSupabaseConfigured()) {
    throw new Error(
      `FATAL_DATABASE_CONFIG_ERROR: Cannot execute ${operation} in production without configured Supabase credentials.`
    );
  }
}

export async function recordAuditAsync(
  actor: string,
  action: string,
  entity: string,
  entityId: string,
  details: string
): Promise<void> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = getPrivilegedServerSupabase();
      const { error } = await supabase.from('platform_audit_logs').insert([
        {
          actor_email: actor,
          actor_role: 'admin',
          action,
          resource_type: entity,
          resource_id: entityId,
          details: { message: details },
        },
      ]);
      if (error) console.error('Failed to persist platform audit log:', error.message);
      return;
    } catch (e) {
      console.error('Audit logging failure:', e);
      return;
    }
  }

  localDevAuditLogs.unshift({
    id: `audit-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    actor,
    action,
    entity,
    entityId,
    details,
    timestamp: new Date().toISOString(),
  });
}

export function recordAudit(actor: string, action: string, entity: string, entityId: string, details: string) {
  recordAuditAsync(actor, action, entity, entityId, details).catch(() => {});
}

export async function getAuditLogsAsync(limit: number = 50): Promise<AuditLog[]> {
  assertDatabaseConfigured('getAuditLogsAsync');

  if (isSupabaseConfigured()) {
    const supabase = getPrivilegedServerSupabase();
    const { data, error } = await supabase
      .from('platform_audit_logs')
      .select('id, actor_email, action, resource_type, resource_id, details, created_at')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      throw new Error(`DATABASE_QUERY_ERROR: Failed to fetch audit logs: ${error.message}`);
    }

    return (data || []).map((row: any) => ({
      id: row.id,
      actor: row.actor_email || 'System',
      action: row.action,
      entity: row.resource_type,
      entityId: row.resource_id || '',
      details: typeof row.details === 'object' ? row.details?.message || JSON.stringify(row.details) : String(row.details || ''),
      timestamp: row.created_at,
    }));
  }

  return [...localDevAuditLogs];
}

// ============================================================================
// COLLEGES & PROGRAMMES SERVICE (AUTHORITATIVE SUPABASE POSTGRESQL)
// ============================================================================

/**
 * Lightweight summary projection for Admin tables (avoids transferring deep nested cutoff/placement trees).
 */
export async function getCollegesSummaryAsync(includeArchived: boolean = false): Promise<CollegeWithDetails[]> {
  assertDatabaseConfigured('getCollegesSummaryAsync');

  if (isSupabaseConfigured()) {
    const supabase = getPrivilegedServerSupabase();
    let query = supabase
      .from('colleges')
      .select(`
        id,
        name,
        slug,
        short_code,
        city,
        state,
        logo_url,
        banner_url,
        accreditation,
        is_featured,
        status,
        ttp_take_strengths,
        ttp_take_considerations,
        youtube_video_ids,
        website_url,
        created_at,
        updated_at,
        programmes:programmes(id, college_id, name, slug, degree_type, admission_route, total_fees_inr, status)
      `)
      .order('created_at', { ascending: false });

    if (!includeArchived) {
      query = query.neq('status', 'archived');
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(`DATABASE_QUERY_ERROR: Failed to load colleges summary: ${error.message}`);
    }

    return (data || []) as unknown as CollegeWithDetails[];
  }

  if (includeArchived) return [...localDevColleges];
  return localDevColleges.filter((c) => c.status !== 'archived');
}

export async function getAllCollegesAsync(includeArchived: boolean = false): Promise<CollegeWithDetails[]> {
  assertDatabaseConfigured('getAllCollegesAsync');

  if (isSupabaseConfigured()) {
    const supabase = getPrivilegedServerSupabase();
    let query = supabase
      .from('colleges')
      .select(`
        *,
        programmes:programmes(
          *,
          cutoffs:cutoffs(*),
          admission_cycles:admission_cycles(*),
          placement_reports:placement_reports(*)
        ),
        placements:placement_reports(*),
        partnerships:partnerships(*)
      `)
      .order('created_at', { ascending: false });

    if (!includeArchived) {
      query = query.neq('status', 'archived');
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(`DATABASE_QUERY_ERROR: Failed to load colleges: ${error.message}`);
    }

    return (data || []).map((c: any) => ({
      ...c,
      partnership: c.partnerships && c.partnerships[0] ? c.partnerships[0] : null,
    })) as CollegeWithDetails[];
  }

  if (includeArchived) return [...localDevColleges];
  return localDevColleges.filter((c) => c.status !== 'archived');
}

export async function getCollegeByIdAsync(id: string): Promise<CollegeWithDetails | null> {
  assertDatabaseConfigured('getCollegeByIdAsync');

  if (isSupabaseConfigured()) {
    const supabase = getPrivilegedServerSupabase();
    const { data, error } = await supabase
      .from('colleges')
      .select(`
        *,
        programmes:programmes(
          *,
          cutoffs:cutoffs(*),
          admission_cycles:admission_cycles(*),
          placement_reports:placement_reports(*)
        ),
        placements:placement_reports(*),
        partnerships:partnerships(*)
      `)
      .eq('id', id)
      .maybeSingle();

    if (error) {
      throw new Error(`DATABASE_QUERY_ERROR: ${error.message}`);
    }

    if (!data) return null;

    return {
      ...data,
      partnership: data.partnerships && data.partnerships[0] ? data.partnerships[0] : null,
    } as CollegeWithDetails;
  }

  return localDevColleges.find((c) => c.id === id) || null;
}

export function getCollegeById(id: string): CollegeWithDetails | null {
  return localDevColleges.find((c) => c.id === id) || null;
}

export async function saveCollege(
  collegeData: Partial<CollegeWithDetails>,
  actor: string = 'Admin'
): Promise<CollegeWithDetails> {
  assertDatabaseConfigured('saveCollege');

  const generateSlug = (name: string) =>
    name
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');

  const cleanName = (collegeData.name || 'New College').trim();
  const cleanSlug = collegeData.slug?.trim() || generateSlug(cleanName);

  if (isSupabaseConfigured()) {
    const supabase = getPrivilegedServerSupabase();

    // Update existing database row if authoritative ID is provided
    if (collegeData.id && /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(collegeData.id)) {
      const { data: updatedRow, error: updErr } = await supabase
        .from('colleges')
        .update({
          name: cleanName,
          slug: cleanSlug,
          short_code: collegeData.short_code ?? null,
          city: collegeData.city || 'Mumbai',
          state: collegeData.state || 'Maharashtra',
          logo_url: collegeData.logo_url ?? undefined,
          banner_url: collegeData.banner_url ?? undefined,
          accreditation: collegeData.accreditation ?? undefined,
          is_featured: Boolean(collegeData.is_featured),
          status: (collegeData.status as PublishingStatus) || 'published',
          ttp_take_strengths: collegeData.ttp_take_strengths || [],
          ttp_take_considerations: collegeData.ttp_take_considerations || [],
          youtube_video_ids: collegeData.youtube_video_ids || [],
          website_url: collegeData.website_url ?? null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', collegeData.id)
        .select('*, programmes:programmes(*)')
        .single();

      if (updErr) {
        throw new Error(`Database error updating college: ${updErr.message}`);
      }

      await recordAuditAsync(actor, 'UPDATE_COLLEGE', 'colleges', updatedRow.id, `Updated ${updatedRow.name}`);
      return updatedRow as CollegeWithDetails;
    }

    // Create new database row atomically using unique slug constraint (returns actual persisted UUID)
    const { data: insertedRow, error: insErr } = await supabase
      .from('colleges')
      .insert([
        {
          name: cleanName,
          slug: cleanSlug,
          short_code: collegeData.short_code || null,
          city: collegeData.city || 'Mumbai',
          state: collegeData.state || 'Maharashtra',
          logo_url: collegeData.logo_url || 'https://images.unsplash.com/photo-1562774053-701939374585?w=128&q=80',
          banner_url: collegeData.banner_url || 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=1200&q=80',
          accreditation: collegeData.accreditation || 'AICTE',
          is_featured: Boolean(collegeData.is_featured),
          status: (collegeData.status as PublishingStatus) || 'published',
          ttp_take_strengths: collegeData.ttp_take_strengths || [],
          ttp_take_considerations: collegeData.ttp_take_considerations || [],
          youtube_video_ids: collegeData.youtube_video_ids || [],
          website_url: collegeData.website_url || null,
        },
      ])
      .select('*, programmes:programmes(*)')
      .single();

    if (insErr) {
      // Atomic conflict handling: if unique slug constraint hit (23505)
      if (insErr.code === '23505') {
        const { data: conflictRow } = await supabase
          .from('colleges')
          .select('*, programmes:programmes(*)')
          .eq('slug', cleanSlug)
          .maybeSingle();

        if (conflictRow) {
          throw new Error(`DUPLICATE_COLLEGE: College with slug "${cleanSlug}" already exists (ID: ${conflictRow.id}).`);
        }
      }
      throw new Error(`Database error creating college: ${insErr.message}`);
    }

    await recordAuditAsync(actor, 'CREATE_COLLEGE', 'colleges', insertedRow.id, `Created ${insertedRow.name}`);
    return insertedRow as CollegeWithDetails;
  }

  // Dev fallback when Supabase is not configured
  const newId = collegeData.id || `coll-${Date.now()}`;
  const newCollege: CollegeWithDetails = {
    id: newId,
    name: cleanName,
    slug: cleanSlug,
    short_code: collegeData.short_code || null,
    city: collegeData.city || 'Mumbai',
    state: collegeData.state || 'Maharashtra',
    logo_url: collegeData.logo_url || 'https://images.unsplash.com/photo-1562774053-701939374585?w=128&q=80',
    banner_url: collegeData.banner_url || 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=1200&q=80',
    accreditation: collegeData.accreditation || 'AICTE',
    is_featured: collegeData.is_featured || false,
    status: (collegeData.status as PublishingStatus) || 'published',
    ttp_take_strengths: collegeData.ttp_take_strengths || [],
    ttp_take_considerations: collegeData.ttp_take_considerations || [],
    youtube_video_ids: collegeData.youtube_video_ids || [],
    website_url: collegeData.website_url || null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    programmes: collegeData.programmes || [],
    placements: collegeData.placements || [],
    partnership: collegeData.partnership || null,
  };
  localDevColleges.unshift(newCollege);
  return newCollege;
}

export async function saveProgramme(
  collegeId: string,
  programmeData: Partial<Programme>,
  actor: string = 'Admin'
): Promise<Programme> {
  assertDatabaseConfigured('saveProgramme');

  const cleanName = (programmeData.name || 'Master Programme').trim();
  const cleanSlug =
    programmeData.slug?.trim() ||
    cleanName
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');

  if (isSupabaseConfigured()) {
    const supabase = getPrivilegedServerSupabase();
    const payload: Record<string, any> = {
      college_id: collegeId,
      name: cleanName,
      slug: cleanSlug,
      degree_type: programmeData.degree_type || 'MMS',
      admission_route: programmeData.admission_route || 'CAP',
      duration_months: programmeData.duration_months || 24,
      seats_intake: programmeData.seats_intake || 120,
      status: programmeData.status || 'published',
      total_fees_inr: programmeData.total_fees_inr || null,
      annual_fees_inr: programmeData.annual_fees_inr || null,
      hostel_fees_per_year_inr: programmeData.hostel_fees_per_year_inr || null,
      fees_academic_year: programmeData.fees_academic_year || '2026-2027',
      fees_verification_status: programmeData.fees_verification_status || 'verified',
      updated_at: new Date().toISOString(),
    };

    if (programmeData.id && /^[0-9a-f]{8}-/i.test(programmeData.id)) {
      payload.id = programmeData.id;
    }

    const { data: savedProg, error } = await supabase
      .from('programmes')
      .upsert(payload, { onConflict: 'college_id,slug' })
      .select()
      .single();

    if (error) {
      throw new Error(`Database error saving programme: ${error.message}`);
    }

    await recordAuditAsync(actor, 'SAVE_PROGRAMME', 'programmes', savedProg.id, `Saved programme ${savedProg.name}`);
    return savedProg as Programme;
  }

  const newProg: Programme = {
    id: programmeData.id || `prog-${Date.now()}`,
    college_id: collegeId,
    name: cleanName,
    slug: cleanSlug,
    degree_type: programmeData.degree_type || 'MMS',
    admission_route: programmeData.admission_route || 'CAP',
    duration_months: programmeData.duration_months || 24,
    seats_intake: programmeData.seats_intake || 120,
    status: programmeData.status || 'published',
    total_fees_inr: programmeData.total_fees_inr || 600000,
    annual_fees_inr: programmeData.annual_fees_inr || 300000,
    hostel_fees_per_year_inr: programmeData.hostel_fees_per_year_inr || null,
    fees_academic_year: programmeData.fees_academic_year || '2026-2027',
    fees_source_url: null,
    fees_verified_at: new Date().toISOString(),
    fees_verification_status: 'verified',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  return newProg;
}

export async function saveAdmissionCycle(
  collegeId: string,
  programmeId: string | undefined,
  cycleData: Partial<AdmissionCycle>,
  actor: string = 'Admin'
): Promise<AdmissionCycle> {
  assertDatabaseConfigured('saveAdmissionCycle');

  if (isSupabaseConfigured()) {
    const supabase = getPrivilegedServerSupabase();
    let resolvedProgId = programmeId;
    if (!resolvedProgId) {
      const { data: firstProg } = await supabase
        .from('programmes')
        .select('id')
        .eq('college_id', collegeId)
        .limit(1)
        .maybeSingle();
      resolvedProgId = firstProg?.id;
    }
    if (!resolvedProgId) throw new Error('Programme not found for cycle');

    const payload: Record<string, any> = {
      programme_id: resolvedProgId,
      academic_year: cycleData.academic_year || '2026-2027',
      cycle_name: cycleData.cycle_name || 'Regular Round',
      start_date: cycleData.start_date || new Date().toISOString().split('T')[0],
      deadline: cycleData.deadline || null,
      status: cycleData.status || 'Open',
      application_fee_inr: cycleData.application_fee_inr || 2000,
      accepted_exams: cycleData.accepted_exams || ['MAH MBA CET', 'CAT'],
      official_apply_url: cycleData.official_apply_url || null,
      is_sponsored: Boolean(cycleData.is_sponsored),
      source_url: cycleData.source_url || null,
      verified_at: new Date().toISOString(),
      verification_status: cycleData.verification_status || 'verified',
      updated_at: new Date().toISOString(),
    };

    if (cycleData.id && /^[0-9a-f]{8}-/i.test(cycleData.id)) {
      payload.id = cycleData.id;
    }

    const { data: savedCycle, error } = await supabase
      .from('admission_cycles')
      .upsert(payload, { onConflict: 'programme_id,academic_year,cycle_name' })
      .select()
      .single();

    if (error) throw new Error(`Database error saving cycle: ${error.message}`);

    await recordAuditAsync(actor, 'SAVE_CYCLE', 'admission_cycles', savedCycle.id, `Saved cycle ${savedCycle.cycle_name}`);
    return savedCycle as AdmissionCycle;
  }

  throw new Error('Supabase required to save admission cycle.');
}

export async function saveCutoff(
  collegeId: string,
  programmeId: string | undefined,
  cutoffData: Partial<Cutoff>,
  actor: string = 'Admin'
): Promise<Cutoff> {
  assertDatabaseConfigured('saveCutoff');

  if (isSupabaseConfigured()) {
    const supabase = getPrivilegedServerSupabase();
    let resolvedProgId = programmeId;
    if (!resolvedProgId) {
      const { data: firstProg } = await supabase
        .from('programmes')
        .select('id')
        .eq('college_id', collegeId)
        .limit(1)
        .maybeSingle();
      resolvedProgId = firstProg?.id;
    }
    if (!resolvedProgId) throw new Error('Programme not found for cutoff');

    const payload: Record<string, any> = {
      programme_id: resolvedProgId,
      academic_year: cutoffData.academic_year || '2025-2026',
      entrance_exam: cutoffData.entrance_exam || 'MAH MBA CET',
      cap_round: cutoffData.cap_round || 1,
      category: cutoffData.category || 'OPEN',
      candidature_type: cutoffData.candidature_type || 'MH State',
      university_quota: cutoffData.university_quota || 'State Level',
      seat_type: cutoffData.seat_type || 'GOPENS',
      percentile_cutoff: cutoffData.percentile_cutoff || 99.0,
      merit_rank_cutoff: cutoffData.merit_rank_cutoff || null,
      source_url: cutoffData.source_url || null,
      verified_at: new Date().toISOString(),
      verification_status: cutoffData.verification_status || 'verified',
      updated_at: new Date().toISOString(),
    };

    if (cutoffData.id && /^[0-9a-f]{8}-/i.test(cutoffData.id)) {
      payload.id = cutoffData.id;
    }

    const { data: savedCutoff, error } = await supabase
      .from('cutoffs')
      .upsert(payload)
      .select()
      .single();

    if (error) throw new Error(`Database error saving cutoff: ${error.message}`);

    await recordAuditAsync(actor, 'SAVE_CUTOFF', 'cutoffs', savedCutoff.id, `Saved cutoff: ${savedCutoff.percentile_cutoff}`);
    return savedCutoff as Cutoff;
  }

  throw new Error('Supabase required to save cutoff.');
}

export async function archiveCollege(id: string, actor: string = 'Super Admin'): Promise<boolean> {
  assertDatabaseConfigured('archiveCollege');

  if (isSupabaseConfigured()) {
    const supabase = getPrivilegedServerSupabase();
    const { data, error } = await supabase
      .from('colleges')
      .update({ status: 'archived', updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('id, name')
      .maybeSingle();

    if (error) {
      throw new Error(`Database error archiving college: ${error.message}`);
    }
    if (!data) return false;

    await recordAuditAsync(actor, 'ARCHIVE_COLLEGE', 'colleges', id, `Archived college: ${data.name}`);
    return true;
  }

  const college = localDevColleges.find((c) => c.id === id);
  if (!college) return false;
  college.status = 'archived';
  return true;
}

// ============================================================================
// STUDENT LEADS & CRM (AUTHORITATIVE SUPABASE POSTGRESQL)
// ============================================================================

export async function getAllLeadsAsync(): Promise<LeadRecord[]> {
  assertDatabaseConfigured('getAllLeadsAsync');

  if (isSupabaseConfigured()) {
    const supabase = getPrivilegedServerSupabase();
    const { data, error } = await supabase
      .from('college_leads')
      .select(`
        id,
        lead_status,
        ttp_guidance_consent,
        partner_sharing_consent,
        counselor_notes,
        created_at,
        student:students(full_name, phone_number, email, exam_scores),
        college:colleges(id, name),
        programme:programmes(id, name)
      `)
      .order('created_at', { ascending: false })
      .limit(500);

    if (error) {
      throw new Error(`DATABASE_QUERY_ERROR: Failed to load leads: ${error.message}`);
    }

    return (data || []).map((l: any) => ({
      id: l.id,
      studentName: l.student?.full_name || 'Anonymous Student',
      phone: toDisplayPhone(l.student?.phone_number || ''),
      email: l.student?.email || null,
      collegeId: l.college?.id || '',
      collegeName: l.college?.name || 'Partner College',
      programmeId: l.programme?.id || '',
      programmeName: l.programme?.name || 'Management Programme',
      exam: 'MAH MBA CET',
      score: l.student?.exam_scores ? (Object.values(l.student.exam_scores)[0] as number) : null,
      status: l.lead_status as LeadStatus,
      ttpConsent: l.ttp_guidance_consent,
      partnerConsent: l.partner_sharing_consent,
      counselorNotes: l.counselor_notes || '',
      createdAt: l.created_at,
    }));
  }

  return [...localDevLeads];
}

export async function addLead(
  leadData: Omit<LeadRecord, 'id' | 'createdAt'> & {
    cycleId?: string | null;
    turnstileVerified: boolean;
    ipAddress?: string;
    userAgent?: string;
  }
): Promise<LeadRecord> {
  assertDatabaseConfigured('addLead');

  const e164Phone = normalizeToE164(leadData.phone);
  const now = new Date().toISOString();
  const cycleId = leadData.cycleId || null;

  if (isSupabaseConfigured()) {
    const supabase = getPrivilegedServerSupabase();

    const { data: student, error: studentErr } = await supabase
      .from('students')
      .upsert(
        {
          phone_number: e164Phone,
          full_name: leadData.studentName,
          email: leadData.email,
          exam_scores: leadData.score ? { [leadData.exam]: leadData.score } : {},
        },
        { onConflict: 'phone_number' }
      )
      .select('id')
      .single();

    if (studentErr || !student) {
      throw new Error(`DATABASE_UPSERT_ERROR: Failed to register student record: ${studentErr?.message}`);
    }

    const studentId = student.id;
    let leadQuery = supabase
      .from('college_leads')
      .select('id, counselor_notes')
      .eq('student_id', studentId)
      .eq('programme_id', leadData.programmeId);

    if (cycleId) leadQuery = leadQuery.eq('cycle_id', cycleId);
    else leadQuery = leadQuery.is('cycle_id', null);

    const { data: existingLead } = await leadQuery.maybeSingle();
    let leadId = '';

    if (existingLead) {
      leadId = existingLead.id;
      const updatedNotes = existingLead.counselor_notes
        ? `${existingLead.counselor_notes} | Re-enquired on ${now}`
        : `Re-enquired on ${now}`;

      await supabase
        .from('college_leads')
        .update({
          counselor_notes: updatedNotes,
          ttp_guidance_consent: leadData.ttpConsent,
          partner_sharing_consent: leadData.partnerConsent,
          updated_at: now,
        })
        .eq('id', leadId);

      await recordAuditAsync('System', 'MERGE_DUPLICATE_LEAD', 'college_leads', leadId, `Resubmitted enquiry for ${e164Phone}`);
    } else {
      const { data: newLead, error: insertLeadErr } = await supabase
        .from('college_leads')
        .insert([
          {
            student_id: studentId,
            college_id: leadData.collegeId,
            programme_id: leadData.programmeId,
            cycle_id: cycleId,
            lead_status: 'New',
            ttp_guidance_consent: leadData.ttpConsent,
            ttp_consent_timestamp: leadData.ttpConsent ? now : null,
            partner_sharing_consent: leadData.partnerConsent,
            partner_consent_timestamp: leadData.partnerConsent ? now : null,
            turnstile_verified: leadData.turnstileVerified,
            counselor_notes: leadData.counselorNotes || 'Inbound portal submission',
          },
        ])
        .select('id')
        .single();

      if (insertLeadErr || !newLead) {
        throw new Error(`DATABASE_INSERT_ERROR: Failed to record lead: ${insertLeadErr?.message}`);
      }
      leadId = newLead.id;
    }

    return {
      id: leadId,
      studentName: leadData.studentName,
      phone: e164Phone,
      email: leadData.email,
      collegeId: leadData.collegeId,
      collegeName: leadData.collegeName,
      programmeId: leadData.programmeId,
      programmeName: leadData.programmeName,
      exam: leadData.exam,
      score: leadData.score,
      status: 'New',
      ttpConsent: leadData.ttpConsent,
      partnerConsent: leadData.partnerConsent,
      counselorNotes: leadData.counselorNotes,
      createdAt: now,
    };
  }

  throw new Error('Database not configured');
}

export async function updateLeadStatus(
  id: string,
  newStatus: LeadStatus,
  notes?: string,
  actor: string = 'Counselor'
): Promise<LeadRecord | null> {
  assertDatabaseConfigured('updateLeadStatus');

  if (isSupabaseConfigured()) {
    const supabase = getPrivilegedServerSupabase();
    const { data: updated, error: updateError } = await supabase
      .from('college_leads')
      .update({
        lead_status: newStatus,
        ...(notes !== undefined && { counselor_notes: notes }),
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select(`
        id,
        lead_status,
        ttp_guidance_consent,
        partner_sharing_consent,
        counselor_notes,
        created_at,
        student:students(full_name, phone_number, email, exam_scores),
        college:colleges(id, name),
        programme:programmes(id, name)
      `)
      .maybeSingle();

    if (updateError) {
      throw new Error(`Database error updating lead status: ${updateError.message}`);
    }
    if (!updated) return null;

    await recordAuditAsync(actor, 'UPDATE_LEAD_STATUS', 'college_leads', id, `Updated status to ${newStatus}`);

    return {
      id: updated.id,
      studentName: (updated as any).student?.full_name || 'Student',
      phone: toDisplayPhone((updated as any).student?.phone_number || ''),
      email: (updated as any).student?.email || null,
      collegeId: (updated as any).college?.id || '',
      collegeName: (updated as any).college?.name || 'Partner College',
      programmeId: (updated as any).programme?.id || '',
      programmeName: (updated as any).programme?.name || 'Programme',
      exam: 'MAH MBA CET',
      score: null,
      status: updated.lead_status as LeadStatus,
      ttpConsent: updated.ttp_guidance_consent,
      partnerConsent: updated.partner_sharing_consent,
      counselorNotes: updated.counselor_notes || '',
      createdAt: updated.created_at,
    };
  }

  return null;
}

export async function exportPartnerLeadsCsv(params: {
  collegeId: string;
  programmeId?: string;
  cycleId?: string;
  exportedByUserId: string;
  ipAddress?: string;
}): Promise<string> {
  assertDatabaseConfigured('exportPartnerLeadsCsv');

  if (isSupabaseConfigured()) {
    const supabase = getPrivilegedServerSupabase();
    let query = supabase
      .from('college_leads')
      .select(`
        id,
        created_at,
        partner_sharing_consent,
        student:students(full_name, phone_number, email, exam_scores),
        programme:programmes(id, name),
        cycle:admission_cycles(id, academic_year, cycle_name)
      `)
      .eq('college_id', params.collegeId)
      .eq('partner_sharing_consent', true)
      .limit(2000);

    if (params.programmeId) query = query.eq('programme_id', params.programmeId);
    if (params.cycleId) query = query.eq('cycle_id', params.cycleId);

    const { data: leads, error } = await query;
    if (error) throw new Error(`DATABASE_EXPORT_ERROR: ${error.message}`);

    const headers = ['Lead ID', 'Student Name', 'Phone (E.164)', 'Email', 'Programme', 'Admission Cycle', 'Enquiry Timestamp'];
    const rows = (leads || []).map((l: any) => [
      `"${l.id}"`,
      `"${l.student?.full_name}"`,
      `"${l.student?.phone_number}"`,
      `"${l.student?.email || ''}"`,
      `"${l.programme?.name}"`,
      `"${l.cycle?.cycle_name || 'Regular'}"`,
      `"${l.created_at}"`,
    ]);
    return [headers.join(','), ...rows.map((r: string[]) => r.join(','))].join('\n');
  }

  return 'Lead ID,Student Name\n';
}

// ============================================================================
// DATABASE-PERSISTED TICKER (Stored inside `cms_sections` section_key='ticker')
// ============================================================================

export async function getAllTickersAsync(): Promise<TickerNotification[]> {
  assertDatabaseConfigured('getAllTickersAsync');

  if (isSupabaseConfigured()) {
    const supabase = getPrivilegedServerSupabase();
    const { data: homePage } = await supabase.from('cms_pages').select('id').eq('slug', 'home').maybeSingle();
    if (!homePage) return [...localDevTickers];

    const { data: tickerSection } = await supabase
      .from('cms_sections')
      .select('content')
      .eq('page_id', homePage.id)
      .eq('section_key', 'ticker')
      .maybeSingle();

    const items = tickerSection?.content?.items;
    if (Array.isArray(items) && items.length > 0) {
      return items as TickerNotification[];
    }
    return [...localDevTickers];
  }

  return [...localDevTickers];
}

export async function saveTickerAsync(
  tickerData: Partial<TickerNotification>,
  actor: string = 'Admin'
): Promise<TickerNotification> {
  assertDatabaseConfigured('saveTickerAsync');

  const currentItems = await getAllTickersAsync();
  let savedItem: TickerNotification;
  const existingIdx = currentItems.findIndex((t) => t.id === tickerData.id);

  if (existingIdx >= 0) {
    savedItem = { ...currentItems[existingIdx], ...tickerData } as TickerNotification;
    currentItems[existingIdx] = savedItem;
  } else {
    savedItem = {
      id: `ticker-${Date.now()}`,
      badge: (tickerData.badge || 'UPDATE').toUpperCase(),
      text: tickerData.text || '',
      linkUrl: tickerData.linkUrl || '/',
      isActive: tickerData.isActive ?? true,
      expiresAt: tickerData.expiresAt || null,
    };
    currentItems.unshift(savedItem);
  }

  if (isSupabaseConfigured()) {
    const supabase = getPrivilegedServerSupabase();
    const { data: homePage } = await supabase.from('cms_pages').select('id').eq('slug', 'home').maybeSingle();
    if (homePage) {
      const { data: existingSec } = await supabase
        .from('cms_sections')
        .select('id, content')
        .eq('page_id', homePage.id)
        .eq('section_key', 'ticker')
        .maybeSingle();

      const updatedContent = { ...(existingSec?.content || { badge: 'Admissions Wire', enabled: true }), items: currentItems };
      await supabase.from('cms_sections').upsert(
        {
          page_id: homePage.id,
          section_key: 'ticker',
          section_name: 'Admissions Ticker Strip',
          content: updatedContent,
          is_visible: true,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'page_id,section_key' }
      );
    }
    await recordAuditAsync(actor, 'SAVE_TICKER', 'ticker', savedItem.id, `Saved ticker: ${savedItem.badge}`);
  }

  return savedItem;
}

export async function deleteTickerAsync(id: string, actor: string = 'Admin'): Promise<boolean> {
  assertDatabaseConfigured('deleteTickerAsync');
  const currentItems = await getAllTickersAsync();
  const nextItems = currentItems.filter((t) => t.id !== id);
  if (nextItems.length === currentItems.length) return false;

  if (isSupabaseConfigured()) {
    const supabase = getPrivilegedServerSupabase();
    const { data: homePage } = await supabase.from('cms_pages').select('id').eq('slug', 'home').maybeSingle();
    if (homePage) {
      const { data: existingSec } = await supabase
        .from('cms_sections')
        .select('content')
        .eq('page_id', homePage.id)
        .eq('section_key', 'ticker')
        .maybeSingle();
      const updatedContent = { ...(existingSec?.content || { badge: 'Admissions Wire', enabled: true }), items: nextItems };
      await supabase
        .from('cms_sections')
        .update({ content: updatedContent, updated_at: new Date().toISOString() })
        .eq('page_id', homePage.id)
        .eq('section_key', 'ticker');
    }
    await recordAuditAsync(actor, 'DELETE_TICKER', 'ticker', id, 'Deleted ticker announcement');
  }

  return true;
}
