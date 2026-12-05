import { NextRequest, NextResponse } from 'next/server';
import { getPrivilegedServerSupabase, isSupabaseConfigured } from '@/lib/serverDb';
import { timelineQuerySchema } from '@/lib/schemas';

export const dynamic = 'force-dynamic';

export interface TimelineMilestone {
  id: string;
  stageName: string;
  startDate: string | null;
  endDate: string | null;
  timelineWindow: string;
  whatItMeans: string;
  requiredDocuments: string[];
  recommendedAction: string;
  officialLink?: string;
  isAnnounced: boolean;
  academicYear: string;
  examinationYear: string;
  officialCircularRef?: string;
  verifiedAt?: string;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const rawYear = searchParams.get('year') || '2026-2027';

    // Validate query parameter via Zod
    const validation = timelineQuerySchema.safeParse({ year: rawYear });
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid academic year format. Must be YYYY-YYYY, e.g. 2026-2027' },
        { status: 400 }
      );
    }
    const academicYear = validation.data.year;

    // If live Supabase is configured, query official verified milestones from published programmes
    if (isSupabaseConfigured()) {
      const supabase = getPrivilegedServerSupabase();
      const { data: dbMilestones, error } = await supabase
        .from('admission_cycles')
        .select(`
          id,
          cycle_name,
          start_date,
          deadline,
          status,
          official_apply_url,
          source_url,
          verified_at,
          verification_status,
          academic_year,
          programmes!inner (
            id,
            status,
            colleges!inner (
              id,
              status
            )
          )
        `)
        .eq('academic_year', academicYear)
        .eq('verification_status', 'verified')
        .eq('programmes.status', 'published')
        .eq('programmes.colleges.status', 'published')
        .order('start_date', { ascending: true });

      if (error) {
        console.error('[AdmissionTimeline] Database query failure:', error.message);
        return NextResponse.json(
          { error: 'Unable to retrieve official admission milestones. Please try again later.' },
          { status: 500 }
        );
      }

      if (dbMilestones && dbMilestones.length > 0) {
        const milestones: TimelineMilestone[] = dbMilestones.map((cycle: any) => ({
          id: cycle.id,
          stageName: cycle.cycle_name,
          startDate: cycle.start_date,
          endDate: cycle.deadline,
          timelineWindow: cycle.start_date && cycle.deadline 
            ? `${cycle.start_date} to ${cycle.deadline}` 
            : 'To Be Announced (CET Cell Circular)',
          whatItMeans: `Official CAP milestone for academic cycle ${cycle.academic_year}.`,
          requiredDocuments: ['CET Scorecard', 'Domicile / Birth Certificate', 'Category Validation (if applicable)'],
          recommendedAction: 'Verify document validity early via Facilitation Centre.',
          officialLink: cycle.official_apply_url || cycle.source_url || 'https://cetcell.mahacet.org',
          isAnnounced: Boolean(cycle.start_date && cycle.deadline),
          academicYear: cycle.academic_year,
          examinationYear: cycle.academic_year.split('-')[0],
          officialCircularRef: cycle.source_url || undefined,
          verifiedAt: cycle.verified_at || undefined,
        }));

        return NextResponse.json({
          source: 'database_verified',
          academicYear,
          isVerifiedOnly: true,
          milestones,
        });
      }

      // If requested year has no records in database, do not fabricate another year
      return NextResponse.json({
        source: 'database_verified',
        academicYear,
        isVerifiedOnly: true,
        milestones: [],
        message: `No published admission milestones recorded yet for academic cycle ${academicYear}.`,
      });
    }

    // Fail closed: if live database is not configured, return safe structured error without leaking internals
    return NextResponse.json(
      { error: 'Admissions timeline service is currently initializing. Please check back shortly.' },
      { status: 503 }
    );
  } catch (err: any) {
    console.error('[AdmissionTimeline] Server failure:', err);
    return NextResponse.json(
      { error: 'An unexpected error occurred while processing admission timeline data.' },
      { status: 500 }
    );
  }
}
