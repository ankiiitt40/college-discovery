export type FormFieldType =
  | 'short_text'
  | 'long_text'
  | 'email'
  | 'phone'
  | 'number'
  | 'percentage'
  | 'percentile'
  | 'date'
  | 'select'
  | 'multi_select'
  | 'radio'
  | 'checkbox'
  | 'file'
  | 'info'
  | 'consent';

export interface FieldCondition {
  dependsOnFieldKey: string;
  operator: 'equals' | 'not_equals' | 'contains' | 'not_empty';
  value: string;
}

export interface FormFieldSchema {
  id: string; // Stable immutable field identifier (e.g. "fld_cat_percentile")
  key: string; // Machine key (e.g. "cat_percentile")
  type: FormFieldType;
  label: string;
  placeholder?: string;
  helpText?: string;
  required: boolean;
  step: number; // 1 = Personal, 2 = Academic/Exams, 3 = Preferences & Consent
  options?: string[]; // For select, multi_select, radio, checkbox
  min?: number;
  max?: number;
  defaultValue?: string | number | boolean;
  condition?: FieldCondition | null;
}

export interface FormSchemaDefinition {
  steps: {
    stepNumber: number;
    title: string;
    description?: string;
  }[];
  fields: FormFieldSchema[];
}

export interface ApplicationFormTemplate {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  heading: string;
  success_message: string;
  consent_ttp_text: string;
  consent_partner_text: string;
  status: 'draft' | 'published' | 'archived';
  current_version_id?: string | null;
  created_at: string;
  updated_at: string;
  latest_version?: ApplicationFormVersion | null;
}

export interface ApplicationFormVersion {
  id: string;
  template_id: string;
  version_number: number;
  schema_json: FormSchemaDefinition;
  is_published: boolean;
  published_at?: string | null;
  created_at: string;
}

export type CampaignCtaLabel =
  | 'Apply Now'
  | 'Apply via TTP'
  | 'Get Admission Assistance'
  | 'Visit Official Website'
  | 'View CAP Process'
  | 'Notify Me'
  | 'Applications Closed';

export type CampaignStatus = 'draft' | 'active' | 'paused' | 'closed' | 'archived';

export interface ApplicationCampaign {
  id: string;
  name: string;
  slug: string;
  college_id: string;
  programme_id: string;
  academic_year: string;
  form_template_id: string;
  form_version_id?: string | null;
  partner_id?: string | null;
  cta_label: CampaignCtaLabel;
  start_date?: string | null;
  end_date?: string | null;
  official_apply_url?: string | null;
  require_login: boolean;
  submission_limit?: number | null;
  status: CampaignStatus;
  assigned_counsellor_id?: string | null;
  placements: string[];
  created_at: string;
  updated_at: string;
  // Joined metadata
  college_name?: string;
  college_slug?: string;
  programme_name?: string;
  degree_type?: string;
  admission_route?: string;
  partner_name?: string;
  form_template?: ApplicationFormTemplate | null;
  form_version?: ApplicationFormVersion | null;
}

export type ApplicationWorkflowStatus =
  | 'New'
  | 'Under Review'
  | 'Contacted'
  | 'Qualified'
  | 'Not Qualified'
  | 'Awaiting Information'
  | 'Ready to Share'
  | 'Shared with Partner'
  | 'Official Application Submitted'
  | 'Interview Scheduled'
  | 'Offer Received'
  | 'Admission Confirmed'
  | 'Withdrawn'
  | 'Closed';

export const APPLICATION_STATUS_OPTIONS: ApplicationWorkflowStatus[] = [
  'New',
  'Under Review',
  'Contacted',
  'Qualified',
  'Not Qualified',
  'Awaiting Information',
  'Ready to Share',
  'Shared with Partner',
  'Official Application Submitted',
  'Interview Scheduled',
  'Offer Received',
  'Admission Confirmed',
  'Withdrawn',
  'Closed',
];

export interface AdmissionApplicationRecord {
  id: string;
  application_ref: string;
  user_id?: string | null;
  student_id?: string | null;
  campaign_id: string;
  college_id: string;
  programme_id: string;
  form_version_id: string;
  academic_year: string;
  applicant_name: string;
  applicant_phone_e164: string;
  applicant_email: string;
  applicant_city?: string | null;
  applicant_state?: string | null;
  entrance_exam?: string | null;
  entrance_percentile?: number | null;
  answers_json: Record<string, any>;
  status: ApplicationWorkflowStatus;
  sharing_status: 'Not Shared' | 'Exported' | 'Shared';
  assigned_counsellor_id?: string | null;
  source_page?: string | null;
  cta_placement?: string | null;
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
  referral_code?: string | null;
  created_at: string;
  updated_at: string;
  // Joined
  college_name?: string;
  college_slug?: string;
  programme_name?: string;
  degree_type?: string;
  campaign_name?: string;
  official_apply_url?: string | null;
  consent?: {
    consent_ttp_processing: boolean;
    consent_partner_sharing: boolean;
    consent_ttp_promo: boolean;
    consent_other_promo: boolean;
    granted_at: string;
    consent_version: string;
  } | null;
}

export interface AdmissionPartner {
  id: string;
  name: string;
  organization_type: string;
  contact_person: string;
  email: string;
  phone?: string | null;
  status: 'active' | 'inactive';
  allowed_export_fields: string[];
  contract_reference?: string | null;
  internal_notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApplicationExportRecord {
  id: string;
  export_ref: string;
  exported_by: string;
  exported_by_email: string;
  partner_id?: string | null;
  partner_name?: string;
  campaign_id?: string | null;
  export_format: 'xlsx' | 'csv';
  selected_fields: string[];
  filters_json: Record<string, any>;
  record_count: number;
  sharing_status: 'Exported' | 'Shared';
  shared_confirmed_at?: string | null;
  created_at: string;
}
