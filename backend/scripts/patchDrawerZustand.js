const fs = require('fs');
const filePath = 'frontend/src/components/QuickPreviewDrawer.tsx';
let content = fs.readFileSync(filePath, 'utf8');

const oldImports = `import { useToast } from '@/components/Toast';
import { getVerifiedCutoff, getIsolatedPlacementReport } from '@/lib/verifiedDataSelectors';`;

const newImports = `import { useToast } from '@/components/Toast';
import { getVerifiedCutoff, getIsolatedPlacementReport } from '@/lib/verifiedDataSelectors';
import { useCompareStore } from '@/lib/stores/useCompareStore';`;

const oldProps = `interface QuickPreviewDrawerProps {
  college: CollegeWithDetails | null;
  isOpen: boolean;
  onClose: () => void;
  onToggleCompare?: (programmeId: string) => void;
  isComparing?: boolean;
}

export function QuickPreviewDrawer({
  college,
  isOpen,
  onClose,
  onToggleCompare,
  isComparing = false,
}: QuickPreviewDrawerProps) {`;

const newProps = `interface QuickPreviewDrawerProps {
  college: CollegeWithDetails | null;
  isOpen: boolean;
  onClose: () => void;
  onToggleCompare?: (programmeId: string) => void;
  isComparing?: boolean;
}

export function QuickPreviewDrawer({
  college,
  isOpen,
  onClose,
  onToggleCompare,
  isComparing = false,
}: QuickPreviewDrawerProps) {
  const { selectedItems, addProgramme, removeProgramme } = useCompareStore();`;

const oldCompareFooter = `        {/* Action Footer */}
        <div className="p-5 bg-white border-t border-[#E2DDD2] flex items-center gap-3">
          {onToggleCompare && activeProg && (
            <button
              onClick={() => onToggleCompare(activeProg.id)}
              className={\`py-3 px-3.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-colors \${
                isComparing
                  ? 'bg-[#123C35] text-white border-[#123C35]'
                  : 'bg-[#FAF8F5] text-[#123C35] border-[#E2DDD2] hover:bg-[#EFECE4]'
              }\`}
            >
              <Scale className="w-3.5 h-3.5" />
              <span>{isComparing ? 'In Tray' : 'Compare'}</span>
            </button>
          )}`;

const newCompareFooter = `        {/* Action Footer */}
        <div className="p-5 bg-white border-t border-[#E2DDD2] flex items-center gap-3">
          {activeProg && (
            <button
              onClick={() => {
                if (onToggleCompare) {
                  onToggleCompare(activeProg.id);
                } else {
                  const inStore = selectedItems.some((i) => i.programmeId === activeProg.id);
                  if (inStore) {
                    removeProgramme(activeProg.id);
                    info(\`Removed \${activeProg.degree_type} from comparison tray\`);
                  } else {
                    const added = addProgramme({
                      collegeId: college.id,
                      collegeName: college.name,
                      shortCode: college.short_code || college.name,
                      programmeId: activeProg.id,
                      programmeName: activeProg.name,
                      degreeType: activeProg.degree_type,
                      thumbnailUrl: college.logo_url || college.banner_url,
                    });
                    if (added) {
                      success(\`Added \${activeProg.degree_type} to comparison tray\`);
                    } else {
                      info('Comparison tray limit reached (max 3 programmes)');
                    }
                  }
                }
              }}
              className={\`py-3 px-3.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-colors \${
                selectedItems.some((i) => i.programmeId === activeProg.id) || isComparing
                  ? 'bg-[#123C35] text-white border-[#123C35]'
                  : 'bg-[#FAF8F5] text-[#123C35] border-[#E2DDD2] hover:bg-[#EFECE4]'
              }\`}
            >
              <Scale className="w-3.5 h-3.5" />
              <span>
                {selectedItems.some((i) => i.programmeId === activeProg.id) || isComparing
                  ? 'In Tray'
                  : 'Compare'}
              </span>
            </button>
          )}`;

const normalizedContent = content.replace(/\\r\\n/g, '\\n');
const normalizedOldImports = oldImports.replace(/\\r\\n/g, '\\n');
const normalizedOldProps = oldProps.replace(/\\r\\n/g, '\\n');
const normalizedOldFooter = oldCompareFooter.replace(/\\r\\n/g, '\\n');

if (
  normalizedContent.includes(normalizedOldImports) &&
  normalizedContent.includes(normalizedOldProps) &&
  normalizedContent.includes(normalizedOldFooter)
) {
  let updated = normalizedContent.replace(normalizedOldImports, newImports);
  updated = updated.replace(normalizedOldProps, newProps);
  updated = updated.replace(normalizedOldFooter, newCompareFooter);
  fs.writeFileSync(filePath, updated, 'utf8');
  console.log('Successfully wired useCompareStore into QuickPreviewDrawer.tsx');
} else {
  console.error('Failed to match QuickPreviewDrawer target strings');
}
