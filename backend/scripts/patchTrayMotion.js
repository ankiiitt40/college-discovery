const fs = require('fs');
const filePath = 'frontend/src/app/colleges/CollegesDirectory.tsx';
let content = fs.readFileSync(filePath, 'utf8');

// Ensure motion is imported
if (!content.includes("import { motion, AnimatePresence } from 'framer-motion';")) {
  content = content.replace(
    "import React, { useState } from 'react';",
    "import React, { useState } from 'react';\nimport { motion, AnimatePresence } from 'framer-motion';"
  );
}

const oldTray = `      {/* Floating Comparison Tray (Sticky persistent tray passing selected IDs) */}
      {selectedItems.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-[#123C35] text-white rounded-2xl shadow-2xl border border-white/20 transition-all duration-300 max-w-2xl w-[92vw] overflow-hidden">`;

const newTray = `      {/* Floating Comparison Tray (Sticky persistent tray passing selected IDs with Motion) */}
      <AnimatePresence>
        {selectedItems.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.95 }}
            transition={{ type: 'spring', damping: 25, stiffness: 350 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-[#123C35] text-white rounded-2xl shadow-2xl border border-white/20 max-w-2xl w-[92vw] overflow-hidden"
          >`;

const oldTrayEnd = `            </div>
          )}
        </div>
      )}`;

const newTrayEnd = `            </div>
          )}
          </motion.div>
        )}
      </AnimatePresence>`;

const normalizedContent = content.replace(/\\r\\n/g, '\\n');
const normalizedOldTray = oldTray.replace(/\\r\\n/g, '\\n');
const normalizedOldTrayEnd = oldTrayEnd.replace(/\\r\\n/g, '\\n');

if (normalizedContent.includes(normalizedOldTray) && normalizedContent.includes(normalizedOldTrayEnd)) {
  let updated = normalizedContent.replace(normalizedOldTray, newTray);
  updated = updated.replace(normalizedOldTrayEnd, newTrayEnd);
  fs.writeFileSync(filePath, updated, 'utf8');
  console.log('Successfully added Motion spring dock to CollegesDirectory.tsx');
} else {
  console.error('Failed to match comparison tray target strings in CollegesDirectory');
}
