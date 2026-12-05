import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { requireAdmin } from '@/lib/adminAuth';
import { listFormTemplates, saveAndPublishFormTemplate } from '@backend/services/applicationService';
import { claimIdempotencyKey, completeIdempotencyKey } from '@backend/services/idempotencyService';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (auth.error) return auth.error;

  try {
    const result = await listFormTemplates();
    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (auth.error) return auth.error;

  const actorId = auth.admin.id || auth.admin.email || 'admin';
  const body = await request.json();
  const idempKey = request.headers.get('x-idempotency-key') || body.idempotencyKey || null;
  let idempOwnerToken = '';

  try {
    const idemp = await claimIdempotencyKey({
      actorId,
      operation: 'save_form_template',
      idempotencyKey: idempKey,
      payload: body,
    });
    if (idemp.action === 'replay') return NextResponse.json(idemp.responseBody, { status: idemp.status || 200 });
    if (idemp.action === 'conflict' || idemp.action === 'in_progress') {
      return NextResponse.json({ error: idemp.message }, { status: 409 });
    }
    if (idemp.action === 'error') {
      return NextResponse.json({ error: idemp.message }, { status: idemp.status || 503 });
    }
    idempOwnerToken = idemp.ownerToken || '';

    if (!body.name || !body.schema_json) {
      return NextResponse.json({ error: 'Form template name and schema_json are required.' }, { status: 400 });
    }

    const saved = await saveAndPublishFormTemplate({
      id: body.id,
      name: body.name,
      slug: body.slug,
      description: body.description,
      heading: body.heading || body.name,
      success_message:
        body.success_message || 'Your application has been submitted to The Top Percentile admissions desk.',
      consent_ttp_text:
        body.consent_ttp_text ||
        'I authorize The Top Percentile (TTP) to process my application details and coordinate admissions guidance.',
      consent_partner_text:
        body.consent_partner_text ||
        'I authorize TTP to share my application profile with the selected college / authorized admission partner.',
      schema_json: body.schema_json,
      publish: Boolean(body.publish),
      actorId: auth.admin.id,
    });

    const resp = { success: true, ...saved };
    await completeIdempotencyKey({
      actorId,
      operation: 'save_form_template',
      idempotencyKey: idempKey,
      ownerToken: idemp.ownerToken || '',
      status: 'completed',
      responseStatus: 200,
      responseBody: resp,
    });

    revalidateTag('public-campaigns');
    return NextResponse.json(resp);
  } catch (err: any) {
    if (idempOwnerToken) {
      await completeIdempotencyKey({
        actorId,
        operation: 'save_form_template',
        idempotencyKey: idempKey,
        ownerToken: idempOwnerToken,
        status: 'failed',
        responseStatus: 500,
        responseBody: { error: err.message },
      }).catch(() => {});
    }
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
