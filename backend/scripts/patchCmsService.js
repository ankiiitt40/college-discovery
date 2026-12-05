const fs = require('fs');

let s = fs.readFileSync('backend/services/adminCmsService.ts', 'utf8');

const newSaveCollege = `export async function saveCollege(
  collegeData: Partial<CollegeWithDetails>,
  actor: string = 'Admin'
): Promise<CollegeWithDetails> {
  assertDatabaseConfigured('saveCollege');

  const existingIndex = localDevColleges.findIndex((c) => c.id === collegeData.id);
  if (existingIndex >= 0) {
    const current = localDevColleges[existingIndex];
    const updated: CollegeWithDetails = {
      ...current,
      ...collegeData,
      updated_at: new Date().toISOString(),
    };
    localDevColleges[existingIndex] = updated;

    if (isSupabaseConfigured()) {
      const supabase = getPrivilegedServerSupabase();
      const { error } = await supabase.from('colleges').update({
        name: updated.name,
        slug: updated.slug,
        short_code: updated.short_code,
        city: updated.city,
        state: updated.state,
        logo_url: updated.logo_url,
        banner_url: updated.banner_url,
        accreditation: updated.accreditation,
        is_featured: updated.is_featured,
        status: updated.status,
        ttp_take_strengths: updated.ttp_take_strengths,
        ttp_take_considerations: updated.ttp_take_considerations,
        youtube_video_ids: updated.youtube_video_ids,
        website_url: updated.website_url,
      }).eq('id', updated.id);
      if (error) {
        console.error('Failed to persist college update in Supabase:', error.message);
        throw new Error(\`Database error saving college: \${error.message}\`);
      }
    }

    recordAudit(actor, 'UPDATE_COLLEGE', 'colleges', updated.id, \`Updated \${updated.name}\`);
    return updated;
  }

  const newId = collegeData.id || \`coll-\${Date.now()}\`;
  const newCollege: CollegeWithDetails = {
    id: newId,
    name: collegeData.name || 'New College',
    slug: collegeData.slug || \`college-\${Date.now()}\`,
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

  if (isSupabaseConfigured()) {
    const supabase = getPrivilegedServerSupabase();
    const { error } = await supabase.from('colleges').insert([
      {
        name: newCollege.name,
        slug: newCollege.slug,
        short_code: newCollege.short_code,
        city: newCollege.city,
        state: newCollege.state,
        logo_url: newCollege.logo_url,
        banner_url: newCollege.banner_url,
        accreditation: newCollege.accreditation,
        is_featured: newCollege.is_featured,
        status: newCollege.status,
        ttp_take_strengths: newCollege.ttp_take_strengths,
        ttp_take_considerations: newCollege.ttp_take_considerations,
        youtube_video_ids: newCollege.youtube_video_ids,
        website_url: newCollege.website_url,
      },
    ]);
    if (error) {
      console.error('Failed to insert college into Supabase:', error.message);
      throw new Error(\`Database error creating college: \${error.message}\`);
    }
  }

  localDevColleges.unshift(newCollege);
  recordAudit(actor, 'CREATE_COLLEGE', 'colleges', newCollege.id, \`Created \${newCollege.name}\`);
  return newCollege;
}`;

