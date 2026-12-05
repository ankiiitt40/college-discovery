import * as crypto from 'crypto';
import type { SupabaseClient } from '@supabase/supabase-js';

export const BUCKET_PUBLIC = 'ttp-public-media';
export const BUCKET_PRIVATE = 'ttp-private-media';

export interface StorageUploadResult {
  bucket: string;
  storagePath: string;
  publicUrl: string | null;
  signedUrl: string | null;
  contentHash: string;
  originalBytes: number;
  finalBytes: number;
  isPrivate: boolean;
}

export class StorageService {
  static readonly BUCKET_PUBLIC = BUCKET_PUBLIC;
  static readonly BUCKET_PRIVATE = BUCKET_PRIVATE;
  /**
   * Ensures the public and private buckets exist in Supabase Storage with checked errors
   * and strict verification that private buckets are never accidentally public.
   */
  static async ensureBuckets(supabase: SupabaseClient): Promise<void> {
    const { data: buckets, error: listError } = await supabase.storage.listBuckets();
    if (listError) {
      throw new Error(`STORAGE_CONFIGURATION_ERROR: Failed to list storage buckets: ${listError.message}`);
    }

    const bucketMap = new Map((buckets || []).map((b) => [b.name, b]));

    // Validate or create BUCKET_PUBLIC
    const pub = bucketMap.get(BUCKET_PUBLIC);
    if (!pub) {
      const { error: createErr } = await supabase.storage.createBucket(BUCKET_PUBLIC, {
        public: true,
        fileSizeLimit: 10 * 1024 * 1024,
      });
      if (createErr && !createErr.message.includes('already exists')) {
        throw new Error(`STORAGE_PROVISION_ERROR: Failed to create public bucket: ${createErr.message}`);
      }
    }

    // Validate or create BUCKET_PRIVATE
    const priv = bucketMap.get(BUCKET_PRIVATE);
    if (!priv) {
      const { error: createErr } = await supabase.storage.createBucket(BUCKET_PRIVATE, {
        public: false, // Strictly private bucket
        fileSizeLimit: 25 * 1024 * 1024,
      });
      if (createErr && !createErr.message.includes('already exists')) {
        throw new Error(`STORAGE_PROVISION_ERROR: Failed to create private bucket: ${createErr.message}`);
      }
    } else if (priv.public === true) {
      // Security defense: fail closed if private bucket was accidentally made public
      throw new Error(
        `STORAGE_SECURITY_VIOLATION: Private bucket '${BUCKET_PRIVATE}' is misconfigured with public: true. Refusing operation to prevent data exposure.`
      );
    }
  }

  /**
   * Generates a 60-minute signed URL for reading a private object.
   */
  static async createSignedUrl(
    supabase: SupabaseClient,
    bucket: string,
    storagePath: string,
    expiresInSeconds: number = 3600
  ): Promise<string | null> {
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(storagePath, expiresInSeconds);
    if (error || !data) return null;
    return data.signedUrl;
  }

  /**
   * Validates binary magic byte headers to prevent disguised script or HTML execution.
   */
  static validateMagicBytes(buffer: Buffer, mimeType: string): boolean {
    if (buffer.length < 4) return false;
    if (mimeType === 'image/jpeg') {
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    }
    if (mimeType === 'image/png') {
      return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
    }
    if (mimeType === 'image/webp') {
      return buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
    }
    if (mimeType === 'application/pdf') {
      return buffer.toString('ascii', 0, 4) === '%PDF';
    }
    return false;
  }

  /**
   * Helper alias for regression tests expecting validateFileMagicBytes
   */
  static validateFileMagicBytes(buffer: Buffer, mimeType: string): boolean {
    return StorageService.validateMagicBytes(buffer, mimeType);
  }

  /**
   * Low-cost in-memory EXIF metadata stripping.
   */
  static stripExifMetadata(buffer: Buffer, mimeType: string): Buffer {
    if (mimeType === 'image/jpeg' && buffer.length > 100) {
      try {
        let offset = 2;
        while (offset < buffer.length - 4) {
          if (buffer[offset] === 0xff && buffer[offset + 1] === 0xe1) {
            const len = buffer.readUInt16BE(offset + 2);
            if (offset + 2 + len <= buffer.length) {
              return Buffer.concat([buffer.subarray(0, offset), buffer.subarray(offset + 2 + len)]);
            }
          }
          offset++;
        }
      } catch {
        return buffer;
      }
    }
    return buffer;
  }

  /**
   * Lightweight in-memory image metadata stripper / optimizer without heavy C-bindings.
   * Strips unnecessary metadata headers (JPEG APP1/EXIF segments) and computes SHA-256 hash for deduplication.
   */

  /**
   * Category-specific dimension constraints and target sizes (in KB)
   */
  static readonly CATEGORY_TARGETS: Record<string, { maxDim: number; targetKb: number }> = {
    logo: { maxDim: 400, targetKb: 30 },
    card: { maxDim: 800, targetKb: 100 },
    campus: { maxDim: 1600, targetKb: 150 },
    hero: { maxDim: 1920, targetKb: 250 },
    mentor: { maxDim: 600, targetKb: 60 },
  };

