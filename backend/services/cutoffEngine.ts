import { createRequestAuthClient } from '../lib/supabase/serverClient';

export interface CutoffFilterParams {
  exam?: string;
  admissionYear?: number;
  capRound?: string;
  category?: string;
  seatType?: string;
  candidatureType?: string;
  homeUniversity?: string;
  minPercentile?: number;
  maxPercentile?: number;
  choiceCode?: string;
}

export interface EnrichedCutoffRecord {
  id: string;
  choice_code: string;
  admission_year: number;
  cap_round: string;
  entrance_exam: string;
  merit_type: string;
  candidature_type: string | null;
  home_university: string | null;
  category: string;
  seat_type: string;
  closing_percentile: number;
  closing_merit_rank: number | null;
  source_document: string | null;
  source_url: string | null;
  is_verified: boolean;
  college_name: string | null;
  college_slug: string | null;
  city: string | null;
  institution_type: string | null;
  programme_name: string | null;
  degree_type: string | null;
  total_fees: number | null;
  average_package: number | null;
  placement_verified: boolean;
}

/**
 * Shared central engine to query ONLY verified 7-decimal cutoffs from Supabase
 * using an isolated ANON client (respecting public RLS policies) with relational
 * joins to colleges and programmes.
 */
export async function queryHistoricalCutoffs(filters: CutoffFilterParams): Promise<EnrichedCutoffRecord[]> {
  const supabase = createRequestAuthClient();

  let query = supabase
    .from('historical_cutoffs')
    .select(`
      id,
      choice_code,
      admission_year,
      cap_round,
      entrance_exam,
      merit_type,
      candidature_type,
      home_university,
      category,
      seat_type,
      closing_percentile,
      closing_merit_rank,
      source_document,
      source_url,
      is_verified,
      college_id,
      programme_id,
      colleges (
        id,
        name,
        slug,
        location_city,
        institution_type,
        average_package,
        placement_verified
      ),
      programmes (
        id,
        name,
        degree_type,
        total_fees,
        dte_choice_code
      )
    `)
    .eq('is_verified', true);

  if (filters.exam) query = query.eq('entrance_exam', filters.exam);
  if (filters.admissionYear) query = query.eq('admission_year', filters.admissionYear);
  if (filters.capRound) query = query.eq('cap_round', filters.capRound);
  if (filters.category) query = query.eq('category', filters.category);
  if (filters.seatType) query = query.eq('seat_type', filters.seatType);
  if (filters.candidatureType) query = query.eq('candidature_type', filters.candidatureType);
  if (filters.homeUniversity) query = query.eq('home_university', filters.homeUniversity);
  if (filters.choiceCode) query = query.eq('choice_code', filters.choiceCode);
  if (filters.minPercentile !== undefined) query = query.gte('closing_percentile', filters.minPercentile);
  if (filters.maxPercentile !== undefined) query = query.lte('closing_percentile', filters.maxPercentile);

  const { data, error } = await query.order('closing_percentile', { ascending: false });
  if (error) throw error;

  return (data || []).map((row: any) => {
    const college = Array.isArray(row.colleges) ? row.colleges[0] : row.colleges;
    const prog = Array.isArray(row.programmes) ? row.programmes[0] : row.programmes;
    return {
      id: row.id,
      choice_code: row.choice_code,
      admission_year: row.admission_year,
      cap_round: row.cap_round,
      entrance_exam: row.entrance_exam,
      merit_type: row.merit_type,
      candidature_type: row.candidature_type || null,
      home_university: row.home_university || null,
      category: row.category,
      seat_type: row.seat_type,
      closing_percentile: Number(row.closing_percentile),
      closing_merit_rank: row.closing_merit_rank ?? null,
      source_document: row.source_document || null,
      source_url: row.source_url || null,
      is_verified: Boolean(row.is_verified),
      college_name: college?.name || null,
      college_slug: college?.slug || null,
      city: college?.location_city || null,
      institution_type: college?.institution_type || null,
      programme_name: prog?.name || null,
      degree_type: prog?.degree_type || null,
      total_fees: prog?.total_fees !== undefined && prog?.total_fees !== null ? Number(prog.total_fees) : null,
      average_package:
        college?.placement_verified && college?.average_package !== undefined && college?.average_package !== null
          ? Number(college.average_package)
          : null,
      placement_verified: Boolean(college?.placement_verified),
    };
  });
}

/**
 * Shared Suitability Classifier:
 * - Ambitious: Student score is > 0.3 percentile below historical closing
 * - Target: Student score is within -0.3 to +1.2 percentile of closing
 * - Safe: Student score is > 1.2 percentile above closing
 */
export function classifySuitability(studentPercentile: number, cutoffPercentile: number): 'ambitious' | 'target' | 'safe' {
  const diff = studentPercentile - cutoffPercentile;
  if (diff < -0.3) {
    return 'ambitious';
  } else if (diff >= -0.3 && diff <= 1.2) {
    return 'target';
  } else {
    return 'safe';
  }
}
