import { NextRequest, NextResponse } from 'next/server';
import { getPrivilegedServerSupabase, isSupabaseConfigured } from '@/lib/serverDb';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get('q') || '').trim();

    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { success: false, error: 'Database service unavailable. Please retry later.' },
        { status: 503 }
      );
    }

    const supabase = getPrivilegedServerSupabase();

    // Query published colleges with strictly published programmes
    let queryBuilder = supabase
      .from('colleges')
      .select(`
        id,
        name,
        slug,
        city,
        state,
        accreditation,
        short_code,
        programmes!inner (
          id,
          name,
          degree_type,
          admission_route,
          total_fees_inr,
          status
        )
      `)
      .eq('status', 'published')
      .eq('programmes.status', 'published')
      .order('name');

    // Database-level text filtering when query exists
    if (q) {
      queryBuilder = queryBuilder.or(`name.ilike.%${q}%,city.ilike.%${q}%,short_code.ilike.%${q}%`);
    }

    const { data: colleges, error } = await queryBuilder.limit(20);

    if (error) {
      console.error('Database search query error:', error.message);
      return NextResponse.json(
        { success: false, error: 'Search operation failed. Please retry.' },
        { status: 500 }
      );
    }

    const results: Array<{
      id: string;
      title: string;
      category: 'Colleges' | 'Programmes';
      href: string;
      description?: string;
      badge?: string;
    }> = [];

    (colleges || []).forEach((col: any) => {
      // 1. College Result
      results.push({
        id: `college-${col.id}`,
        title: col.name,
        category: 'Colleges',
        href: `/colleges/${col.slug}`,
        description: `${col.city}, ${col.state}${col.accreditation ? ` • ${col.accreditation}` : ''}`,
        badge: col.short_code || col.city,
      });

      // 2. Published Programme Results
      if (Array.isArray(col.programmes)) {
        col.programmes
          .filter((p: any) => p.status === 'published')
          .forEach((prog: any) => {
            const feesText = prog.total_fees_inr
              ? `₹${(prog.total_fees_inr / 100000).toFixed(1)} L Total Fees`
              : 'Fees TBA';
            results.push({
              id: `prog-${prog.id}`,
              title: `${col.short_code || col.name} — ${prog.name}`,
              category: 'Programmes',
              href: `/colleges/${col.slug}`,
              description: `${prog.degree_type} • ${
                prog.admission_route === 'CAP' ? 'CAP Route' : 'Direct Institutional'
              } • ${feesText}`,
              badge: prog.degree_type,
            });
          });
      }
    });

    return NextResponse.json({
      success: true,
      results: results.slice(0, 30),
      count: results.length,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || 'Internal search failure' },
      { status: 500 }
    );
  }
}
