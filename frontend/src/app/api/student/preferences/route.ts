import { NextRequest, NextResponse } from 'next/server';
import { getPrivilegedServerSupabase, verifyUserRole } from '@/lib/serverDb';

export const dynamic = 'force-dynamic';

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
    const { admissionYear, exams, percentile, locations, programmes, budgetRange } = body;

    const supabase = getPrivilegedServerSupabase();

    // 1. Upsert student preferences
    await supabase.from('student_preferences').upsert({
      user_id: user.id,
      target_admission_year: admissionYear || 2025,
      interested_exams: exams || [],
      preferred_locations: locations || [],
      preferred_programmes: programmes || [],
      budget_range: budgetRange || null,
    }, { onConflict: 'user_id' });

    // 2. Mark profile as onboarded
    await supabase.from('user_profiles').update({
      is_onboarded: true,
      updated_at: new Date().toISOString(),
    }).eq('id', user.id);

    // 3. Upsert exam score if provided
    if (percentile) {
      await supabase.from('student_exam_scores').upsert({
        user_id: user.id,
        entrance_exam: exams?.[0] || 'MAH MBA CET',
        score_val: percentile,
        exam_year: admissionYear || 2025,
        is_expected: true,
      }, { onConflict: 'user_id,entrance_exam,exam_year' });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('Error saving student preferences:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
