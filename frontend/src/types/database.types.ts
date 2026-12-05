export type PublishingStatus = 'draft' | 'published' | 'archived';
export type VerificationStatus = 'unverified' | 'verified' | 'disputed';
export type DegreeType = 'MMS' | 'PGDM' | 'MBA' | 'MFM' | 'MMM' | 'Executive';
export type AdmissionRoute = 'CAP' | 'Non-CAP' | 'Both';
export type CycleStatus = 'Upcoming' | 'Open' | 'Extended' | 'Closed';
export type EntranceExam = 'MAH MBA CET' | 'CAT' | 'XAT' | 'CMAT' | 'ATMA' | 'MAT' | 'GMAT';
export type CommercialModel = 'CPL' | 'CPA' | 'Fixed';
export type LeadStatus = 'New' | 'Contacted' | 'Interested' | 'Applied' | 'Admitted' | 'Junk';

export interface College {
  id: string;
  name: string;
  slug: string;
  short_code: string | null;
  city: string;
  state: string;
  logo_url: string | null;
  banner_url: string | null;
  accreditation: string | null;
  is_featured: boolean;
  status: PublishingStatus;
  ttp_take_strengths: string[];
  ttp_take_considerations: string[];
  youtube_video_ids: string[];
  website_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Programme {
  id: string;
  college_id: string;
  name: string;
  slug: string;
  degree_type: DegreeType;
  admission_route: AdmissionRoute;
  duration_months: number;
  seats_intake: number | null;
  status: PublishingStatus;
  total_fees_inr: number | null;
  annual_fees_inr: number | null;
  hostel_fees_per_year_inr: number | null;
  fees_academic_year: string | null;
  fees_source_url: string | null;
  fees_verified_at: string | null;
  fees_verification_status: VerificationStatus;
  created_at: string;
  updated_at: string;
}

export interface PlacementReport {
  id: string;
  college_id: string;
  programme_id: string | null;
  is_programme_specific: boolean;
  batch_year: string;
  avg_salary_lpa: number | null;
  highest_salary_lpa: number | null;
  median_salary_lpa: number | null;
  placement_percentage: number | null;
  top_recruiters: string[];
  source_url: string | null;
  verified_at: string | null;
  verification_status: VerificationStatus;
  created_at: string;
  updated_at: string;
}

export interface Cutoff {
  id: string;
  programme_id: string;
  academic_year: string;
  entrance_exam: EntranceExam;
  cap_round: number | null;
  category: string;
  candidature_type: string;
  university_quota: string | null;
  seat_type: string | null;
  percentile_cutoff: number; // 7-decimal precision
  merit_rank_cutoff: number | null;
  source_url: string | null;
  verified_at: string | null;
  verification_status: VerificationStatus;
  created_at: string;
  updated_at: string;
}

export interface AdmissionCycle {
  id: string;
  programme_id: string;
  academic_year: string;
  cycle_name: string;
  start_date: string | null;
  deadline: string | null;
  status: CycleStatus;
  application_fee_inr: number | null;
  accepted_exams: EntranceExam[];
  official_apply_url: string | null;
  is_sponsored: boolean;
  source_url: string | null;
  verified_at: string | null;
  verification_status: VerificationStatus;
  created_at: string;
  updated_at: string;
}

export interface Partnership {
  id: string;
  college_id: string;
  programme_id: string | null;
  is_active: boolean;
  commercial_model: CommercialModel;
  cpl_rate_inr: number;
  min_qualifying_percentile: number | null;
  google_sheet_id: string | null;
  webhook_endpoint: string | null;
  created_at: string;
  updated_at: string;
}

export interface Student {
  id: string;
  phone_number: string;
  full_name: string;
  email: string | null;
  city: string | null;
  graduation_stream: string | null;
  exam_scores: Record<string, number>;
  is_phone_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface CollegeLead {
  id: string;
  student_id: string;
  college_id: string;
  programme_id: string;
  cycle_id: string | null;
  lead_status: LeadStatus;
  is_qualified: boolean;
  ttp_guidance_consent: boolean;
  ttp_consent_timestamp: string | null;
  partner_sharing_consent: boolean;
  partner_consent_timestamp: string | null;
  source: string;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  turnstile_verified: boolean;
  counselor_notes: string | null;
  created_at: string;
  updated_at: string;
}

// Composite type for College Finder Card
export interface CollegeWithDetails extends College {
  programmes: (Programme & {
    cutoffs?: Cutoff[];
    admission_cycles?: AdmissionCycle[];
    placement_report?: PlacementReport | null;
  })[];
  placements?: PlacementReport[];
  partnership?: Partnership | null;
}
