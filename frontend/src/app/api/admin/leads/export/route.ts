import { NextRequest, NextResponse } from 'next/server';
import { exportPartnerLeadsCsv } from '@backend/services/adminCmsService';
import { canExportPartnerLeads } from '@backend/services/authService';
import { requireAdmin } from '@/lib/adminAuth';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAdmin(req);
    if (auth.error) return auth.error;
    const user = auth.admin;

    if (!canExportPartnerLeads(user.role)) {
      return NextResponse.json(
        { error: 'Forbidden: You do not have permission to export partner leads.' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const collegeId = searchParams.get('collegeId');
    const programmeId = searchParams.get('programmeId') || undefined;
    const cycleId = searchParams.get('cycleId') || undefined;

    if (!collegeId) {
      return NextResponse.json({ error: 'collegeId query parameter is required' }, { status: 400 });
    }

    const ipAddress = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';

    const csvData = await exportPartnerLeadsCsv({
      collegeId,
      programmeId,
      cycleId,
      exportedByUserId: user.id,
      ipAddress,
    });

    return new NextResponse(csvData, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="partner_leads_${collegeId}.csv"`,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
