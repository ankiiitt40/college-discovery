import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag, revalidatePath } from 'next/cache';
import { saveProgramme, saveAdmissionCycle, saveCutoff } from '@backend/services/adminCmsService';
import { requireAdmin } from '@/lib/adminAuth';

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAdmin(req);
    if (auth.error) return auth.error;

    const body = await req.json();
    const { action, collegeId, programmeId, data } = body;

    if (!collegeId) {
      return NextResponse.json({ error: 'College ID is required.' }, { status: 400 });
    }

    const actor = auth.admin.fullName || auth.admin.email || 'Admin';

    if (action === 'save_programme') {
      const prog = await saveProgramme(collegeId, data, actor);
      revalidateTag('public-colleges');
      revalidatePath('/colleges');
      return NextResponse.json({ success: true, programme: prog });
    } else if (action === 'save_cycle') {
      const cycle = await saveAdmissionCycle(collegeId, programmeId, data, actor);
      revalidateTag('public-colleges');
      revalidatePath('/open-applications');
      return NextResponse.json({ success: true, cycle });
    } else if (action === 'save_cutoff') {
      const cutoff = await saveCutoff(collegeId, programmeId, data, actor);
      revalidateTag('public-colleges');
      revalidatePath('/colleges');
      return NextResponse.json({ success: true, cutoff });
    }

    return NextResponse.json({ error: 'Invalid CMS action.' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
