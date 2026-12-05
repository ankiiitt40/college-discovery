import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag, revalidatePath } from 'next/cache';
import { getAllTickersAsync, saveTickerAsync, deleteTickerAsync } from '@backend/services/adminCmsService';
import { requireAdmin } from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;

  try {
    const tickers = await getAllTickersAsync();
    return NextResponse.json({ tickers });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAdmin(req);
    if (auth.error) return auth.error;

    const body = await req.json();
    if (!body.text) {
      return NextResponse.json({ error: 'Announcement text is required.' }, { status: 400 });
    }
    const saved = await saveTickerAsync(body, auth.admin.fullName || 'Admin');
    revalidateTag('public-ticker');
    revalidatePath('/');
    return NextResponse.json({ success: true, ticker: saved });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = await requireAdmin(req);
    if (auth.error) return auth.error;

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'ID is required' }, { status: 400 });
    const deleted = await deleteTickerAsync(id, auth.admin.fullName || 'Admin');
    revalidateTag('public-ticker');
    revalidatePath('/');
    return NextResponse.json({ success: deleted });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
