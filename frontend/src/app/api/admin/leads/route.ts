import { NextRequest, NextResponse } from 'next/server';
import { getAllLeadsAsync, updateLeadStatus, getAuditLogsAsync } from '@backend/services/adminCmsService';
import { requireAdmin } from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;

  try {
    const leads = await getAllLeadsAsync();
    const logs = await getAuditLogsAsync(30);
    const auditLogs = logs.filter((l) => l.entity === 'college_leads');
    return NextResponse.json({ leads, auditLogs });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireAdmin(req);
    if (auth.error) return auth.error;

    const body = await req.json();
    const { id, status, counselorNotes } = body;
    if (!id || !status) {
      return NextResponse.json({ error: 'Lead ID and status are required.' }, { status: 400 });
    }
    const updated = await updateLeadStatus(id, status, counselorNotes, auth.admin.fullName || 'Counselor');
    if (!updated) {
      return NextResponse.json({ error: 'Lead not found.' }, { status: 404 });
    }
    return NextResponse.json({ success: true, lead: updated });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
