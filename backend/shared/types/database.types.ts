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
  percentile_cutoff: number; // 7-decimal CET precision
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

export interface CollegeWithDetails extends College {
  programmes: (Programme & {
    cutoffs?: Cutoff[];
    admission_cycles?: AdmissionCycle[];
    placement_report?: PlacementReport | null;
  })[];
  placements?: PlacementReport[];
  partnership?: Partnership | null;
}

export interface LeadRecord {
  id: string;
  studentName: string;
  phone: string;
  email: string | null;
  collegeId: string;
  collegeName: string;
  programmeId: string;
  programmeName: string;
  exam: string;
  score: number | null;
  status: 'New' | 'Contacted' | 'Interested' | 'Applied' | 'Admitted' | 'Junk';
  ttpConsent: boolean;
  partnerConsent: boolean;
  counselorNotes?: string;
  createdAt: string;
}

export type PlatformRole = 'student' | 'admin' | 'super_admin';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  auth_provider: 'email' | 'google';
  role: PlatformRole;
  account_status: 'active' | 'suspended';
  is_onboarded: boolean;
  created_at: string;
  updated_at: string;
}

export interface StudentPreferences {
  id: string;
  user_id: string;
  target_admission_year: number;
  interested_exams: string[];
  preferred_locations: string[];
  preferred_programmes: string[];
  budget_range: string | null;
  marketing_consent: boolean;
  partner_sharing_consent: boolean;
  created_at: string;
  updated_at: string;
}

export interface StudentExamScore {
  id: string;
  user_id: string;
  entrance_exam: string;
  score_type: 'percentile' | 'score';
  score_val: number;
  exam_year: number;
  is_expected: boolean;
  created_at: string;
}

export interface SavedCollege {
  id: string;
  user_id: string;
  college_id: string;
  programme_id: string | null;
  notes: string | null;
  created_at: string;
  college?: College;
}

export interface SavedComparison {
  id: string;
  user_id: string;
  comparison_name: string;
  college_ids: string[];
  programme_ids: string[];
  created_at: string;
}

export type ApplicationTrackingStatus =
  | 'Interested'
  | 'Planning to Apply'
  | 'Applied'
  | 'Interview Scheduled'
  | 'Selected'
  | 'Admitted'
  | 'Not Proceeding';

export interface StudentApplication {
  id: string;
  user_id: string;
  college_id: string;
  programme_id: string;
  status: ApplicationTrackingStatus;
  application_number: string | null;
  applied_date: string | null;
  interview_date: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  college?: College;
  programme?: Programme;
}

export interface CMSPage {
  id: string;
  slug: string;
  title: string;
  seo_title: string | null;
  seo_description: string | null;
  seo_image_url: string | null;
  is_published: boolean;
  published_version: number;
  created_at: string;
  updated_at: string;
}

export interface CMSSection {
  id: string;
  page_id: string;
  section_key: string;
  section_name: string;
  content: Record<string, any>;
  is_visible: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface PlatformAuditLog {
  id: string;
  actor_id: string | null;
  actor_email: string | null;
  actor_role: string;
  action: string;
  resource_type: string;
  resource_id: string | null;
  details: Record<string, any>;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

