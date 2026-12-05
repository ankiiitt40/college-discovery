import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getPrivilegedServerSupabase, logPlatformAudit } from '@/lib/serverDb';
import { requireAdmin } from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const auth = await requireAdmin(request);
    if (auth.error) return auth.error;

    const supabase = getPrivilegedServerSupabase();
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get('slug') || 'home';
    const includeVersions = searchParams.get('versions') === 'true';

    const { data: page, error: pageErr } = await supabase
      .from('cms_pages')
      .select('*, cms_sections(*)')
      .eq('slug', slug)
      .maybeSingle();

    if (pageErr) {
      return NextResponse.json({ error: pageErr.message }, { status: 500 });
    }

    let versions: any[] = [];
    if (includeVersions) {
      const { data: verRows, error: verErr } = await supabase
        .from('cms_versions')
        .select('*')
        .eq('page_slug', slug)
        .order('version_number', { ascending: false })
        .limit(50);

      if (verErr) {
        return NextResponse.json({ error: verErr.message }, { status: 500 });
      }
      versions = verRows || [];
    }

    return NextResponse.json({ page: page || null, versions });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireAdmin(request);
    if (auth.error) return auth.error;
    const admin = auth.admin;

    const body = await request.json();
    const {
      action = 'publish',
      pageSlug = 'home',
      sectionKey,
      content,
      isVisible,
      seoTitle,
      seoDescription,
      expectedUpdatedAt,
      versionId,
    } = body;

    if (!sectionKey && action !== 'rollback') {
      return NextResponse.json({ error: 'sectionKey is required.' }, { status: 400 });
    }

    const supabase = getPrivilegedServerSupabase();

    // Handle Rollback
    if (action === 'rollback') {
      if (!versionId) {
        return NextResponse.json({ error: 'versionId is required for rollback.' }, { status: 400 });
      }

      const { data: targetVer, error: verFetchErr } = await supabase
        .from('cms_versions')
        .select('*')
        .eq('id', versionId)
        .maybeSingle();

      if (verFetchErr) return NextResponse.json({ error: verFetchErr.message }, { status: 500 });
      if (!targetVer) return NextResponse.json({ error: 'Target version not found.' }, { status: 404 });

      const { data: page, error: pageErr } = await supabase
        .from('cms_pages')
        .select('id')
        .eq('slug', targetVer.page_slug)
        .maybeSingle();

      if (pageErr || !page) {
        return NextResponse.json({ error: pageErr?.message || 'CMS page not found.' }, { status: 404 });
      }

      const { error: secErr } = await supabase
        .from('cms_sections')
        .upsert(
          {
            page_id: page.id,
            section_key: targetVer.section_key,
            section_name: targetVer.section_key.replace('_', ' ').toUpperCase(),
            content: targetVer.content,
            is_visible: true,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'page_id,section_key' }
        );

      if (secErr) return NextResponse.json({ error: secErr.message }, { status: 500 });

      revalidatePath('/');
      revalidatePath('/colleges');

      await logPlatformAudit({
        actorId: admin.id,
        actorEmail: admin.email,
        actorRole: admin.role,
        action: 'ROLLED_BACK_CMS_SECTION',
        resourceType: 'cms',
        resourceId: `${targetVer.page_slug}:${targetVer.section_key}`,
        details: { rolledBackToVersion: targetVer.version_number, versionId },
      });

      return NextResponse.json({
        success: true,
        message: `Rolled back ${targetVer.section_key} to version ${targetVer.version_number}.`,
      });
    }

    // Ensure CMS page exists
    let { data: page, error: pageLookupErr } = await supabase
      .from('cms_pages')
      .select('id')
      .eq('slug', pageSlug)
      .maybeSingle();

    if (pageLookupErr) {
      return NextResponse.json({ error: pageLookupErr.message }, { status: 500 });
    }

    if (!page) {
      const { data: newPage, error: createPageErr } = await supabase
        .from('cms_pages')
        .insert({
          slug: pageSlug,
          title: pageSlug === 'home' ? 'Homepage' : pageSlug,
          seo_title: seoTitle || null,
          seo_description: seoDescription || null,
        })
        .select('id')
        .single();

      if (createPageErr || !newPage) {
        return NextResponse.json({ error: createPageErr?.message || 'Failed to create CMS page.' }, { status: 500 });
      }
      page = newPage;
    } else if ((seoTitle || seoDescription) && action === 'publish') {
      const { error: seoUpdateErr } = await supabase
        .from('cms_pages')
        .update({
          seo_title: seoTitle,
          seo_description: seoDescription,
          updated_at: new Date().toISOString(),
        })
        .eq('id', page.id);

      if (seoUpdateErr) {
        return NextResponse.json({ error: seoUpdateErr.message }, { status: 500 });
      }
    }

    // Optimistic concurrency check on cms_sections when expectedUpdatedAt is supplied
    if (expectedUpdatedAt) {
      const { data: existingSec, error: secLookupErr } = await supabase
        .from('cms_sections')
        .select('updated_at')
        .eq('page_id', page.id)
        .eq('section_key', sectionKey)
        .maybeSingle();

      if (secLookupErr) {
        return NextResponse.json({ error: secLookupErr.message }, { status: 500 });
      }
      if (existingSec && existingSec.updated_at && existingSec.updated_at !== expectedUpdatedAt) {
        return NextResponse.json(
          { error: 'Conflict: This section was modified by another administrator. Please reload before saving.' },
          { status: 409 }
        );
      }
    }

    // Compute next version number
    const { data: latestVer, error: verQueryErr } = await supabase
      .from('cms_versions')
      .select('version_number')
      .eq('page_slug', pageSlug)
      .eq('section_key', sectionKey)
      .order('version_number', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (verQueryErr) {
      return NextResponse.json({ error: verQueryErr.message }, { status: 500 });
    }

    const nextVersionNumber = (latestVer?.version_number || 0) + 1;
    const targetStatus = action === 'save_draft' ? 'draft' : 'published';

    const { data: savedVersion, error: verInsertErr } = await supabase
      .from('cms_versions')
      .insert({
        page_slug: pageSlug,
        section_key: sectionKey,
        version_number: nextVersionNumber,
        status: targetStatus,
        content: content || {},
        seo_title: seoTitle || null,
        seo_description: seoDescription || null,
        created_by: admin.id,
        created_by_email: admin.email,
      })
      .select()
      .single();

    if (verInsertErr) {
      return NextResponse.json({ error: verInsertErr.message }, { status: 500 });
    }

    // Only update live cms_sections and revalidate cache when publishing
    if (targetStatus === 'published') {
      const { error: upsertErr } = await supabase.from('cms_sections').upsert(
        {
          page_id: page.id,
          section_key: sectionKey,
          section_name: sectionKey.replace('_', ' ').toUpperCase(),
          content: content || {},
          is_visible: isVisible !== undefined ? isVisible : true,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'page_id,section_key' }
      );

      if (upsertErr) {
        return NextResponse.json({ error: upsertErr.message }, { status: 500 });
      }

      revalidatePath('/');
      revalidatePath('/colleges');
    }

    await logPlatformAudit({
      actorId: admin.id,
      actorEmail: admin.email,
      actorRole: admin.role,
      action: targetStatus === 'draft' ? 'SAVED_CMS_DRAFT' : 'PUBLISHED_CMS_SECTION',
      resourceType: 'cms',
      resourceId: `${pageSlug}:${sectionKey}`,
      details: { sectionKey, versionNumber: nextVersionNumber, status: targetStatus, isVisible },
    });

    return NextResponse.json({
      success: true,
      status: targetStatus,
      version: savedVersion,
      message:
        targetStatus === 'draft'
          ? `Draft v${nextVersionNumber} saved successfully.`
          : `Published v${nextVersionNumber} and revalidated cache!`,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