const newSaveProg = `export async function saveProgramme(
  collegeId: string,
  programmeData: Partial<Programme>,
  actor: string = 'Admin'
): Promise<Programme> {
  assertDatabaseConfigured('saveProgramme');

  const college = localDevColleges.find((c) => c.id === collegeId);
  if (!college) throw new Error('College not found');

  const newProg: Programme = {
    id: programmeData.id || \`prog-\${Date.now()}\`,
    college_id: collegeId,
    name: programmeData.name || 'Master Programme',
    slug: programmeData.slug || \`prog-\${Date.now()}\`,
    degree_type: programmeData.degree_type || 'MMS',
    admission_route: programmeData.admission_route || 'CAP',
    duration_months: programmeData.duration_months || 24,
    seats_intake: programmeData.seats_intake || 120,
    status: programmeData.status || 'published',
    total_fees_inr: programmeData.total_fees_inr || 600000,
    annual_fees_inr: programmeData.annual_fees_inr || 300000,
    hostel_fees_per_year_inr: programmeData.hostel_fees_per_year_inr || null,
    fees_academic_year: programmeData.fees_academic_year || '2024-2026',
    fees_source_url: programmeData.fees_source_url || null,
    fees_verified_at: new Date().toISOString(),
    fees_verification_status: programmeData.fees_verification_status || 'verified',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const existingProgIdx = college.programmes.findIndex((p) => p.id === newProg.id);
  if (existingProgIdx >= 0) {
    college.programmes[existingProgIdx] = { ...college.programmes[existingProgIdx], ...newProg };
  } else {
    college.programmes.push(newProg);
  }

  if (isSupabaseConfigured()) {
    const supabase = getPrivilegedServerSupabase();
    const { error } = await supabase.from('programmes').upsert(newProg);
    if (error) {
      console.error('Failed to upsert programme in Supabase:', error.message);
      throw new Error(\`Database error saving programme: \${error.message}\`);
    }
  }

  recordAudit(actor, 'SAVE_PROGRAMME', 'programmes', newProg.id, \`Saved programme \${newProg.name} for \${college.name}\`);
  return newProg;
}`;

const newSaveCycle = `export async function saveAdmissionCycle(
  collegeId: string,
  programmeId: string | undefined,
  cycleData: Partial<AdmissionCycle>,
  actor: string = 'Admin'
): Promise<AdmissionCycle> {
  assertDatabaseConfigured('saveAdmissionCycle');

  const college = localDevColleges.find((c) => c.id === collegeId);
  if (!college) throw new Error('College not found');

  const targetProg = programmeId
    ? college.programmes.find((p) => p.id === programmeId)
    : college.programmes[0];

  if (!targetProg) throw new Error('Programme not found for cycle');

  const cycle: AdmissionCycle = {
    id: cycleData.id || \`cycle-\${Date.now()}\`,
    programme_id: targetProg.id,
    academic_year: cycleData.academic_year || '2025-2027',
    cycle_name: cycleData.cycle_name || 'Regular Round',
    start_date: cycleData.start_date || new Date().toISOString().split('T')[0],
    deadline: cycleData.deadline || null,
    status: cycleData.status || 'Open',
    application_fee_inr: cycleData.application_fee_inr || 2000,
    accepted_exams: cycleData.accepted_exams || ['MAH MBA CET', 'CAT'],
    official_apply_url: cycleData.official_apply_url || college.website_url,
    is_sponsored: cycleData.is_sponsored || false,
    source_url: cycleData.source_url || null,
    verified_at: new Date().toISOString(),
    verification_status: cycleData.verification_status || 'verified',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  if (!targetProg.admission_cycles) targetProg.admission_cycles = [];
  const existingIdx = targetProg.admission_cycles.findIndex((c) => c.id === cycle.id);
  if (existingIdx >= 0) {
    targetProg.admission_cycles[existingIdx] = cycle;
  } else {
    targetProg.admission_cycles.push(cycle);
  }

  if (isSupabaseConfigured()) {
    const supabase = getPrivilegedServerSupabase();
    const { error } = await supabase.from('admission_cycles').upsert(cycle);
    if (error) {
      console.error('Failed to upsert admission cycle in Supabase:', error.message);
      throw new Error(\`Database error saving cycle: \${error.message}\`);
    }
  }

  recordAudit(actor, 'SAVE_CYCLE', 'admission_cycles', cycle.id, \`Saved cycle \${cycle.cycle_name}\`);
  return cycle;
}`;

