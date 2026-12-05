import { Cutoff, PlacementReport } from '@shared/types/database.types';

export interface VerifiedCutoffFilterOptions {
  programmeId: string;
  academicYear?: string;
  entranceExam?: string;
  capRound?: number;
  category?: string;
  seatType?: string;
  candidatureType?: string;
  homeUniversityQuota?: string;
}

/**
 * Shared utility to select strictly verified cutoffs matching programme and CAP parameters.
 * Returns null if no verified record satisfies the context, preventing fabricated or unverified benchmarks.
 * Strict attribute matching is enforced: when a specific seatType, candidature, or quota is requested,
 * records missing those attributes are strictly rejected (no silent wildcard matching).
 */
export function getVerifiedCutoff(
  cutoffs: Cutoff[] | undefined | null,
  options: VerifiedCutoffFilterOptions
): Cutoff | null {
  if (!cutoffs || cutoffs.length === 0) return null;

  const targetRound = options.capRound !== undefined ? options.capRound : 1;
  const targetExam = options.entranceExam || 'MAH MBA CET';
  const targetCategory = (options.category || 'OPEN').trim().toUpperCase();

  const verified = cutoffs.find((c) => {
    // 1. Mandatory verification check
    if (c.verification_status !== 'verified') return false;

    // 2. Strict Programme ID check
    if (!options.programmeId || c.programme_id !== options.programmeId) return false;

    // 3. Exact entrance exam
    if (c.entrance_exam !== targetExam) return false;

    // 4. CAP Round matching
    if (c.cap_round !== targetRound) return false;

    // 5. Strict Category matching (Never accept GENERAL as universal match for specific reserved categories)
    const recordCategory = (c.category || '').trim().toUpperCase();
    if (targetCategory === 'OPEN' || targetCategory === 'GENERAL') {
      if (recordCategory !== 'OPEN' && recordCategory !== 'GENERAL') return false;
    } else {
      if (recordCategory !== targetCategory) return false;
    }

    // 6. Academic year matching (when requested)
    if (options.academicYear && c.academic_year !== options.academicYear) return false;

    // 7. Strict Seat Type matching: if requested, record must define and match seat_type
    if (options.seatType) {
      if (!c.seat_type || c.seat_type !== options.seatType) return false;
    }

    // 8. Strict Candidature Type matching: if requested, record must define and match candidature_type
    if (options.candidatureType) {
      if (!c.candidature_type || c.candidature_type !== options.candidatureType) return false;
    }

    // 9. Strict University Quota matching: if requested, record must define and match university_quota
    if (options.homeUniversityQuota) {
      const recordQuota = (c as any).university_quota || (c as any).home_university_quota;
      if (!recordQuota || recordQuota !== options.homeUniversityQuota) return false;
    }

    return true;
  });

  return verified || null;
}

export interface IsolatedPlacementResult {
  placement: PlacementReport | null;
  isProgrammeSpecific: boolean;
  isVerified: boolean;
  label: string;
}

/**
 * Shared utility to resolve placement data with strict isolation.
 * Prohibits using another programme's placement report as an institution benchmark.
 * Evaluates verified reports FIRST, ordered by latest batch_year, ensuring unverified records
 * never mask eligible verified records.
 */
export function getIsolatedPlacementReport(
  programmePlacement: PlacementReport | null | undefined,
  collegePlacements: PlacementReport[] | null | undefined,
  targetProgrammeId: string,
  verifiedOnly: boolean = false
): IsolatedPlacementResult {
  // Aggregate candidate placement reports
  const allCandidates: PlacementReport[] = [];
  if (programmePlacement) allCandidates.push(programmePlacement);
  if (collegePlacements && collegePlacements.length > 0) {
    allCandidates.push(...collegePlacements);
  }

  // Filter 1: Exact programme-specific placement reports
  const programmeReports = allCandidates.filter(
    (p) => p.programme_id === targetProgrammeId || (p.is_programme_specific && p.programme_id === targetProgrammeId)
  );

  if (programmeReports.length > 0) {
    // Sort: Verified reports first, then newest batch year descending
    programmeReports.sort((a, b) => {
      const aVer = a.verification_status === 'verified' ? 1 : 0;
      const bVer = b.verification_status === 'verified' ? 1 : 0;
      if (aVer !== bVer) return bVer - aVer;
      const aBatch = parseInt(String(a.batch_year || 0), 10);
      const bBatch = parseInt(String(b.batch_year || 0), 10);
      return bBatch - aBatch;
    });

    const chosen = programmeReports[0];
    const isVer = chosen.verification_status === 'verified';
    if (verifiedOnly && !isVer) {
      return { placement: null, isProgrammeSpecific: true, isVerified: false, label: 'Not Available' };
    }
    return {
      placement: chosen,
      isProgrammeSpecific: true,
      isVerified: isVer,
      label: isVer ? '✓ Programme (Audited)' : 'Programme (Reported)',
    };
  }

  // Filter 2: Explicit institution-wide placement reports (is_programme_specific === false and no programme_id)
  const instReports = allCandidates.filter((p) => p.is_programme_specific === false && !p.programme_id);
  if (instReports.length > 0) {
    instReports.sort((a, b) => {
      const aVer = a.verification_status === 'verified' ? 1 : 0;
      const bVer = b.verification_status === 'verified' ? 1 : 0;
      if (aVer !== bVer) return bVer - aVer;
      const aBatch = parseInt(String(a.batch_year || 0), 10);
      const bBatch = parseInt(String(b.batch_year || 0), 10);
      return bBatch - aBatch;
    });

    const chosen = instReports[0];
    const isVer = chosen.verification_status === 'verified';
    if (verifiedOnly && !isVer) {
      return { placement: null, isProgrammeSpecific: false, isVerified: false, label: 'Not Available' };
    }
    return {
      placement: chosen,
      isProgrammeSpecific: false,
      isVerified: isVer,
      label: isVer ? '✓ Institution-wide (Audited)' : 'Institution-wide',
    };
  }

  // Fallback: Strict fail-closed
  return {
    placement: null,
    isProgrammeSpecific: false,
    isVerified: false,
    label: 'Not Available',
  };
}
