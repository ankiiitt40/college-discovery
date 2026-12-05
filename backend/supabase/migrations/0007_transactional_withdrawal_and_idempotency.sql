-- Migration 0007: Transactional Student Application Withdrawal RPC
-- Coordinates ownership verification, status transition guard, status update,
-- and audit-history insertion inside a single atomic PostgreSQL transaction.

CREATE OR REPLACE FUNCTION public.withdraw_student_application(
  p_application_id UUID,
  p_user_id UUID,
  p_actor_name TEXT DEFAULT 'Applicant'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_prev_status TEXT;
BEGIN
  SELECT status INTO v_prev_status
  FROM public.admission_applications
  WHERE id = p_application_id AND user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'status', 404, 'error', 'Application not found.');
  END IF;

  IF v_prev_status = 'Withdrawn' THEN
    RETURN jsonb_build_object('ok', false, 'status', 409, 'error', 'Application is already withdrawn.');
  END IF;

  UPDATE public.admission_applications
  SET status = 'Withdrawn',
      updated_at = NOW()
  WHERE id = p_application_id AND user_id = p_user_id;

  INSERT INTO public.application_status_history (
    application_id,
    previous_status,
    new_status,
    changed_by,
    changed_by_name,
    note
  ) VALUES (
    p_application_id,
    v_prev_status,
    'Withdrawn',
    p_user_id,
    p_actor_name,
    'Withdrawn by applicant from student dashboard.'
  );

  RETURN jsonb_build_object('ok', true, 'status', 200);
END;
$$;

REVOKE ALL ON FUNCTION public.withdraw_student_application(UUID, UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.withdraw_student_application(UUID, UUID, TEXT) TO service_role;
