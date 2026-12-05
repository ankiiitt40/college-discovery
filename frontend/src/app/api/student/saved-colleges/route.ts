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

    // Fetch saved colleges with college details
    const { data: saved, error } = await supabase
      .from('saved_colleges')
      .select('id, college_id, notes, created_at, colleges(*)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ savedColleges: saved || [] });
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
    const { collegeId, action, notes } = body;

    const supabase = getPrivilegedServerSupabase();

    if (action === 'remove') {
      await supabase
        .from('saved_colleges')
        .delete()
        .eq('user_id', user.id)
        .eq('college_id', collegeId);
      return NextResponse.json({ success: true, saved: false });
    }

    // Default: Save college
    const { data, error } = await supabase.from('saved_colleges').upsert({
      user_id: user.id,
      college_id: collegeId,
      notes: notes || null,
    }, { onConflict: 'user_id,college_id' }).select().single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, saved: true, record: data });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
