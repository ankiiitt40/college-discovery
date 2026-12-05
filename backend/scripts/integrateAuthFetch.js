const fs = require('fs');

const targets = [
  'frontend/src/app/admin/administrators/page.tsx',
  'frontend/src/app/admin/cms/editor/page.tsx',
  'frontend/src/app/admin/data-import/page.tsx',
  'frontend/src/app/admin/media/page.tsx',
  'frontend/src/app/admin/page.tsx',
  'frontend/src/app/dashboard/page.tsx',
  'frontend/src/app/dashboard/shortlist/page.tsx'
];

targets.forEach(t => {
  let content = fs.readFileSync(t, 'utf8');
  if (!content.includes('authFetch')) {
    content = "import { authFetch } from '@/lib/authFetch';\n" + content;
    // Replace fetch('/api/... or fetch(`/api/... with authFetch('/api/...
    content = content.replace(/fetch\((['`]\/api\/[^)]+)\)/g, 'authFetch($1)');
    fs.writeFileSync(t, content, 'utf8');
    console.log('Successfully integrated authFetch in ' + t);
  }
});
