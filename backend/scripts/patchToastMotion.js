const fs = require('fs');
const filePath = 'frontend/src/components/Toast.tsx';
let content = fs.readFileSync(filePath, 'utf8');

const oldHeader = `'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, Loader2, X } from 'lucide-react';`;

const newHeader = `'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, Loader2, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';`;

const oldContainer = `      {/* Global Toast Notification Container with Safe-Area Awareness */}
      <div
        className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
        aria-live="polite"
        role="region"
        aria-label="Notifications"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role="alert"
            className={\`pointer-events-auto flex items-center justify-between gap-3 p-3.5 rounded-2xl shadow-xl border backdrop-blur-md transition-all duration-300 transform translate-y-0 animate-in fade-in slide-in-from-bottom-2 \${
              t.type === 'success'
                ? 'bg-[#123C35] text-white border-[#123C35]/80'
                : t.type === 'error'
                ? 'bg-[#991B1B] text-white border-red-700'
                : t.type === 'warning'
                ? 'bg-[#78350F] text-white border-amber-600'
                : t.type === 'loading'
                ? 'bg-[#172126] text-white border-gray-700'
                : 'bg-white text-[#172126] border-[#E2DDD2]'
            }\`}
          >
            <div className="flex items-center gap-2.5">
              {t.type === 'success' && <CheckCircle2 className="w-4 h-4 text-[#D9F36D] flex-shrink-0" />}
              {t.type === 'error' && <AlertCircle className="w-4 h-4 text-[#FCA5A5] flex-shrink-0" />}
              {t.type === 'warning' && <AlertTriangle className="w-4 h-4 text-[#FCD34D] flex-shrink-0" />}
              {t.type === 'loading' && <Loader2 className="w-4 h-4 text-[#D9F36D] animate-spin flex-shrink-0" />}
              {t.type === 'info' && <Info className="w-4 h-4 text-[#123C35] flex-shrink-0" />}
              <span className="text-xs font-semibold leading-snug">{t.message}</span>
            </div>

            <button
              onClick={() => dismiss(t.id)}
              className="p-1 rounded-lg hover:bg-white/10 transition-colors flex-shrink-0 text-white/70 hover:text-white"
              aria-label="Close notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>`;

const newContainer = `      {/* Global Toast Notification Container with Framer Motion AnimatePresence */}
      <div
        className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
        aria-live="polite"
        role="region"
        aria-label="Notifications"
      >
        <AnimatePresence mode="popLayout">
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              role="alert"
              layout
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              className={\`pointer-events-auto flex items-center justify-between gap-3 p-3.5 rounded-2xl shadow-xl border backdrop-blur-md \${
                t.type === 'success'
                  ? 'bg-[#123C35] text-white border-[#123C35]/80'
                  : t.type === 'error'
                  ? 'bg-[#991B1B] text-white border-red-700'
                  : t.type === 'warning'
                  ? 'bg-[#78350F] text-white border-amber-600'
                  : t.type === 'loading'
                  ? 'bg-[#172126] text-white border-gray-700'
                  : 'bg-white text-[#172126] border-[#E2DDD2]'
              }\`}
            >
              <div className="flex items-center gap-2.5">
                {t.type === 'success' && <CheckCircle2 className="w-4 h-4 text-[#D9F36D] flex-shrink-0" />}
                {t.type === 'error' && <AlertCircle className="w-4 h-4 text-[#FCA5A5] flex-shrink-0" />}
                {t.type === 'warning' && <AlertTriangle className="w-4 h-4 text-[#FCD34D] flex-shrink-0" />}
                {t.type === 'loading' && <Loader2 className="w-4 h-4 text-[#D9F36D] animate-spin flex-shrink-0" />}
                {t.type === 'info' && <Info className="w-4 h-4 text-[#123C35] flex-shrink-0" />}
                <span className="text-xs font-semibold leading-snug">{t.message}</span>
              </div>

              <button
                onClick={() => dismiss(t.id)}
                className="p-1 rounded-lg hover:bg-white/10 transition-colors flex-shrink-0 text-white/70 hover:text-white"
                aria-label="Close notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>`;

const normalizedContent = content.replace(/\\r\\n/g, '\\n');
const normalizedOldHeader = oldHeader.replace(/\\r\\n/g, '\\n');
const normalizedOldContainer = oldContainer.replace(/\\r\\n/g, '\\n');

if (normalizedContent.includes(normalizedOldHeader) && normalizedContent.includes(normalizedOldContainer)) {
  let updated = normalizedContent.replace(normalizedOldHeader, newHeader);
  updated = updated.replace(normalizedOldContainer, newContainer);
  fs.writeFileSync(filePath, updated, 'utf8');
  console.log('Successfully updated Toast.tsx with Framer Motion AnimatePresence');
} else {
  console.error('Failed to match Toast.tsx target strings');
}
