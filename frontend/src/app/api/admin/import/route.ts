import { NextRequest, NextResponse } from 'next/server';
import { getPrivilegedServerSupabase, logPlatformAudit } from '@/lib/serverDb';
import { requireAdmin } from '@/lib/adminAuth';

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAdmin(req);
    if (auth.error) return auth.error;

    const supabase = getPrivilegedServerSupabase();
    const body = await req.json();
    const { category, fileName, records, mode } = body;

    if (!category || !Array.isArray(records) || records.length === 0) {
      return NextResponse.json({ error: 'Invalid or empty records provided' }, { status: 400 });
    }

    let inserted = 0;
    let updated = 0;
    let failed = 0;
    const errors: any[] = [];

    if (category === 'historical_cutoffs') {
      for (let i = 0; i < records.length; i++) {
        const row = records[i];
        try {
          if (!row.choice_code || !row.closing_percentile || !row.admission_year || !row.seat_type) {
            failed++;
            errors.push({ row: i + 1, error: 'Missing mandatory fields: choice_code, closing_percentile, admission_year, or seat_type' });
            continue;
          }
          if (!row.source_document || !row.source_url || !/^https?:\/\//i.test(String(row.source_url).trim())) {
            failed++;
            errors.push({ row: i + 1, error: 'Missing valid official source_document and source_url (http/https).' });
            continue;
          }

          const { error } = await supabase.from('historical_cutoffs').upsert({
            choice_code: String(row.choice_code).trim(),
            admission_year: parseInt(row.admission_year, 10),
            cap_round: row.cap_round || 'Round 1',
            entrance_exam: row.entrance_exam || 'MAH-MBA-CET',
            merit_type: row.merit_type || 'Maharashtra State',
            candidature_type: row.candidature_type || 'Type A',
            home_university: row.home_university || 'State Level',
            category: (row.category || 'OPEN').toUpperCase().trim(),
            seat_type: (row.seat_type || 'GOPENS').toUpperCase().trim(),
            closing_percentile: parseFloat(row.closing_percentile),
            closing_merit_rank: row.closing_merit_rank ? parseInt(row.closing_merit_rank, 10) : null,
            source_document: String(row.source_document).trim(),
            source_url: String(row.source_url).trim(),
            is_verified: false, // Always import as pending verification; never trust uploaded flags
          }, { onConflict: 'choice_code,admission_year,cap_round,seat_type' });

          if (error) {
            failed++;
            errors.push({ row: i + 1, error: error.message });
          } else {
            inserted++;
          }
        } catch (err: any) {
          failed++;
          errors.push({ row: i + 1, error: err.message });
        }
      }
    } else if (category === 'colleges') {
      for (let i = 0; i < records.length; i++) {
        const row = records[i];
        try {
          if (!row.name || !row.slug || !row.city) {
            failed++;
            errors.push({ row: i + 1, error: 'Missing mandatory fields: name, slug, or city' });
            continue;
          }

          const { error } = await supabase.from('colleges').upsert({
            name: row.name.trim(),
            slug: row.slug.toLowerCase().trim(),
            location_city: row.city.trim(),
            location_state: row.state || 'Maharashtra',
            institution_type: row.type || 'Government Aided',
            highest_package: row.highest_package ? parseFloat(row.highest_package) : null,
            average_package: row.average_package ? parseFloat(row.average_package) : null,
            median_package: row.median_package ? parseFloat(row.median_package) : null,
            placement_verified: true,
            total_intake: row.intake ? parseInt(row.intake) : null,
            status: 'published',
            updated_at: new Date().toISOString(),
          }, { onConflict: 'slug' });

          if (error) {
            failed++;
            errors.push({ row: i + 1, error: error.message });
          } else {
            inserted++;
          }
        } catch (err: any) {
          failed++;
          errors.push({ row: i + 1, error: err.message });
        }
      }
    } else {
      return NextResponse.json({ error: `Category '${category}' import handler coming in next sprint` }, { status: 400 });
    }

    // Log the import audit run
    try {
      await supabase.from('data_import_logs').insert({
        import_category: category,
        file_name: fileName || 'manual_upload.csv',
        total_rows: records.length,
        inserted_rows: inserted,
        updated_rows: updated,
        failed_rows: failed,
        status: failed === 0 ? 'completed' : failed < records.length ? 'partial' : 'failed',
        error_summary: errors.slice(0, 50), // Store up to 50 errors
      });
    } catch (e) {
      console.error('Failed to log import run:', e);
    }

    return NextResponse.json({
      success: true,
      totalRows: records.length,
      inserted,
      updated,
      failed,
      errors: errors.slice(0, 10),
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireAdmin(req);
    if (auth.error) return auth.error;

    const body = await req.json();
    const { cutoffIds, verificationNotes } = body;

    if (!Array.isArray(cutoffIds) || cutoffIds.length === 0) {
      return NextResponse.json({ error: 'cutoffIds array is required.' }, { status: 400 });
    }

    const supabase = getPrivilegedServerSupabase();
    const { data: rows, error: fetchErr } = await supabase
      .from('historical_cutoffs')
      .select('id, source_document, source_url')
      .in('id', cutoffIds);

    if (fetchErr) {
      return NextResponse.json({ error: fetchErr.message }, { status: 500 });
    }

    const validIds = (rows || [])
      .filter((r) => r.source_document && r.source_url && /^https?:\/\//i.test(r.source_url))
      .map((r) => r.id);

    if (validIds.length === 0) {
      return NextResponse.json(
        { error: 'No eligible records with valid official source_document and source_url found.' },
        { status: 400 }
      );
    }

    const verifiedAt = new Date().toISOString();
    const { error: updateErr } = await supabase
      .from('historical_cutoffs')
      .update({
        is_verified: true,
        verified_at: verifiedAt,
        verified_by: auth.admin.id,
        verification_notes: verificationNotes || 'Verified against official source document',
      })
      .in('id', validIds);

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    await logPlatformAudit({
      actorId: auth.admin.id,
      actorEmail: auth.admin.email,
      actorRole: auth.admin.role,
      action: 'VERIFIED_HISTORICAL_CUTOFFS',
      resourceType: 'historical_cutoffs',
      details: {
        verifiedCount: validIds.length,
        cutoffIds: validIds,
        verifiedAt,
        verificationNotes: verificationNotes || null,
      },
    });

    return NextResponse.json({
      success: true,
      verifiedCount: validIds.length,
      verifiedAt,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAdmin(req);
    if (auth.error) return auth.error;

    const supabase = getPrivilegedServerSupabase();
    const { data, error } = await supabase
      .from('data_import_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) throw error;
    return NextResponse.json({ logs: data });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
