const fs = require('fs');
const filePath = 'frontend/src/app/colleges/[slug]/page.tsx';
let content = fs.readFileSync(filePath, 'utf8');

const oldImports = `import Link from 'next/link';
import {
  MapPin,
  ShieldCheck,
  Building,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Calendar,
  Layers,
  Award,
  Video,
  ArrowLeft,
} from 'lucide-react';`;

const newImports = `import Link from 'next/link';
import {
  MapPin,
  ShieldCheck,
  Building,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Calendar,
  Layers,
  Award,
  Video,
  ArrowLeft,
} from 'lucide-react';
import { CutoffTrendChart } from '@/components/charts/CutoffTrendChart';`;

const oldCutoffSection = `              {/* Cutoff Details */}
              {prog.cutoffs && prog.cutoffs.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-bold text-gray-800 block">Cutoff Percentiles:</span>
                  <div className="space-y-1.5 text-xs">
                    {prog.cutoffs.map((cutoff) => (
                      <div
                        key={cutoff.id}
                        className="flex items-center justify-between p-2 rounded-lg bg-gray-50 border border-gray-100"
                      >
                        <span className="text-gray-600">
                          {cutoff.candidature_type} ({cutoff.category})
                        </span>
                        <span className="font-mono font-bold text-ttp-red">
                          {cutoff.percentile_cutoff.toFixed(4)}%ile
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}`;

const newCutoffSection = `              {/* Cutoff Details & Trend Visualization */}
              {prog.cutoffs && prog.cutoffs.length > 0 && (
                <div className="space-y-3">
                  <span className="text-xs font-bold text-gray-800 block">Verified Cutoffs & Rounds:</span>
                  
                  {/* Recharts Progression Chart */}
                  <CutoffTrendChart
                    collegeName={college.short_code || college.name}
                    data={prog.cutoffs
                      .filter((c) => c.verification_status === 'verified')
                      .map((c) => ({
                        round: \`Round \${c.cap_round || 1}\`,
                        percentile: c.percentile_cutoff,
                      }))}
                  />

                  <div className="space-y-1.5 text-xs">
                    {prog.cutoffs.map((cutoff) => (
                      <div
                        key={cutoff.id}
                        className="flex items-center justify-between p-2 rounded-lg bg-gray-50 border border-gray-100"
                      >
                        <span className="text-gray-600">
                          {cutoff.candidature_type} ({cutoff.category})
                        </span>
                        <span className="font-mono font-bold text-ttp-red">
                          {cutoff.percentile_cutoff.toFixed(4)}%ile
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}`;

const normalizedContent = content.replace(/\\r\\n/g, '\\n');
const normalizedOldImports = oldImports.replace(/\\r\\n/g, '\\n');
const normalizedOldCutoff = oldCutoffSection.replace(/\\r\\n/g, '\\n');

if (normalizedContent.includes(normalizedOldImports) && normalizedContent.includes(normalizedOldCutoff)) {
  let updated = normalizedContent.replace(normalizedOldImports, newImports);
  updated = updated.replace(normalizedOldCutoff, newCutoffSection);
  fs.writeFileSync(filePath, updated, 'utf8');
  console.log('Successfully connected CutoffTrendChart to colleges/[slug]/page.tsx');
} else {
  console.error('Failed to match College profile targets');
}
