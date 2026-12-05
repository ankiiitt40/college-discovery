const fs = require('fs');
const filePath = 'frontend/src/components/CollegeCard.tsx';
let content = fs.readFileSync(filePath, 'utf8');

const oldImports = `import { useToast } from '@/components/Toast';
import { getIsolatedPlacementReport, getVerifiedCutoff } from '@/lib/verifiedDataSelectors';`;

const newImports = `import { useToast } from '@/components/Toast';
import { getIsolatedPlacementReport, getVerifiedCutoff } from '@/lib/verifiedDataSelectors';
import { useCompareStore } from '@/lib/stores/useCompareStore';
import { Scale } from 'lucide-react';`;

const oldState = `  const [isFlipped, setIsFlipped] = useState(false);
  const [copied, setCopied] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const [transformStyle, setTransformStyle] = useState('');
  const { success } = useToast();`;

const newState = `  const [isFlipped, setIsFlipped] = useState(false);
  const [copied, setCopied] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const [transformStyle, setTransformStyle] = useState('');
  const { success, info } = useToast();
  const { selectedItems, addProgramme, removeProgramme } = useCompareStore();`;

const oldActionRow = `            <div className="flex items-center gap-2">
              <Link
                href={\`/colleges/\${college.slug}\`}
                className="px-3.5 py-2 rounded-lg bg-ttp-forest text-white text-xs font-semibold hover:bg-ttp-forestLight transition-all active:scale-95 inline-flex items-center gap-1 shadow-sm"
              >
                <span>View Details</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>`;

const newActionRow = `            <div className="flex items-center gap-2">
              {primaryProgramme && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    const isSelected = selectedItems.some((i) => i.programmeId === primaryProgramme.id);
                    if (isSelected) {
                      removeProgramme(primaryProgramme.id);
                      info(\`Removed \${primaryProgramme.degree_type} from compare tray\`);
                    } else {
                      const added = addProgramme({
                        collegeId: college.id,
                        collegeName: college.name,
                        shortCode: college.short_code || college.name,
                        programmeId: primaryProgramme.id,
                        programmeName: primaryProgramme.name,
                        degreeType: primaryProgramme.degree_type,
                        thumbnailUrl: college.logo_url || college.banner_url,
                      });
                      if (added) {
                        success(\`Added \${college.short_code || college.name} to comparison tray\`);
                      } else {
                        info('Comparison limit reached (max 3 programmes)');
                      }
                    }
                  }}
                  className={\`p-2 rounded-lg text-xs font-semibold border transition-all active:scale-95 inline-flex items-center gap-1 \${
                    selectedItems.some((i) => i.programmeId === primaryProgramme.id)
                      ? 'bg-[#123C35] text-white border-[#123C35]'
                      : 'bg-[#FAF8F5] text-[#123C35] border-[#E2DDD2] hover:bg-[#EFECE4]'
                  }\`}
                  title="Compare this college"
                >
                  <Scale className="w-3.5 h-3.5" />
                </button>
              )}
              <Link
                href={\`/colleges/\${college.slug}\`}
                className="px-3.5 py-2 rounded-lg bg-ttp-forest text-white text-xs font-semibold hover:bg-ttp-forestLight transition-all active:scale-95 inline-flex items-center gap-1 shadow-sm"
              >
                <span>View Details</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>`;

const normalizedContent = content.replace(/\\r\\n/g, '\\n');
const normalizedOldImports = oldImports.replace(/\\r\\n/g, '\\n');
const normalizedOldState = oldState.replace(/\\r\\n/g, '\\n');
const normalizedOldActionRow = oldActionRow.replace(/\\r\\n/g, '\\n');

if (
  normalizedContent.includes(normalizedOldImports) &&
  normalizedContent.includes(normalizedOldState) &&
  normalizedContent.includes(normalizedOldActionRow)
) {
  let updated = normalizedContent.replace(normalizedOldImports, newImports);
  updated = updated.replace(normalizedOldState, newState);
  updated = updated.replace(normalizedOldActionRow, newActionRow);
  fs.writeFileSync(filePath, updated, 'utf8');
  console.log('Successfully wired useCompareStore into CollegeCard.tsx');
} else {
  console.error('Failed to match CollegeCard target strings');
}
