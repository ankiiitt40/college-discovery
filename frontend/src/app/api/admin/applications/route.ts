import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/adminAuth';
import { getPrivilegedServerSupabase } from '@/lib/serverDb';
import {
  listAdminApplications,
  updateApplicationWorkflowStatus,
  getFunnelAnalytics,
} from '@backend/services/applicationService';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (auth.error) return auth.error;

  try {
    const { searchParams } = new URL(request.url);
    const detailId = searchParams.get('id');

    // Fetch complete detail record (answers, notes, consent, status history)
    if (detailId) {
      const supabase = getPrivilegedServerSupabase();
      const [appRes, historyRes, notesRes, consentRes] = await Promise.all([
        supabase
          .from('admission_applications')
          .select('*, colleges(name, slug), programmes(name, degree_type), application_campaigns(name), application_form_versions(version_number, schema_json)')
          .eq('id', detailId)
          .single(),
        supabase.from('application_status_history').select('*').eq('application_id', detailId).order('created_at', { ascending: false }),
        supabase.from('application_notes').select('*').eq('application_id', detailId).order('created_at', { ascending: false }),
        supabase.from('application_consents').select('*').eq('application_id', detailId).maybeSingle(),
      ]);

      if (appRes.error || !appRes.data) {
        return NextResponse.json({ error: 'Application not found.' }, { status: 404 });
      }

      return NextResponse.json({
        application: appRes.data,
        history: historyRes.data || [],
        notes: notesRes.data || [],
        consent: consentRes.data || null,
      });
    }

    if (searchParams.get('analytics') === 'true') {
      const analytics = await getFunnelAnalytics();
      return NextResponse.json(analytics);
    }

    const result = await listAdminApplications({
      collegeId: searchParams.get('collegeId') || undefined,
      programmeId: searchParams.get('programmeId') || undefined,
      campaignId: searchParams.get('campaignId') || undefined,
      status: searchParams.get('status') || undefined,
      sharingStatus: searchParams.get('sharingStatus') || undefined,
      search: searchParams.get('search') || undefined,
      page: parseInt(searchParams.get('page') || '1', 10),
      limit: parseInt(searchParams.get('limit') || '25', 10),
    });

    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const { action, applicationId, status, note, counsellorId, followUpDate } = body;
    if (!applicationId) {
      return NextResponse.json({ error: 'applicationId is required.' }, { status: 400 });
    }

    const supabase = getPrivilegedServerSupabase();

    if (action === 'update_status') {
      const updated = await updateApplicationWorkflowStatus({
        applicationId,
        newStatus: status,
        actorId: auth.admin.id,
        actorName: auth.admin.fullName || auth.admin.email,
        note,
      });
      return NextResponse.json({ success: true, application: updated });
    }

    if (action === 'add_note') {
      if (!note || !String(note).trim()) {
        return NextResponse.json({ error: 'Note text is required.' }, { status: 400 });
      }
      const { data: inserted, error } = await supabase
        .from('application_notes')
        .insert({
          application_id: applicationId,
          author_id: auth.admin.id,
          author_name: auth.admin.fullName || auth.admin.email,
          note: String(note).trim(),
          follow_up_date: followUpDate || null,
          is_internal: true,
        })
        .select()
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ success: true, note: inserted });
    }

    if (action === 'assign_counsellor') {
      const { error } = await supabase
        .from('admission_applications')
        .update({ assigned_counsellor_id: counsellorId || null, updated_at: new Date().toISOString() })
        .eq('id', applicationId);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Unsupported action.' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
