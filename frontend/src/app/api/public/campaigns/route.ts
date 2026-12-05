import { NextRequest, NextResponse } from 'next/server';
import { unstable_cache } from 'next/cache';
import { listCampaigns } from '@backend/services/applicationService';
import { STANDARD_PGDM_FORM_SCHEMA, CAP_ASSISTANCE_FORM_SCHEMA } from '@backend/services/defaultFormTemplates';
import { getPrivilegedServerSupabase, isSupabaseConfigured } from '@/lib/serverDb';

export const dynamic = 'force-dynamic';

const getCachedActiveCampaigns = unstable_cache(
  async () => listCampaigns(true),
  ['public-campaigns-list'],
  { revalidate: 60, tags: ['public-campaigns'] }
);

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const collegeId = searchParams.get('collegeId');
    const programmeId = searchParams.get('programmeId');
    const includeSchemas = searchParams.get('includeSchemas') === 'true' || Boolean(programmeId);

    const { campaigns, migrationRequired } = await getCachedActiveCampaigns();

    let filtered = campaigns;
    if (collegeId) filtered = filtered.filter((c) => c.college_id === collegeId);
    if (programmeId) filtered = filtered.filter((c) => c.programme_id === programmeId);

    return NextResponse.json({
      campaigns: filtered,
      ...(includeSchemas
        ? {
            defaultSchemas: {
              PGDM: STANDARD_PGDM_FORM_SCHEMA,
              CAP: CAP_ASSISTANCE_FORM_SCHEMA,
            },
          }
        : {}),
      migrationRequired: Boolean(migrationRequired),
    });
  } catch (err: any) {
    console.error('[PublicCampaigns] GET error:', err);
    return NextResponse.json({ error: 'Failed to retrieve active campaigns.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { eventType, collegeId, programmeId, campaignId, sourcePage, ctaPlacement, utmSource, utmMedium, utmCampaign } = body;

    const allowed = new Set(['cta_impression', 'apply_click', 'form_start']);
    if (!allowed.has(eventType)) {
      return NextResponse.json({ error: 'Invalid event type.' }, { status: 400 });
    }

    if (isSupabaseConfigured()) {
      const supabase = getPrivilegedServerSupabase();
      await supabase.from('application_events').insert({
        event_type: eventType,
        college_id: collegeId || null,
        programme_id: programmeId || null,
        campaign_id: campaignId && !String(campaignId).startsWith('virtual-') ? campaignId : null,
        source_page: sourcePage || 'colleges',
        cta_placement: ctaPlacement || 'card',
        utm_source: utmSource || null,
        utm_medium: utmMedium || null,
        utm_campaign: utmCampaign || null,
      });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false }, { status: 200 }); // Never fail client UI on analytics beacon
  }
}
