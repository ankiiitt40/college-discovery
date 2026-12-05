import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import {
  getAllCollegesAsync,
  getCollegesSummaryAsync,
  saveCollege,
  archiveCollege,
  getAuditLogsAsync,
} from '@backend/services/adminCmsService';
import { claimIdempotencyKey, completeIdempotencyKey } from '@backend/services/idempotencyService';
import { requireAdmin } from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const start = Date.now();
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;

  try {
    const { searchParams } = new URL(req.url);
    const includeArchived = searchParams.get('includeArchived') === 'true';
    const summaryOnly = searchParams.get('summary') === 'true';

    const colleges = summaryOnly
      ? await getCollegesSummaryAsync(includeArchived)
      : await getAllCollegesAsync(includeArchived);

    const auditLogs = searchParams.get('includeLogs') === 'true' ? await getAuditLogsAsync(30) : [];

    return NextResponse.json(
      { colleges, auditLogs, durationMs: Date.now() - start },
      { headers: { 'X-Query-Duration-Ms': String(Date.now() - start) } }
    );
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  let actorId = 'admin';
  let idempKey: string | null = null;
  let idempOwnerToken = '';
  let operation = 'create_college';

  try {
    const auth = await requireAdmin(req);
    if (auth.error) return auth.error;
    actorId = auth.admin.id || auth.admin.email || 'admin';

    const body = await req.json();
    if (!body.name) {
      return NextResponse.json({ error: 'College name is required.' }, { status: 400 });
    }

    operation = body.id ? 'update_college' : 'create_college';
    idempKey = req.headers.get('x-idempotency-key') || body.idempotencyKey || null;

    const idemp = await claimIdempotencyKey({
      actorId,
      operation,
      idempotencyKey: idempKey,
      payload: body,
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

    const saved = await saveCollege(body, auth.admin.fullName || auth.admin.email || 'Admin');
    const responsePayload = { success: true, college: saved };

    try {
      await completeIdempotencyKey({
        actorId,
        operation,
        idempotencyKey: idempKey,
        ownerToken: idemp.ownerToken || '',
        status: 'completed',
        responseStatus: 200,
        responseBody: responsePayload,
      });
    } catch (finalErr) {
      // Business mutation already committed; do NOT mark key as 'failed'
      console.error('[AdminColleges] Idempotency finalization warning after commit:', finalErr);
    }

    // Revalidate native Next.js public caches
    revalidateTag('public-colleges');
    revalidatePath('/');
    revalidatePath('/colleges');
    if (saved.slug) revalidatePath(`/colleges/${saved.slug}`);

    return NextResponse.json(responsePayload);
  } catch (err: any) {
    const isDuplicate = String(err.message || '').startsWith('DUPLICATE_COLLEGE:');
    const status = isDuplicate ? 409 : 500;
    const message = String(err.message || 'Failed to save college').replace(/^DUPLICATE_COLLEGE:\s*/, '');

    if (idempOwnerToken) {
      await completeIdempotencyKey({
        actorId,
        operation,
        idempotencyKey: idempKey,
        ownerToken: idempOwnerToken,
        status: 'failed',
        responseStatus: status,
        responseBody: { error: message },
      }).catch(() => {});
    }

    return NextResponse.json({ error: message }, { status });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = await requireAdmin(req);
    if (auth.error) return auth.error;

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'College ID is required.' }, { status: 400 });
    }

    const archived = await archiveCollege(id, auth.admin.fullName || auth.admin.email || 'Admin');
    if (!archived) {
      return NextResponse.json({ error: 'College record not found in database.' }, { status: 404 });
    }

    revalidateTag('public-colleges');
    revalidatePath('/');
    revalidatePath('/colleges');

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
