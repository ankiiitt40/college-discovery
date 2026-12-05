import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/adminAuth';
import { getPrivilegedServerSupabase } from '@/lib/serverDb';
import { prepareApplicationExportData, confirmExportShared } from '@backend/services/applicationService';
import { buildApplicationsXlsxBuffer } from '@/lib/xlsxExporter';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (auth.error) return auth.error;

  try {
    const supabase = getPrivilegedServerSupabase();
    const { data, error } = await supabase
      .from('application_exports')
      .select('*, admission_partners(name)')
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      if (error.code === '42P01' || error.code === 'PGRST205') {
        return NextResponse.json({ exports: [], migrationRequired: true });
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const exportsList = (data || []).map((e: any) => ({
      ...e,
      partner_name: e.admission_partners?.name || 'Internal Export',
    }));

    return NextResponse.json({ exports: exportsList });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const format = body.format === 'csv' ? 'csv' : 'xlsx';
    const selectedFields = Array.isArray(body.selectedFields) && body.selectedFields.length > 0
      ? body.selectedFields
      : ['application_ref', 'applicant_name', 'applicant_email', 'applicant_phone_e164', 'college_name', 'programme_name', 'entrance_exam', 'entrance_percentile', 'created_at'];

    const result = await prepareApplicationExportData({
      actorId: auth.admin.id,
      actorEmail: auth.admin.email,
      partnerId: body.partnerId || null,
      campaignId: body.campaignId || null,
      applicationIds: Array.isArray(body.applicationIds) ? body.applicationIds : undefined,
      format,
      selectedFields,
      excludeAlreadyShared: Boolean(body.excludeAlreadyShared),
      requirePartnerConsent: body.requirePartnerConsent !== false,
    });

    const buffer =
      format === 'xlsx'
        ? await buildApplicationsXlsxBuffer({
            fieldsList: result.fieldsList,
            fieldLabels: result.fieldLabels,
            rows: result.sanitizedRows,
          })
        : result.csvBuffer!;

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': result.contentType,
        'Content-Disposition': `attachment; filename="${result.filename}"`,
        'X-Export-Count': String(result.recordCount),
        'X-Export-Ref': result.exportRecord?.export_ref || 'EXP',
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    if (!body.exportId) {
      return NextResponse.json({ error: 'exportId is required.' }, { status: 400 });
    }
    await confirmExportShared(body.exportId, auth.admin.id);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
