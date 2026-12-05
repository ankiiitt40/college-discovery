import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getPrivilegedServerSupabase, verifyUserRole } from '@/lib/serverDb';
import { checkDistributedRateLimit } from '@backend/services/rateLimitService';
import { claimIdempotencyKey, completeIdempotencyKey } from '@backend/services/idempotencyService';
import { submitStudentApplication } from '@backend/services/applicationService';

export const dynamic = 'force-dynamic';

const submitAppSchema = z.object({
  idempotencyKey: z.string().min(6).max(128).optional(),
  campaignId: z.string().optional().nullable(),
  formVersionId: z.string().uuid().optional().nullable(),
  collegeId: z.string().uuid('Invalid college ID'),
  programmeId: z.string().uuid('Invalid programme ID'),
  applicantName: z.string().min(2, 'Full name is required').max(150),
  applicantPhone: z.string().min(10, 'Valid mobile number is required').max(20),
  applicantEmail: z.string().email('Valid email address is required'),
  applicantCity: z.string().max(100).optional(),
  applicantState: z.string().max(100).optional(),
  entranceExam: z.string().max(80).optional(),
  entrancePercentile: z.number().min(0).max(100).optional().nullable(),
  answersJson: z.record(z.any()).default({}),
  consentTtpProcessing: z.boolean().refine((v) => v === true, 'TTP application processing consent is required'),
  consentPartnerSharing: z.boolean().default(false),
  consentTtpPromo: z.boolean().default(false),
  consentOtherPromo: z.boolean().default(false),
  attribution: z
    .object({
      sourcePage: z.string().optional(),
      ctaPlacement: z.string().optional(),
      utmSource: z.string().optional(),
      utmMedium: z.string().optional(),
      utmCampaign: z.string().optional(),
      referralCode: z.string().optional(),
    })
    .optional(),
});

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get('ttp_auth_token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const user = await verifyUserRole(token);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const supabase = getPrivilegedServerSupabase();
    const { data, error } = await supabase
      .from('admission_applications')
      .select(`
        id,
        application_ref,
        college_id,
        programme_id,
        campaign_id,
        academic_year,
        entrance_exam,
        entrance_percentile,
        status,
        sharing_status,
        created_at,
        updated_at,
        colleges(name, slug, city),
        programmes(name, degree_type, admission_route),
        application_campaigns(name, official_apply_url, cta_label)
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      if (error.code === '42P01' || error.code === 'PGRST205') {
        return NextResponse.json({ applications: [], migrationRequired: true });
      }
      return NextResponse.json({ error: 'Failed to retrieve your applications.' }, { status: 500 });
    }

    const formatted = (data || []).map((row: any) => ({
      ...row,
      college_name: row.colleges?.name,
      college_slug: row.colleges?.slug,
      programme_name: row.programmes?.name,
      degree_type: row.programmes?.degree_type,
      admission_route: row.programmes?.admission_route,
      campaign_name: row.application_campaigns?.name,
      official_apply_url: row.application_campaigns?.official_apply_url,
    }));

    return NextResponse.json({ applications: formatted });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
  const userAgent = request.headers.get('user-agent') || 'unknown';
  let actorId = `guest:${ip}`;
  let idempKey: string | null = null;
  let idempOwnerToken = '';

  try {
    const rate = await checkDistributedRateLimit(`application:ip:${ip}`, 10, 60);
    if (!rate.allowed) {
      if (rate.errorUnavailable) {
        return NextResponse.json(
          { error: 'Rate-limit service temporarily unavailable. Please try again shortly.' },
          { status: 503 }
        );
      }
      return NextResponse.json(
        { error: 'Too many application requests. Please wait a minute before trying again.' },
        { status: 429, headers: { 'Retry-After': '60' } }
      );
    }

    // Optional authenticated user detection (supports both logged-in students & guests)
    const token = request.cookies.get('ttp_auth_token')?.value;
    let userId: string | null = null;
    if (token) {
      const profile = await verifyUserRole(token);
      if (profile) {
        userId = profile.id;
        actorId = `user:${profile.id}`;
      }
    }

    const rawBody = await request.json();
    const parsed = submitAppSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid application form submission.' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    idempKey = request.headers.get('x-idempotency-key') || data.idempotencyKey || null;

    const idemp = await claimIdempotencyKey({
      actorId,
      operation: 'submit_application',
      idempotencyKey: idempKey,
      payload: data,
    });

    if (idemp.action === 'replay') {
      return NextResponse.json(idemp.responseBody, { status: idemp.status || 200 });
    }
    if (idemp.action === 'conflict' || idemp.action === 'in_progress') {
      return NextResponse.json({ error: idemp.message }, { status: 409 });
    }
    if (idemp.action === 'error') {
      return NextResponse.json({ error: idemp.message }, { status: idemp.status || 503 });
    }
    idempOwnerToken = idemp.ownerToken || '';

    const result = await submitStudentApplication({
      userId,
      campaignId: data.campaignId,
      formVersionId: data.formVersionId,
      collegeId: data.collegeId,
      programmeId: data.programmeId,
      applicantName: data.applicantName,
      applicantPhone: data.applicantPhone,
      applicantEmail: data.applicantEmail,
      applicantCity: data.applicantCity,
      applicantState: data.applicantState,
      entranceExam: data.entranceExam,
      entrancePercentile: data.entrancePercentile ?? null,
      answersJson: data.answersJson,
      consentTtpProcessing: data.consentTtpProcessing,
      consentPartnerSharing: data.consentPartnerSharing,
      consentTtpPromo: data.consentTtpPromo,
      consentOtherPromo: data.consentOtherPromo,
      attribution: data.attribution || {},
      ipAddress: ip,
      userAgent,
    });

    const responsePayload = {
      success: true,
      isDuplicate: result.isDuplicate,
      message: result.message,
      application: result.application,
    };

    try {
      await completeIdempotencyKey({
        actorId,
        operation: 'submit_application',
        idempotencyKey: idempKey,
        ownerToken: idemp.ownerToken || '',
        status: 'completed',
        responseStatus: 200,
        responseBody: responsePayload,
      });
    } catch (finalErr) {
      // Business mutation already committed; do NOT mark key as 'failed' so duplicate retry cannot run
      console.error('[Applications] Idempotency finalization warning after commit:', finalErr);
    }

    return NextResponse.json(responsePayload);
  } catch (err: any) {
    const errMsg = String(err?.message || 'Submission failed');
    const status = errMsg.startsWith('VALIDATION_ERROR:') ? 400 : errMsg.startsWith('AUTH_REQUIRED:') ? 401 : 500;

    if (idempOwnerToken) {
      await completeIdempotencyKey({
        actorId,
        operation: 'submit_application',
        idempotencyKey: idempKey,
        ownerToken: idempOwnerToken,
        status: 'failed',
        responseStatus: status,
        responseBody: { error: errMsg.replace(/^[A-Z_]+:\s*/, '') },
      }).catch(() => {});
    }

    return NextResponse.json({ error: errMsg.replace(/^[A-Z_]+:\s*/, '') }, { status });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const token = request.cookies.get('ttp_auth_token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const user = await verifyUserRole(token);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const { applicationId, action } = body;

    if (!applicationId || action !== 'withdraw') {
      return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
    }

    const supabase = getPrivilegedServerSupabase();
    const { data: rpcResult, error: rpcError } = await supabase.rpc('withdraw_student_application', {
      p_application_id: applicationId,
      p_user_id: user.id,
      p_actor_name: user.fullName || 'Applicant',
    });

    if (rpcError) {
      return NextResponse.json({ error: 'Transactional withdrawal failed.' }, { status: 500 });
    }

    if (!rpcResult?.ok) {
      return NextResponse.json(
        { error: rpcResult?.error || 'Withdrawal rejected.' },
        { status: rpcResult?.status || 400 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