  /**
   * Parses dimension headers (PNG IHDR, JPEG SOF0/SOF2, WebP VP8/VP8L/VP8X)
   */
  static getImageDimensions(buffer: Buffer, mimeType: string): { width: number; height: number } | null {
    try {
      if (mimeType === 'image/png' && buffer.length >= 24) {
        return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
      }
      if (mimeType === 'image/jpeg') {
        let offset = 2;
        while (offset < buffer.length - 8) {
          if (buffer[offset] === 0xff) {
            const marker = buffer[offset + 1];
            if (marker === 0xc0 || marker === 0xc2) { // SOF0 or SOF2
              return { height: buffer.readUInt16BE(offset + 5), width: buffer.readUInt16BE(offset + 7) };
            }
            const len = buffer.readUInt16BE(offset + 2);
            offset += 2 + len;
          } else {
            offset++;
          }
        }
      }
      if (mimeType === 'image/webp' && buffer.length >= 30) {
        if (buffer.toString('ascii', 12, 16) === 'VP8 ') {
          return { width: buffer.readUInt16LE(26) & 0x3fff, height: buffer.readUInt16LE(28) & 0x3fff };
        }
        if (buffer.toString('ascii', 12, 16) === 'VP8L') {
          const b1 = buffer[21], b2 = buffer[22], b3 = buffer[23], b4 = buffer[24];
          return { width: 1 + (((b2 & 0x3f) << 8) | b1), height: 1 + (((b4 & 0xf) << 10) | (b3 << 2) | ((b2 & 0xc0) >> 6)) };
        }
      }
    } catch {}
    return null;
  }

  static async optimizeBufferAsync(
    buffer: Buffer,
    mimeType: string,
    category: string = 'campus'
  ): Promise<{
    buffer: Buffer;
    hash: string;
    mimeType: string;
    width: number;
    height: number;
    originalBytes: number;
    optimizedBytes: number;
    reductionPercentage: number;
  }> {
    const originalBytes = buffer.length;

    // For PDFs or non-image assets, preserve raw content, strip EXIF if applicable
    if (mimeType === 'application/pdf') {
      const hash = crypto.createHash('sha256').update(buffer).digest('hex');
      return {
        buffer,
        hash,
        mimeType,
        width: 0,
        height: 0,
        originalBytes,
        optimizedBytes: originalBytes,
        reductionPercentage: 0,
      };
    }

    try {
      // Lazy load sharp
      const sharp = require('sharp');
      const target = StorageService.CATEGORY_TARGETS[category] || StorageService.CATEGORY_TARGETS.campus;

      // Safe limit of 25 megapixels (e.g. 5000x5000), rejecting decompression bombs or malformed inputs
      let pipeline = sharp(buffer, { failOnError: true, limitInputPixels: 25000000 })
        .rotate(); // Correct EXIF orientation automatically

      const meta = await pipeline.metadata();
      const currentWidth = meta.width || 800;
      const currentHeight = meta.height || 600;

      // Actual pixel resizing constraint (preserving aspect ratio, without enlargement)
      if (currentWidth > target.maxDim || currentHeight > target.maxDim) {
        pipeline = pipeline.resize({
          width: currentWidth >= currentHeight ? target.maxDim : undefined,
          height: currentHeight > currentWidth ? target.maxDim : undefined,
          fit: 'inside',
          withoutEnlargement: true,
        });
      }

      // WebP conversion with quality tuning based on category
      const quality = category === 'logo' ? 90 : category === 'hero' ? 82 : 80;
      const optimizedBuffer = await pipeline
        .webp({ quality, alphaQuality: 90, effort: 4 })
        .toBuffer();

      const optimizedMeta = await sharp(optimizedBuffer).metadata();
      const optimizedBytes = optimizedBuffer.length;
      const hash = crypto.createHash('sha256').update(optimizedBuffer).digest('hex');
      const reductionPercentage = Math.round(((originalBytes - optimizedBytes) / originalBytes) * 100);

      return {
        buffer: optimizedBuffer,
        hash,
        mimeType: 'image/webp',
        width: optimizedMeta.width || currentWidth,
        height: optimizedMeta.height || currentHeight,
        originalBytes,
        optimizedBytes,
        reductionPercentage,
      };
    } catch (err: any) {
      // Fail closed: reject malformed or oversized images rather than bypassing security checks
      throw new Error(`IMAGE_OPTIMIZATION_FAILED: Could not decode or process image (${err.message}). Upload rejected.`);
    }
  }

  static optimizeBuffer(buffer: Buffer, mimeType: string): { buffer: Buffer; hash: string } {
    const stripped = StorageService.stripExifMetadata(buffer, mimeType);
    const hash = crypto.createHash('sha256').update(stripped).digest('hex');
    return { buffer: stripped, hash };
  }
}
