import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getPrivilegedServerSupabase } from '@/lib/serverDb';

export const dynamic = 'force-dynamic';

/**
 * Narrowly scoped server-side token resolution for shared shortlists.
 * Public table SELECT has been revoked via migration 0005; only valid,
 * non-revoked, non-expired tokens resolve sanitized public programme data.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const rawToken = searchParams.get('token')?.trim();

    if (!rawToken || rawToken.length < 16) {
      return NextResponse.json({ error: 'Invalid or missing share token.' }, { status: 400 });
    }

    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const supabase = getPrivilegedServerSupabase();

    const { data, error } = await supabase
      .from('shareable_shortlists')
      .select('id, title, selected_programmes, is_revoked, expires_at, views_count, created_at')
      .eq('token_hash', tokenHash)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: 'Failed to resolve shared shortlist.' }, { status: 500 });
    }

    if (!data) {
      return NextResponse.json({ error: 'Shared shortlist not found or invalid token.' }, { status: 404 });
    }

    if (data.is_revoked) {
      return NextResponse.json({ error: 'This shared shortlist link has been revoked by its owner.' }, { status: 410 });
    }

    if (data.expires_at && new Date(data.expires_at).getTime() < Date.now()) {
      return NextResponse.json({ error: 'This shared shortlist link has expired.' }, { status: 410 });
    }

    // Increment view counter safely
    await supabase
      .from('shareable_shortlists')
      .update({ views_count: (data.views_count || 0) + 1 })
      .eq('id', data.id);

    return NextResponse.json({
      title: data.title,
      programmes: Array.isArray(data.selected_programmes) ? data.selected_programmes : [],
      createdAt: data.created_at,
      expiresAt: data.expires_at,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
