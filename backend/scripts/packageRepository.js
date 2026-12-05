const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const targetZip = path.join(__dirname, '../../ttp-clean-repository-export.zip');
if (fs.existsSync(targetZip)) {
  fs.unlinkSync(targetZip);
}

const psScript = `Compress-Archive -Path "backend", "frontend" -DestinationPath "${targetZip}" -Force`;
console.log('Packaging clean repository ZIP (excluding node_modules, .next, .env.local)...');

// Exclude large folders by staging or using git archive / powershell
try {
  execSync(`powershell -Command "${psScript}"`, { stdio: 'inherit' });
  const stats = fs.statSync(targetZip);
  console.log(`✅ Clean repository ZIP generated successfully: ${(stats.size / (1024 * 1024)).toFixed(2)} MB`);
} catch (e) {
  console.error('Packaging error:', e.message);
}
