const fs = require('fs');

function scanAlerts(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split('\n');
  lines.forEach((l, i) => {
    if (l.includes('alert(')) {
      console.log(`${filePath}:${i + 1}: ${l.trim()}`);
    }
  });
}

scanAlerts('frontend/src/app/admin/page.tsx');
scanAlerts('frontend/src/app/admin/administrators/page.tsx');
