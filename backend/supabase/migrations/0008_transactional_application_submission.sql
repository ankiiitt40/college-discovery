-- Migration 0008: Transactional Student Application Submission RPC
-- Atomically coordinates application creation, mandatory consent evidence,
-- and initial audit status history inside a single PostgreSQL transaction.

CREATE OR REPLACE FUNCTION public.submit_student_application_tx(
  p_application_ref TEXT,
  p_user_id UUID,
  p_student_id UUID,
  p_campaign_id UUID,
  p_college_id UUID,
  p_programme_id UUID,
  p_form_version_id UUID,
  p_academic_year TEXT,
  p_applicant_name TEXT,
  p_applicant_phone_e164 TEXT,
  p_applicant_email TEXT,
  p_applicant_city TEXT,
  p_applicant_state TEXT,
  p_entrance_exam TEXT,
  p_entrance_percentile NUMERIC,
  p_answers_json JSONB,
  p_source_page TEXT,
  p_utm_source TEXT,
  p_utm_medium TEXT,
  p_utm_campaign TEXT,
  p_referral_code TEXT,
  p_idempotency_key TEXT,
  p_consent_ttp_processing BOOLEAN,
  p_consent_partner_sharing BOOLEAN,
  p_consent_ttp_promo BOOLEAN,
  p_consent_other_promo BOOLEAN,
  p_consent_version TEXT,
  p_consent_wording TEXT,
  p_recipient_name TEXT,
  p_ip_address TEXT,
  p_user_agent TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_app RECORD;
BEGIN
  INSERT INTO public.admission_applications (
    application_ref,
    user_id,
    student_id,
    campaign_id,
    college_id,
    programme_id,
    form_version_id,
    academic_year,
    applicant_name,
    applicant_phone_e164,
    applicant_email,
    applicant_city,
    applicant_state,
    entrance_exam,
    entrance_percentile,
    answers_json,
    status,
    sharing_status,
    source_page,
    utm_source,
    utm_medium,
    utm_campaign,
    referral_code
  ) VALUES (
    p_application_ref,
    p_user_id,
    p_student_id,
    p_campaign_id,
    p_college_id,
    p_programme_id,
    p_form_version_id,
    p_academic_year,
    p_applicant_name,
    p_applicant_phone_e164,
    p_applicant_email,
    p_applicant_city,
    p_applicant_state,
    p_entrance_exam,
    p_entrance_percentile,
    COALESCE(p_answers_json, '{}'::jsonb),
    'New',
    'Not Shared',
    p_source_page,
    p_utm_source,
    p_utm_medium,
    p_utm_campaign,
    p_referral_code
  )
  RETURNING * INTO v_app;

  INSERT INTO public.application_consents (
    application_id,
    consent_ttp_processing,
    consent_partner_sharing,
    consent_ttp_promo,
    consent_other_promo,
    consent_version,
    consent_wording,
    recipient_name,
    ip_address,
    user_agent
  ) VALUES (
    v_app.id,
    p_consent_ttp_processing,
    p_consent_partner_sharing,
    p_consent_ttp_promo,
    p_consent_other_promo,
    p_consent_version,
    p_consent_wording,
    p_recipient_name,
    p_ip_address,
    p_user_agent
  );

  INSERT INTO public.application_status_history (
    application_id,
    previous_status,
    new_status,
    changed_by,
    changed_by_name,
    note
  ) VALUES (
    v_app.id,
    NULL,
    'New',
    p_user_id,
    p_applicant_name,
    'Application submitted via TTP Portal.'
  );

  RETURN jsonb_build_object('ok', true, 'application', to_jsonb(v_app));
END;
$$;

REVOKE ALL ON FUNCTION public.submit_student_application_tx(
  TEXT, UUID, UUID, UUID, UUID, UUID, UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, NUMERIC, JSONB,
  TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, BOOLEAN, BOOLEAN, BOOLEAN, BOOLEAN, TEXT, TEXT, TEXT, TEXT, TEXT
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.submit_student_application_tx(
  TEXT, UUID, UUID, UUID, UUID, UUID, UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, NUMERIC, JSONB,
  TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, BOOLEAN, BOOLEAN, BOOLEAN, BOOLEAN, TEXT, TEXT, TEXT, TEXT, TEXT
) TO service_role;
