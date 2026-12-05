const { spawn } = require('child_process');
const http = require('http');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');
const NEXT_BIN = path.join(ROOT, 'node_modules', 'next', 'dist', 'bin', 'next');

const endpoints = [
  { name: 'Home Page', path: '/' },
  { name: 'Colleges Catalog', path: '/colleges' },
  { name: 'Public Ticker', path: '/api/public/ticker' },
  { name: 'Public Campaigns', path: '/api/public/campaigns' },
  { name: 'Application Cycles', path: '/api/public/application-cycles' },
  { name: 'Admission Timeline', path: '/api/public/admission-timeline?year=2026-2027' },
  { name: 'Search API ("jb")', path: '/api/public/search?q=jb' },
  { name: 'Auth Me Session', path: '/api/auth/me' },
  { name: 'Admin Overview (RBAC Gate)', path: '/api/admin/overview' },
  { name: 'Admin Colleges Summary (RBAC Gate)', path: '/api/admin/colleges?summary=true' },
];

function hit(pathname) {
  return new Promise((resolve) => {
    const start = Date.now();
    const req = http.get(`http://127.0.0.1:3000${pathname}`, (res) => {
      let bytes = 0;
      res.on('data', (chunk) => {
        bytes += chunk.length;
      });
      res.on('end', () => {
        resolve({ status: res.statusCode, duration: Date.now() - start, bytes });
      });
    });
    req.on('error', (err) => {
      resolve({ status: 'ERROR', duration: Date.now() - start, bytes: 0, error: err.message });
    });
    req.setTimeout(15000, () => {
      req.destroy(new Error('Request timeout'));
    });
  });
}

async function waitForServer(timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const res = await hit('/api/auth/me');
    if (res.status !== 'ERROR') return true;
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error('Timed out waiting for Next.js production server');
}

async function main() {
  const child = spawn(process.execPath, [NEXT_BIN, 'start', '-p', '3000', '-H', '127.0.0.1'], {
    cwd: path.join(ROOT, 'frontend'),
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let stderr = '';
  child.stderr.on('data', (chunk) => {
    stderr += chunk.toString();
  });

  try {
    await waitForServer();
    console.log('=== PRODUCTION SERVER LATENCY PROFILING (next start 127.0.0.1:3000) ===\n');

    console.log('-- Pass 1 (Cold/Initial Hits) --');
    for (const ep of endpoints) {
      const r = await hit(ep.path);
      console.log(`[${r.status}] ${ep.name} -> ${r.duration}ms (${r.bytes} bytes)`);
    }

    console.log('\n-- Pass 2 (Warm Cache Hits) --');
    for (const ep of endpoints) {
      const r = await hit(ep.path);
      console.log(`[${r.status}] ${ep.name} -> ${r.duration}ms (${r.bytes} bytes)`);
    }
  } finally {
    child.kill('SIGTERM');
    setTimeout(() => {
      try {
        child.kill('SIGKILL');
      } catch {}
    }, 1000);
    if (stderr.trim()) {
      console.log('\nServer stderr tail:\n' + stderr.trim().split('\n').slice(-5).join('\n'));
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
