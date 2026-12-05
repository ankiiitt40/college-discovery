import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/adminAuth';
import { getPrivilegedServerSupabase } from '@/lib/serverDb';
import { getAuditLogsAsync } from '@backend/services/adminCmsService';

export const dynamic = 'force-dynamic';

/**
 * Lightweight Admin Overview API: executes parallel head-count queries rather than transferring full table datasets.
 */
export async function GET(request: NextRequest) {
  const start = Date.now();
  const auth = await requireAdmin(request);
  if (auth.error) return auth.error;

  try {
    const supabase = getPrivilegedServerSupabase();
    const { searchParams } = new URL(request.url);

    if (searchParams.get('logsOnly') === 'true') {
      const auditLogs = await getAuditLogsAsync(80);
      return NextResponse.json({ auditLogs, durationMs: Date.now() - start });
    }

    const [
      collegesCountRes,
      programmesCountRes,
      usersCountRes,
      leadsCountRes,
      newLeadsCountRes,
      appsCountRes,
    ] = await Promise.all([
      supabase.from('colleges').select('id', { count: 'exact', head: true }).neq('status', 'archived'),
      supabase.from('programmes').select('id', { count: 'exact', head: true }).eq('status', 'published'),
      supabase.from('user_profiles').select('id', { count: 'exact', head: true }),
      supabase.from('college_leads').select('id', { count: 'exact', head: true }),
      supabase.from('college_leads').select('id', { count: 'exact', head: true }).eq('lead_status', 'New'),
      supabase.from('admission_applications').select('id', { count: 'exact', head: true }),
    ]);

    const partialErrors: string[] = [];
    const readCount = (name: string, res: { count: number | null; error: any }) => {
      if (res.error) {
        partialErrors.push(`${name}: ${res.error.message || 'query failed'}`);
        return null;
      }
      return res.count ?? 0;
    };

    const stats = {
      colleges: readCount('colleges', collegesCountRes),
      programmes: readCount('programmes', programmesCountRes),
      users: readCount('users', usersCountRes),
      leads: readCount('leads', leadsCountRes),
      newLeads: readCount('newLeads', newLeadsCountRes),
      applications: readCount('applications', appsCountRes),
    };

    if (partialErrors.length === 6) {
      return NextResponse.json(
        { error: 'Database overview counts unavailable', partialErrors },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        stats,
        ...(partialErrors.length > 0 ? { partialErrors } : {}),
        durationMs: Date.now() - start,
      },
      { headers: { 'X-Query-Duration-Ms': String(Date.now() - start) } }
    );
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
