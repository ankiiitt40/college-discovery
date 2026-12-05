import { NextRequest, NextResponse } from 'next/server';
import { getPrivilegedServerSupabase, verifyUserRole } from '@/lib/serverDb';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get('ttp_auth_token')?.value;
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await verifyUserRole(token);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const supabase = getPrivilegedServerSupabase();

    const { data, error } = await supabase
      .from('student_applications')
      .select('*, colleges(name, slug, city), programmes(name, degree_type, admission_route)')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ applications: data || [] });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get('ttp_auth_token')?.value;
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await verifyUserRole(token);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { collegeId, programmeId, status, applicationNumber, notes } = body;

    const supabase = getPrivilegedServerSupabase();

    const { data, error } = await supabase.from('student_applications').upsert({
      user_id: user.id,
      college_id: collegeId,
      programme_id: programmeId,
      status: status || 'Interested',
      application_number: applicationNumber || null,
      notes: notes || null,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id,college_id,programme_id' }).select().single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, application: data });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
