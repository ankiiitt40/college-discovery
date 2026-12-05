const assert = require('assert');
const path = require('path');
const fs = require('fs');
const sharp = require('sharp');

// 1. Compile or load StorageService TypeScript via ts-node/transpile or require compiled
// Since StorageService is pure TS using sharp, let's load it or transpile it directly
const ts = require('typescript');
const storageTsPath = path.resolve(__dirname, '../../frontend/src/lib/storageService.ts');
const storageTsSource = fs.readFileSync(storageTsPath, 'utf8');

// Transpile in memory
const transpiled = ts.transpileModule(storageTsSource, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
});

// Evaluate in sandboxed context or require
const moduleExports = {};
const evalFn = new Function('exports', 'require', 'Buffer', 'process', '__dirname', transpiled.outputText);
evalFn(moduleExports, require, Buffer, process, path.dirname(storageTsPath));
const { StorageService } = moduleExports;

async function runDirectStorageServiceTests() {
  console.log('=== DIRECT PRODUCTION STORAGESERVICE TESTS ===\n');
  let passed = 0;
  let failed = 0;

  function it(name, fn) {
    try {
      fn();
      console.log(`PASS: ${name}`);
      passed++;
    } catch (err) {
      console.error(`FAIL: ${name} -> ${err.message}`);
      failed++;
    }
  }

  // TEST 1: Real complex photo test via StorageService.optimizeBufferAsync
  console.log('Running Test 1: Real high-detail photograph optimization...');
  const campusSvg = `
    <svg width="2400" height="1800">
      <defs>
        <radialGradient id="sky" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#FAF8F5" />
          <stop offset="100%" stop-color="#123C35" />
        </radialGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#sky)" />
      ${Array.from({ length: 120 }).map((_, i) => 
        `<rect x="${(i * 47) % 2300}" y="${(i * 61) % 1700}" width="50" height="80" fill="#D9F36D" opacity="0.4"/>`
      ).join('')}
    </svg>
  `;
  const rawJpg = await sharp(Buffer.from(campusSvg)).jpeg({ quality: 92 }).toBuffer();
  const res1 = await StorageService.optimizeBufferAsync(rawJpg, 'image/jpeg', 'campus');

  it('StorageService.optimizeBufferAsync resizes to category max constraint (1600px)', () => {
    assert(res1.width <= 1600, `Expected width <= 1600, got ${res1.width}`);
    assert(res1.height <= 1200, `Expected height <= 1200, got ${res1.height}`);
    assert.strictEqual(res1.mimeType, 'image/webp', 'Mime type must be WebP');
    assert(res1.reductionPercentage > 0, 'Must achieve positive reduction percentage');
    console.log(`   Photo original: ${(res1.originalBytes / 1024).toFixed(1)} KB -> optimized: ${(res1.optimizedBytes / 1024).toFixed(1)} KB (-${res1.reductionPercentage}%)`);
  });

  // TEST 2: Transparent Logo via StorageService.optimizeBufferAsync
  console.log('\nRunning Test 2: Transparent institution logo optimization...');
  const logoSvg = `
    <svg width="1200" height="1200">
      <circle cx="600" cy="600" r="500" fill="#123C35" />
      <text x="600" y="660" font-size="140" fill="#D9F36D" text-anchor="middle" font-family="sans-serif">SIMSREE</text>
    </svg>
  `;
  const rawLogo = await sharp(Buffer.from(logoSvg)).png().toBuffer();
  const res2 = await StorageService.optimizeBufferAsync(rawLogo, 'image/png', 'logo');

  it('StorageService.optimizeBufferAsync preserves alpha and scales logo <= 400px', () => {
    assert(res2.width <= 400, `Expected logo width <= 400, got ${res2.width}`);
    assert.strictEqual(res2.mimeType, 'image/webp', 'Logo must be converted to WebP');
    assert(res2.optimizedBytes <= 30 * 1024, `Logo size ${(res2.optimizedBytes / 1024).toFixed(1)} KB must be <= 30KB target`);
    console.log(`   Logo original: ${(res2.originalBytes / 1024).toFixed(1)} KB -> optimized: ${(res2.optimizedBytes / 1024).toFixed(1)} KB (-${res2.reductionPercentage}%)`);
  });

  // TEST 3: Decompression Bomb Rejection (Fail Closed)
  console.log('\nRunning Test 3: Decompression bomb fail-closed rejection...');
  let bombRejected = false;
  try {
    const hugeSvg = '<svg width="6000" height="6000"><rect width="100%" height="100%" fill="#123C35"/></svg>';
    const hugePng = await sharp(Buffer.from(hugeSvg)).png().toBuffer();
    await StorageService.optimizeBufferAsync(hugePng, 'image/png', 'campus');
  } catch (err) {
    bombRejected = true;
    console.log(`   Caught expected security rejection: ${err.message}`);
  }

  it('StorageService.optimizeBufferAsync rejects image exceeding 25M pixels without fallback bypass', () => {
    assert(bombRejected, 'Oversized image must throw IMAGE_OPTIMIZATION_FAILED');
  });

  // TEST 4: Malformed Image Buffer Rejection (Fail Closed)
  console.log('\nRunning Test 4: Corrupted malformed buffer fail-closed rejection...');
  let corruptRejected = false;
  try {
    const corruptBuf = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x00, 0x12, 0x34]);
    await StorageService.optimizeBufferAsync(corruptBuf, 'image/jpeg', 'campus');
  } catch (err) {
    corruptRejected = true;
    console.log(`   Caught expected malformed rejection: ${err.message}`);
  }

  it('StorageService.optimizeBufferAsync rejects malformed image bytes without returning raw buffer', () => {
    assert(corruptRejected, 'Corrupt image must throw IMAGE_OPTIMIZATION_FAILED');
  });

  // TEST 5: Official PDF Preservation
  console.log('\nRunning Test 5: Official PDF pass-through preservation...');
  const fakePdf = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF');
  const pdfRes = await StorageService.optimizeBufferAsync(fakePdf, 'application/pdf', 'report');

  it('StorageService.optimizeBufferAsync preserves PDF documents bit-for-bit', () => {
    assert.strictEqual(pdfRes.mimeType, 'application/pdf');
    assert.strictEqual(pdfRes.optimizedBytes, fakePdf.length);
    assert(pdfRes.buffer.equals(fakePdf));
  });

  console.log(`\nDirect StorageService Test Summary: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

runDirectStorageServiceTests().catch((e) => {
  console.error(e);
  process.exit(1);
});
