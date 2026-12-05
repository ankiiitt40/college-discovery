const fs = require('fs');
const filePath = 'frontend/src/components/CompareSection.tsx';
let content = fs.readFileSync(filePath, 'utf8');

const oldHeader = `import { CollegeWithDetails, Programme } from '@shared/types/database.types';
import { getVerifiedCutoff, getIsolatedPlacementReport } from '@/lib/verifiedDataSelectors';`;

const newHeader = `import { CollegeWithDetails, Programme } from '@shared/types/database.types';
import { getVerifiedCutoff, getIsolatedPlacementReport } from '@/lib/verifiedDataSelectors';
import { useCompareStore } from '@/lib/stores/useCompareStore';`;

const oldEffect = `  // Support reading ?compare=c1,c2&programmes=p1,p2 URL parameters
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      const compareParam = url.searchParams.get('compare');
      const progParam = url.searchParams.get('programmes');

      if (compareParam) {
        const cIds = compareParam.split(',').filter(Boolean).slice(0, 3);
        const pIds = progParam ? progParam.split(',').filter(Boolean) : [];

        if (cIds.length >= 2) {
          const nextSlots = cIds.map((cid, idx) => {
            const col = colleges.find((c) => c.id === cid) || colleges[0];
            const matchingProg = col?.programmes.find((p) => p.id === pIds[idx]) || col?.programmes[0];
            return { collegeId: cid, programmeId: matchingProg?.id || '' };
          });
          setSlots(nextSlots);
        }
      }
    }
  }, [colleges]);`;

const newEffect = `  const { selectedItems } = useCompareStore();

  // Support reading from Zustand store and ?compare=c1,c2&programmes=p1,p2 URL parameters
  useEffect(() => {
    // 1. If Zustand store has 2 or 3 items, synchronize directly
    if (selectedItems && selectedItems.length >= 2) {
      const nextSlots = selectedItems.slice(0, 3).map((item) => ({
        collegeId: item.collegeId,
        programmeId: item.programmeId,
      }));
      setSlots(nextSlots);
      return;
    }

    // 2. Otherwise read from URL
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      const compareParam = url.searchParams.get('compare');
      const progParam = url.searchParams.get('programmes');

      if (compareParam) {
        const cIds = compareParam.split(',').filter(Boolean).slice(0, 3);
        const pIds = progParam ? progParam.split(',').filter(Boolean) : [];

        if (cIds.length >= 2) {
          const nextSlots = cIds.map((cid, idx) => {
            const col = colleges.find((c) => c.id === cid) || colleges[0];
            const matchingProg = col?.programmes.find((p) => p.id === pIds[idx]) || col?.programmes[0];
            return { collegeId: cid, programmeId: matchingProg?.id || '' };
          });
          setSlots(nextSlots);
        }
      }
    }
  }, [colleges, selectedItems]);`;

const normalizedContent = content.replace(/\\r\\n/g, '\\n');
const normalizedOldHeader = oldHeader.replace(/\\r\\n/g, '\\n');
const normalizedOldEffect = oldEffect.replace(/\\r\\n/g, '\\n');

if (normalizedContent.includes(normalizedOldHeader) && normalizedContent.includes(normalizedOldEffect)) {
  let updated = normalizedContent.replace(normalizedOldHeader, newHeader);
  updated = updated.replace(normalizedOldEffect, newEffect);
  fs.writeFileSync(filePath, updated, 'utf8');
  console.log('Successfully updated CompareSection.tsx with useCompareStore');
} else {
  console.error('Failed to match CompareSection target strings');
}
