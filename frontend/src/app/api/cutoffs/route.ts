import { NextRequest, NextResponse } from 'next/server';
import { queryHistoricalCutoffs, classifySuitability } from '@/../../backend/services/cutoffEngine';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const exam = searchParams.get('exam') || 'MAH-MBA-CET';
    const admissionYear = searchParams.get('admissionYear') ? parseInt(searchParams.get('admissionYear')!, 10) : undefined;
    const capRound = searchParams.get('capRound') || undefined;
    const category = searchParams.get('category') || undefined;
    const seatType = searchParams.get('seatType') || undefined;
    const candidatureType = searchParams.get('candidatureType') || undefined;
    const homeUniversity = searchParams.get('homeUniversity') || undefined;
    const studentScore = searchParams.get('studentScore') ? parseFloat(searchParams.get('studentScore')!) : null;

    const cutoffs = await queryHistoricalCutoffs({
      exam,
      admissionYear,
      capRound,
      category,
      seatType,
      candidatureType,
      homeUniversity,
    });

    // If student score provided, enrich with suitability classification
    const enriched = cutoffs.map((c) => {
      let suitability = null;
      let delta = null;
      if (studentScore !== null && Number.isFinite(studentScore)) {
        suitability = classifySuitability(studentScore, c.closing_percentile);
        delta = Math.round((studentScore - c.closing_percentile) * 1000) / 1000;
      }
      return {
        ...c,
        suitability,
        deltaPercentile: delta,
      };
    });

    return NextResponse.json({
      success: true,
      count: enriched.length,
      filters: { exam, admissionYear, capRound, category, seatType, candidatureType, homeUniversity, studentScore },
      data: enriched,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
