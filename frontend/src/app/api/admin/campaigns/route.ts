import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { requireAdmin } from '@/lib/adminAuth';
import { listCampaigns, saveCampaign } from '@backend/services/applicationService';
import { claimIdempotencyKey, completeIdempotencyKey } from '@backend/services/idempotencyService';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (auth.error) return auth.error;

  try {
    const result = await listCampaigns(false);
    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (auth.error) return auth.error;

  const actorId = auth.admin.id || 'admin';
  const body = await request.json();
  const idempKey = request.headers.get('x-idempotency-key') || body.idempotencyKey || null;
  let idempOwnerToken = '';

  try {
    const idemp = await claimIdempotencyKey({
      actorId,
      operation: 'save_campaign',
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

    if (!body.name || !body.college_id || !body.programme_id || !body.form_template_id) {
      return NextResponse.json(
        { error: 'Campaign name, college, programme, and form template are required.' },
        { status: 400 }
      );
    }

    const campaign = await saveCampaign(body);
    const resp = { success: true, campaign };

    await completeIdempotencyKey({
      actorId,
      operation: 'save_campaign',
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
        operation: 'save_campaign',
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
