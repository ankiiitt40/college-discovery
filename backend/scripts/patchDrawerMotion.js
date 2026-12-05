const fs = require('fs');
const filePath = 'frontend/src/components/QuickPreviewDrawer.tsx';
let content = fs.readFileSync(filePath, 'utf8');

const oldImports = `import React, { useEffect, useState, useRef } from 'react';
import Link from 'next/link';`;

const newImports = `import React, { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';`;

const oldRender = `  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-college-title"
      className="fixed inset-0 z-50 flex justify-end animate-in fade-in duration-200"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Surface */}
      <div
        ref={drawerRef}
        className="relative w-full max-w-lg bg-[#FAF8F5] text-[#172126] h-full shadow-2xl flex flex-col z-10 border-l border-[#E2DDD2] overflow-hidden"
      >`;

const newRender = `  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="drawer-college-title"
          className="fixed inset-0 z-50 flex justify-end"
        >
          {/* Motion Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Motion Drawer Surface */}
          <motion.div
            ref={drawerRef}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            className="relative w-full max-w-lg bg-[#FAF8F5] text-[#172126] h-full shadow-2xl flex flex-col z-10 border-l border-[#E2DDD2] overflow-hidden"
          >`;

const oldEnd = `        </div>
      </div>
    </div>
  );
}`;

const newEnd = `        </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}`;

const normalizedContent = content.replace(/\\r\\n/g, '\\n');
const normalizedOldImports = oldImports.replace(/\\r\\n/g, '\\n');
const normalizedOldRender = oldRender.replace(/\\r\\n/g, '\\n');
const normalizedOldEnd = oldEnd.replace(/\\r\\n/g, '\\n');

if (
  normalizedContent.includes(normalizedOldImports) &&
  normalizedContent.includes(normalizedOldRender) &&
  normalizedContent.includes(normalizedOldEnd)
) {
  let updated = normalizedContent.replace(normalizedOldImports, newImports);
  updated = updated.replace(normalizedOldRender, newRender);
  updated = updated.replace(normalizedOldEnd, newEnd);
  fs.writeFileSync(filePath, updated, 'utf8');
  console.log('Successfully updated QuickPreviewDrawer.tsx with Framer Motion transitions');
} else {
  console.error('Failed to match QuickPreviewDrawer motion targets');
}
