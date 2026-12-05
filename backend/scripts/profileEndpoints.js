const http = require('http');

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

function benchmarkEndpoint(ep) {
  return new Promise((resolve) => {
    const start = Date.now();
    http.get(`http://127.0.0.1:3000${ep.path}`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        const duration = Date.now() - start;
        resolve({ name: ep.name, path: ep.path, status: res.statusCode, duration, bytes: data.length });
      });
    }).on('error', (err) => {
      resolve({ name: ep.name, path: ep.path, status: 'ERROR', duration: Date.now() - start, error: err.message });
    });
  });
}

async function runBenchmark() {
  console.log('=== ENDPOINT LATENCY PROFILING (127.0.0.1:3000) ===\n');
  console.log('-- Pass 1 (First Request) --');
  for (const ep of endpoints) {
    const result = await benchmarkEndpoint(ep);
    console.log(`[${result.status}] ${result.name} -> ${result.duration}ms (${result.bytes || 0} bytes)`);
  }
  console.log('\n-- Pass 2 (Warm Cache) --');
  for (const ep of endpoints) {
    const result = await benchmarkEndpoint(ep);
    console.log(`[${result.status}] ${result.name} -> ${result.duration}ms (${result.bytes || 0} bytes)`);
  }
}

runBenchmark();
