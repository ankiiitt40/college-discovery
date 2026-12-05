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
  if (content.startsWith("import { authFetch } from '@/lib/authFetch';\n'use client';")) {
    content = content.replace("import { authFetch } from '@/lib/authFetch';\n'use client';", "'use client';\n\nimport { authFetch } from '@/lib/authFetch';");
    fs.writeFileSync(t, content, 'utf8');
    console.log('Fixed use client order in ' + t);
  }
});
