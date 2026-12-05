const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const rootDir = path.resolve(__dirname, '../..');
const stagingDir = path.join(rootDir, 'staging-clean-export');
if (fs.existsSync(stagingDir)) {
  fs.rmSync(stagingDir, { recursive: true, force: true });
}
fs.mkdirSync(stagingDir, { recursive: true });

function getAllCleanFiles(dir, baseDir = dir) {
  let results = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const e of entries) {
    const full = path.join(dir, e.name);
    const rel = path.relative(baseDir, full).split(path.sep).join('/');
    const segments = rel.split('/');
    if (
      segments.includes('node_modules') ||
      segments.includes('.next') ||
      segments.includes('.git') ||
      segments.includes('.gemini') ||
      segments.includes('staging-clean-export') ||
      (e.name.startsWith('.env') && !e.name.endsWith('.example')) ||
      e.name.endsWith('.log') ||
      e.name.endsWith('.zip')
    ) {
      continue;
    }
    if (e.isDirectory()) {
      results = results.concat(getAllCleanFiles(full, baseDir));
    } else {
      results.push({ full, rel });
    }
  }
  return results;
}

const cleanFiles = getAllCleanFiles(rootDir);
console.log(`Copying ${cleanFiles.length} clean verified files to staging...`);
for (const file of cleanFiles) {
  const dest = path.join(stagingDir, file.rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(file.full, dest);
}

const zipDest = path.join(rootDir, 'ttp-clean-repository-export.zip');
if (fs.existsSync(zipDest)) fs.unlinkSync(zipDest);

const psScript = `
$ProgressPreference = 'SilentlyContinue';
Compress-Archive -Path '${stagingDir}\\*' -DestinationPath '${zipDest}' -Force;
`;
const scriptPath = path.join(rootDir, 'backend/scripts/runStagingZip.ps1');
fs.writeFileSync(scriptPath, psScript, 'utf8');
execSync(`powershell -ExecutionPolicy Bypass -File "${scriptPath}"`, { stdio: 'inherit' });
fs.unlinkSync(scriptPath);
fs.rmSync(stagingDir, { recursive: true, force: true });

const stat = fs.statSync(zipDest);
console.log(`Verified Clean ZIP Created at ${zipDest}. Size: ${(stat.size / 1024).toFixed(2)} KB`);

// Self-audit: List contents of generated ZIP
const listScript = `
$ProgressPreference = 'SilentlyContinue';
Add-Type -AssemblyName System.IO.Compression.FileSystem;
$zip = [System.IO.Compression.ZipFile]::OpenRead('${zipDest}');
$entries = $zip.Entries;
Write-Host "Total ZIP Entries: " $entries.Count;
$forbidden = $entries | Where-Object { 
  $_.FullName -match 'node_modules' -or 
  $_.FullName -match '\\.next' -or 
  ($_.FullName -match '\\.env' -and $_.FullName -notmatch '\\.example') 
};
if ($forbidden.Count -gt 0) {
  Write-Host "CRITICAL AUDIT FAILURE: Forbidden files found inside ZIP:" -ForegroundColor Red;
  $forbidden | ForEach-Object { Write-Host $_.FullName };
  exit 1;
} else {
  Write-Host "AUDIT SUCCESS: Zero node_modules, zero .next, zero secret files inside ZIP." -ForegroundColor Green;
}
$zip.Dispose();
`;
const verifyScriptPath = path.join(rootDir, 'backend/scripts/verifyZip.ps1');
fs.writeFileSync(verifyScriptPath, listScript, 'utf8');
execSync(`powershell -ExecutionPolicy Bypass -File "${verifyScriptPath}"`, { stdio: 'inherit' });
fs.unlinkSync(verifyScriptPath);
