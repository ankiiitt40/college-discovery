import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getPrivilegedServerSupabase, verifyUserRole } from '@/lib/serverDb';
import { extractAuthToken } from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const token = extractAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const user = await verifyUserRole(token);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const supabase = getPrivilegedServerSupabase();
    const { data, error } = await supabase
      .from('shareable_shortlists')
      .select('id, title, is_revoked, expires_at, views_count, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ shares: data || [] });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const token = extractAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const user = await verifyUserRole(token);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const { title, expiresInDays = 30 } = body;

    const supabase = getPrivilegedServerSupabase();

    // Fetch the student's actual saved colleges from the database (never trust client-fabricated lists blindly,
    // and strip private notes, scores, and contact details)
    const { data: savedRows, error: savedErr } = await supabase
      .from('saved_colleges')
      .select('college_id, created_at, colleges(id, name, slug, location_city, average_package, institution_type)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: true });

    if (savedErr) {
      return NextResponse.json({ error: savedErr.message }, { status: 500 });
    }

    if (!savedRows || savedRows.length === 0) {
      return NextResponse.json(
        { error: 'Your shortlist is empty. Save at least one college before sharing.' },
        { status: 400 }
      );
    }

    const sanitizedProgrammes = savedRows.map((row: any, idx: number) => {
      const col = Array.isArray(row.colleges) ? row.colleges[0] : row.colleges;
      return {
        preferenceRank: idx + 1,
        collegeId: row.college_id,
        collegeName: col?.name || 'Not Available',
        city: col?.location_city || 'Not Available',
        institutionType: col?.institution_type || 'Not Available',
        avgCtc: col?.average_package ?? null,
      };
    });

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const days = Math.min(Math.max(Number(expiresInDays) || 30, 1), 90);
    const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

    const { data: inserted, error: insertErr } = await supabase
      .from('shareable_shortlists')
      .insert({
        user_id: user.id,
        share_token: rawToken.slice(0, 12), // Non-secret short identifier
        token_hash: tokenHash,
        title: title ? String(title).slice(0, 120) : 'Target Maharashtra MBA Shortlist',
        selected_programmes: sanitizedProgrammes,
        preferences_summary: {}, // Never store private scores/notes in shareable record
        is_revoked: false,
        expires_at: expiresAt,
      })
      .select('id, title, expires_at, created_at')
      .single();

    if (insertErr) {
      return NextResponse.json({ error: insertErr.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      shareId: inserted.id,
      shareToken: rawToken,
      expiresAt: inserted.expires_at,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const token = extractAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const user = await verifyUserRole(token);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Share ID is required.' }, { status: 400 });

    const supabase = getPrivilegedServerSupabase();
    const { data, error } = await supabase
      .from('shareable_shortlists')
      .update({ is_revoked: true, updated_at: new Date().toISOString() })
      .eq('id', id)
      .eq('user_id', user.id)
      .select('id, is_revoked')
      .maybeSingle();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    if (!data) return NextResponse.json({ error: 'Shortlist share not found.' }, { status: 404 });

    return NextResponse.json({ success: true, revoked: true, id: data.id });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
