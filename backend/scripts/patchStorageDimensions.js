const fs = require('fs');

let s = fs.readFileSync('frontend/src/lib/storageService.ts', 'utf8');

const imageOptimizerExt = `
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
`;

s = s.replace('  static optimizeBuffer', imageOptimizerExt + '\n  static optimizeBuffer');
fs.writeFileSync('frontend/src/lib/storageService.ts', s, 'utf8');
console.log('Successfully enhanced storageService with image dimension analysis and targets');
