import { NextRequest, NextResponse } from 'next/server';
import { getPrivilegedServerSupabase, isSupabaseConfigured } from '@/lib/serverDb';
import { STANDARD_PGDM_FORM_SCHEMA, CAP_ASSISTANCE_FORM_SCHEMA } from '@backend/services/defaultFormTemplates';

export const dynamic = 'force-dynamic';

/**
 * On-demand Public Campaign Form Retrieval
 * Returns only intentionally public form version fields for an active campaign
 * whose parent college and programme are published.
 */
export async function GET(
  _request: NextRequest,
  context: { params: { id: string } }
) {
  try {
    const campaignId = context.params?.id;
    if (!campaignId) {
      return NextResponse.json({ error: 'Campaign ID is required.' }, { status: 400 });
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
    }

    const supabase = getPrivilegedServerSupabase();
    const { data: campaign, error } = await supabase
      .from('application_campaigns')
      .select(`
        id,
        programme_id,
        status,
        start_at,
        end_at,
        admission_route,
        form_template_id,
        form_version_id,
        colleges!inner(status),
        programmes!inner(status, admission_route),
        application_form_versions(id, template_id, version_number, schema_json, is_published),
        application_form_templates(heading, success_message, consent_ttp_text, consent_partner_text)
      `)
      .eq('id', campaignId)
      .eq('colleges.status', 'published')
      .eq('programmes.status', 'published')
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: 'Failed to retrieve campaign form.' }, { status: 500 });
    }

    if (!campaign) {
      return NextResponse.json({ error: 'Campaign not found or not published.' }, { status: 404 });
    }

    if (campaign.status !== 'active') {
      return NextResponse.json(
        { error: `Applications for this campaign are currently ${campaign.status}.`, availability: campaign.status },
        { status: 409 }
      );
    }

    const now = Date.now();
    if ((campaign as any).start_at && new Date((campaign as any).start_at).getTime() > now) {
      return NextResponse.json(
        { error: 'Applications for this campaign have not opened yet.', availability: 'upcoming' },
        { status: 409 }
      );
    }
    if (campaign.end_at && new Date(campaign.end_at).getTime() < now) {
      return NextResponse.json(
        { error: 'Applications for this campaign have closed.', availability: 'closed' },
        { status: 409 }
      );
    }

    const formVersion = (campaign as any).application_form_versions;
    const template = (campaign as any).application_form_templates;

    // Enforce published form version when a custom form_template_id or form_version_id is configured
    if (campaign.form_template_id && !campaign.form_version_id) {
      return NextResponse.json(
        { error: 'Configured custom form template has no published version.' },
        { status: 422 }
      );
    }
    if (campaign.form_version_id) {
      if (!formVersion || formVersion.is_published !== true || !formVersion.schema_json) {
        return NextResponse.json(
          { error: 'Configured custom application form is unpublished or unavailable.' },
          { status: 422 }
        );
      }
      if (campaign.form_template_id && formVersion.template_id && formVersion.template_id !== campaign.form_template_id) {
        return NextResponse.json(
          { error: 'Form version does not match the configured campaign template.' },
          { status: 422 }
        );
      }
    }

    const route = campaign.admission_route || (campaign as any).programmes?.admission_route || 'Non-CAP';
    const fallbackSchema = route === 'CAP' ? CAP_ASSISTANCE_FORM_SCHEMA : STANDARD_PGDM_FORM_SCHEMA;

    return NextResponse.json({
      campaignId: campaign.id,
      programmeId: campaign.programme_id,
      formVersionId: formVersion?.id || campaign.form_version_id || null,
      versionNumber: formVersion?.version_number || 1,
      availability: campaign.status,
      deadline: campaign.end_at || null,
      heading: template?.heading || null,
      successMessage: template?.success_message || null,
      consentTtpText: template?.consent_ttp_text || null,
      consentPartnerText: template?.consent_partner_text || null,
      schema: formVersion?.schema_json || fallbackSchema,
    });
  } catch (err: any) {
    console.error('[PublicCampaignForm] GET error:', err);
    return NextResponse.json({ error: 'Failed to retrieve campaign form.' }, { status: 500 });
  }
}
