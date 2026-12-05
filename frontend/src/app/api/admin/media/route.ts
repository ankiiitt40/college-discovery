import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getPrivilegedServerSupabase, logPlatformAudit } from '@/lib/serverDb';
import { requireAdmin } from '@/lib/adminAuth';
import { StorageService, BUCKET_PUBLIC, BUCKET_PRIVATE } from '@/lib/storageService';

export const dynamic = 'force-dynamic';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]); // Prohibit SVG uploads to prevent XSS / malicious XML script injection
const ALLOWED_CATEGORIES = new Set(['campus', 'logo', 'report', 'mentor', 'card', 'hero']);
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export async function GET(request: NextRequest) {
  try {
    const auth = await requireAdmin(request);
    if (auth.error) return auth.error;

    const supabase = getPrivilegedServerSupabase();
    const { data: rawAssets, error } = await supabase
      .from('media_assets')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // For private assets (e.g. internal reports), generate fresh authenticated signed URLs
    const assets = await Promise.all(
      (rawAssets || []).map(async (asset: any) => {
        const bucket = asset.bucket_name || (asset.category === 'report' ? BUCKET_PRIVATE : BUCKET_PUBLIC);
        let resolvedUrl = asset.public_url;
        if (asset.is_private || bucket === BUCKET_PRIVATE) {
          const signed = await StorageService.createSignedUrl(supabase, bucket, asset.storage_path, 3600);
          resolvedUrl = signed || null;
        }
        return {
          ...asset,
          resolved_url: resolvedUrl,
        };
      })
    );

    return NextResponse.json({ assets });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireAdmin(request);
    if (auth.error) return auth.error;

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const category = String(formData.get('category') || 'campus').toLowerCase().trim();
    const associatedPage = String(formData.get('associatedPage') || 'General').trim();

    if (!ALLOWED_CATEGORIES.has(category)) {
      return NextResponse.json({ error: 'Invalid category. Allowed: campus, logo, report, mentor.' }, { status: 400 });
    }

    if (!file) {
      return NextResponse.json({ error: 'No file provided.' }, { status: 400 });
    }
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: `Unsupported or prohibited file type (${file.type}). Allowed: JPEG, PNG, WebP, PDF.` },
        { status: 400 }
      );
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: 'File exceeds maximum allowed size of 10 MB.' },
        { status: 400 }
      );
    }

    const rawBuffer = Buffer.from(await file.arrayBuffer());
    const validateFileMagicBytes = StorageService.validateMagicBytes;
    if (!validateFileMagicBytes(rawBuffer, file.type)) {
      return NextResponse.json(
        { error: 'File content does not match declared MIME signature.' },
        { status: 400 }
      );
    }

    // Genuine quality-aware image optimization & WebP conversion with pixel dimension limits
    const optimized = await StorageService.optimizeBufferAsync(rawBuffer, file.type, category);
    const buffer = optimized.buffer;
    const hash = optimized.hash;
    const finalMimeType = optimized.mimeType;
    const dimensions = optimized.width > 0 ? { width: optimized.width, height: optimized.height } : null;

    const isPrivate = category === 'report'; // Internal reports are stored in private bucket
    const targetBucket = isPrivate ? StorageService.BUCKET_PRIVATE : StorageService.BUCKET_PUBLIC;

    const supabase = getPrivilegedServerSupabase();
    await StorageService.ensureBuckets(supabase);

    // Privacy-aware Content-hash deduplication: Scoped strictly to the target bucket and visibility
    const { data: existingAsset } = await supabase
      .from('media_assets')
      .select('*')
      .eq('content_hash', hash)
      .eq('is_public', !isPrivate)
      .eq('bucket_name', targetBucket)
      .maybeSingle();

    if (existingAsset) {
      return NextResponse.json({
        success: true,
        asset: existingAsset,
        deduplicated: true,
        message: 'Identical file already exists in this security domain; reused existing asset.',
      });
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${category}/${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${safeName}`;

    const { error: uploadErr } = await supabase.storage
      .from(targetBucket)
      .upload(storagePath, buffer, {
        contentType: finalMimeType,
        upsert: false,
        cacheControl: isPrivate ? 'no-cache, private' : 'public, max-age=31536000, immutable',
      });

    if (uploadErr) {
      return NextResponse.json({ error: `Upload failed: ${uploadErr.message}` }, { status: 500 });
    }

    let publicUrl: string | null = null;
    let signedUrl: string | null = null;

    if (isPrivate) {
      signedUrl = await StorageService.createSignedUrl(supabase, targetBucket, storagePath, 3600);
    } else {
      const { data: urlData } = supabase.storage.from(targetBucket).getPublicUrl(storagePath);
      publicUrl = urlData.publicUrl;
    }

    const { data: asset, error: metaErr } = await supabase
      .from('media_assets')
      .insert({
        name: file.name,
        category,
        bucket_name: targetBucket,
        storage_path: storagePath,
        public_url: publicUrl || '',
        mime_type: file.type,
        size_bytes: buffer.length,
        original_size_bytes: rawBuffer.length,
        dimensions: dimensions ? `${dimensions.width}x${dimensions.height}` : null,
        content_hash: hash,
        associated_page: associatedPage,
        is_public: !isPrivate,
        is_private: isPrivate,
        uploaded_by: auth.admin.id,
      })
      .select()
      .single();

    if (metaErr) {
      // Roll back storage upload if metadata persistence fails
      await supabase.storage.from(targetBucket).remove([storagePath]);
      return NextResponse.json({ error: `Metadata persistence failed: ${metaErr.message}` }, { status: 500 });
    }

    await logPlatformAudit({
      actorId: auth.admin.id,
      actorEmail: auth.admin.email,
      actorRole: auth.admin.role,
      action: 'UPLOADED_MEDIA_ASSET',
      resourceType: 'media_assets',
      resourceId: asset.id,
      details: {
        name: file.name,
        category,
        bucket: targetBucket,
        isPrivate,
        size: buffer.length,
        originalSize: rawBuffer.length,
        savedBytes: rawBuffer.length - buffer.length,
      },
    });

    return NextResponse.json({
      success: true,
      asset: {
        ...asset,
        resolved_url: signedUrl || publicUrl,
      },
      savedBytes: rawBuffer.length - buffer.length,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireAdmin(request);
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Asset ID is required.' }, { status: 400 });

    const supabase = getPrivilegedServerSupabase();
    const { data: existing, error: fetchErr } = await supabase
      .from('media_assets')
      .select('id, bucket_name, storage_path, category')
      .eq('id', id)
      .maybeSingle();

    if (fetchErr) return NextResponse.json({ error: fetchErr.message }, { status: 500 });
    if (!existing) return NextResponse.json({ error: 'Asset not found.' }, { status: 404 });

    const targetBucket = existing.bucket_name || (existing.category === 'report' ? BUCKET_PRIVATE : BUCKET_PUBLIC);
    const { error: storageDelErr } = await supabase.storage.from(targetBucket).remove([existing.storage_path]);
    if (storageDelErr) {
      console.warn('Storage file deletion warning:', storageDelErr.message);
    }

    const { error: delErr } = await supabase.from('media_assets').delete().eq('id', id);
    if (delErr) return NextResponse.json({ error: delErr.message }, { status: 500 });

    return NextResponse.json({ success: true, deletedId: id });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
