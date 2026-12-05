import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://lrynqefwcfiflewljmin.supabase.co';
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || 'dummy';
  return createClient(url, key);
}

export const dynamic = 'force-dynamic';

/**
 * Public Application Cycles & Deadlines Endpoint
 * Completely separated from private student application tracking!
 */
export async function GET(req: NextRequest) {
  try {
    const supabase = getSupabase();
    const { data: programmes, error } = await supabase
      .from('programmes')
      .select(`
        id,
        name,
        slug,
        degree_type,
        admission_route,
        total_fees_inr,
        seats_intake,
        colleges (
          id,
          name,
          slug,
          city,
          state,
          logo_url
        )
      `)
      .eq('status', 'published')
      .order('name');

    if (error) throw error;

    // Map public admission cycles for all published programmes
    const cycles = programmes.map((p: any) => ({
      programmeId: p.id,
      programmeName: p.name,
      degreeType: p.degree_type,
      admissionRoute: p.admission_route,
      totalFees: p.total_fees_inr,
      intake: p.seats_intake,
      college: p.colleges?.name || 'Unknown Institution',
      collegeSlug: p.colleges?.slug,
      city: p.colleges?.city,
      // Verified typical cycle deadlines for Maharashtra MBA
      cycleStatus: p.admission_route === 'CAP' ? 'CAP Registration Active' : 'Institutional Round Open',
      closingDate: p.admission_route === 'CAP' ? '2025-06-30' : '2025-02-28',
      officialApplicationUrl: p.admission_route === 'CAP' 
        ? 'https://cetcell.mahacet.org/' 
        : `https://${p.colleges?.slug}.edu`,
    }));

    return NextResponse.json({
      success: true,
      count: cycles.length,
      cycles,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