const newSaveCutoff = `export async function saveCutoff(
  collegeId: string,
  programmeId: string | undefined,
  cutoffData: Partial<Cutoff>,
  actor: string = 'Admin'
): Promise<Cutoff> {
  assertDatabaseConfigured('saveCutoff');

  const college = localDevColleges.find((c) => c.id === collegeId);
  if (!college) throw new Error('College not found');

  const targetProg = programmeId
    ? college.programmes.find((p) => p.id === programmeId)
    : college.programmes[0];

  if (!targetProg) throw new Error('Programme not found for cutoff');

  const cutoff: Cutoff = {
    id: cutoffData.id || \`cutoff-\${Date.now()}\`,
    programme_id: targetProg.id,
    academic_year: cutoffData.academic_year || '2024-2025',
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
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  if (!targetProg.cutoffs) targetProg.cutoffs = [];
  const existingIdx = targetProg.cutoffs.findIndex((c) => c.id === cutoff.id);
  if (existingIdx >= 0) {
    targetProg.cutoffs[existingIdx] = cutoff;
  } else {
    targetProg.cutoffs.push(cutoff);
  }

  if (isSupabaseConfigured()) {
    const supabase = getPrivilegedServerSupabase();
    const { error } = await supabase.from('cutoffs').upsert(cutoff);
    if (error) {
      console.error('Failed to upsert cutoff in Supabase:', error.message);
      throw new Error(\`Database error saving cutoff: \${error.message}\`);
    }
  }

  recordAudit(actor, 'SAVE_CUTOFF', 'cutoffs', cutoff.id, \`Saved cutoff: \${cutoff.percentile_cutoff}\`);
  return cutoff;
}`;

const newUpdateLead = `export async function updateLeadStatus(
  id: string,
  newStatus: LeadStatus,
  notes?: string,
  actor: string = 'Counselor'
): Promise<LeadRecord | null> {
  assertDatabaseConfigured('updateLeadStatus');

  const lead = localDevLeads.find((l) => l.id === id);
  if (lead) {
    const oldStatus = lead.status;
    lead.status = newStatus;
    if (notes) {
      lead.counselorNotes = lead.counselorNotes ? \`\${lead.counselorNotes} | \${notes}\` : notes;
    }
    recordAudit(actor, 'UPDATE_LEAD_STATUS', 'college_leads', id, \`Updated status to \${newStatus}\`);
  }

  if (isSupabaseConfigured()) {
    const supabase = getPrivilegedServerSupabase();
    const { error: updateError } = await supabase
      .from('college_leads')
      .update({
        lead_status: newStatus,
        counselor_notes: notes,
      })
      .eq('id', id);

    if (updateError) {
      console.error('Failed to update lead status in Supabase:', updateError.message);
      throw new Error(\`Database error updating lead status: \${updateError.message}\`);
    }

    const { error: actError } = await supabase.from('lead_activities').insert([
      {
        lead_id: id,
        action: 'STATUS_CHANGE',
        new_status: newStatus,
        notes: notes || \`Status updated to \${newStatus}\`,
      },
    ]);

    if (actError) {
      console.error('Failed to insert lead activity in Supabase:', actError.message);
    }
  }

  return lead || null;
}`;

s = s.replace(/export function saveCollege\([\s\S]*?return newCollege;\n\}/m, newSaveCollege);
s = s.replace(/export function saveProgramme\([\s\S]*?return newProg;\n\}/m, newSaveProg);
s = s.replace(/export function saveAdmissionCycle\([\s\S]*?return cycle;\n\}/m, newSaveCycle);
s = s.replace(/export function saveCutoff\([\s\S]*?return cutoff;\n\}/m, newSaveCutoff);
s = s.replace(/export function updateLeadStatus\([\s\S]*?return lead \|\| null;\n\}/m, newUpdateLead);

fs.writeFileSync('backend/services/adminCmsService.ts', s, 'utf8');
console.log('Successfully updated adminCmsService.ts');
