import { NextRequest, NextResponse } from 'next/server';
import { addLead, getCollegeById } from '@backend/services/adminCmsService';
import { checkDistributedRateLimit } from '@backend/services/rateLimitService';
import { normalizeToE164 } from '@backend/shared/utils/phone';
import { leadSubmissionSchema } from '@/lib/schemas';

export async function POST(req: NextRequest) {
  try {
    const isProduction = process.env.NODE_ENV === 'production';
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
    const userAgent = req.headers.get('user-agent') || 'unknown';

    // 1. Atomic Distributed Rate Limiting Guard
    const rateLimit = await checkDistributedRateLimit(`lead:ip:${ip}`, 5, 60);
    if (!rateLimit.allowed) {
      if (rateLimit.errorUnavailable) {
        return NextResponse.json(
          { error: 'Rate-limit service temporarily unavailable. Please try again shortly.' },
          { status: 503 }
        );
      }
      return NextResponse.json(
        { error: 'Too many lead submissions from this network. Please wait a minute before submitting again.' },
        { status: 429, headers: { 'Retry-After': '60' } }
      );
    }

    const body = await req.json();

    // 2. Strict Runtime Schema Validation with Zod
    const parsed = leadSubmissionSchema.safeParse(body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0]?.message || 'Invalid lead data provided.';
      return NextResponse.json({ error: issue }, { status: 400 });
    }

    const {
      collegeId,
      programmeId,
      cycleId,
      fullName,
      phone,
      email,
      exam,
      score,
      ttpConsent,
      partnerConsent,
      turnstileToken,
    } = parsed.data;

    // Phone validation and normalization to E.164
    const cleanDigits = phone.replace(/[^0-9]/g, '');
    if (cleanDigits.length < 10 || cleanDigits.length > 13) {
      return NextResponse.json(
        { error: 'Invalid phone number format. Please provide a valid 10-digit mobile number.' },
        { status: 400 }
      );
    }
    const e164Phone = normalizeToE164(phone);

    // 3. Independent Consent Enforcement
    if (!ttpConsent && !partnerConsent) {
      return NextResponse.json(
        { error: 'Consent requirement failed: You must explicitly select at least one guidance consent option.' },
        { status: 400 }
      );
    }

    // 4. Mandatory Turnstile Enforcement in Production
    const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;
    let isTurnstileVerified = false;

    if (isProduction && process.env.REQUIRE_TURNSTILE === 'true') {
      // In production, missing Turnstile configuration MUST fail securely
      if (!turnstileSecret || turnstileSecret.includes('placeholder') || turnstileSecret.includes('your-turnstile')) {
        return NextResponse.json(
          { error: 'SECURITY_GATEWAY_ERROR: Bot verification is not properly configured for production.' },
          { status: 500 }
        );
      }

      if (!turnstileToken) {
        return NextResponse.json(
          { error: 'Security verification failed: Cloudflare Turnstile token is required.' },
          { status: 403 }
        );
      }

      const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          secret: turnstileSecret,
          response: turnstileToken,
          remoteip: ip,
        }),
      });

      const verifyData = await verifyRes.json();
      if (!verifyData.success) {
        return NextResponse.json(
          { error: 'Bot verification challenge failed. Please refresh and try again.' },
          { status: 403 }
        );
      }
      isTurnstileVerified = true;
    } else {
      // Local development test mode
      if (turnstileSecret && !turnstileSecret.includes('placeholder')) {
        if (!turnstileToken) {
          return NextResponse.json({ error: 'Turnstile token missing in configured dev' }, { status: 403 });
        }
        isTurnstileVerified = true;
      } else {
        isTurnstileVerified = true;
      }
    }

    const college = collegeId ? getCollegeById(collegeId) : null;
    const programmeName =
      college?.programmes?.find((p) => p.id === programmeId)?.name || 'Management Programme';

    // 5. Ingest Lead with E.164 Normalization, Cycle Binding & Immutable Consent Logs
    const created = await addLead({
      studentName: fullName.trim(),
      phone: e164Phone,
      email: email ? email.trim().toLowerCase() : null,
      collegeId: collegeId || 'general-counseling',
      collegeName: college?.name || 'Brightwayz Admission Counseling',
      programmeId: programmeId || 'prog-default',
      programmeName,
      cycleId: cycleId || null,
      exam: exam || 'MAH MBA CET',
      score: score !== undefined && score !== null ? parseFloat(String(score)) : null,
      status: 'New',
      ttpConsent: !!ttpConsent,
      partnerConsent: !!partnerConsent,
      turnstileVerified: isTurnstileVerified,
      ipAddress: ip,
      userAgent,
      counselorNotes: `Inbound enquiry from ${ip}. Consent: TTP=${!!ttpConsent}, PartnerShare=${!!partnerConsent}`,
    });

    return NextResponse.json({
      success: true,
      message: 'Application assistance recorded successfully.',
      leadId: created.id,
    });
  } catch (error: any) {
    console.error('Server error in /api/leads:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
