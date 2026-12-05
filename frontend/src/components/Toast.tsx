'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, Loader2, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export type ToastType = 'success' | 'error' | 'warning' | 'info' | 'loading';

export interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
  duration?: number;
  action?: {
    label: string;
    onClick: () => void;
  };
}

interface ToastContextType {
  toast: (message: string, type?: ToastType, duration?: number) => string;
  success: (message: string, duration?: number) => string;
  error: (message: string, duration?: number) => string;
  warning: (message: string, duration?: number) => string;
  info: (message: string, duration?: number) => string;
  loading: (message: string) => string;
  dismiss: (id: string) => void;
  promise: <T>(
    promise: Promise<T>,
    msgs: { loading: string; success: string | ((data: T) => string); error: string | ((err: any) => string) }
  ) => Promise<T>;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (message: string, type: ToastType = 'info', duration?: number): string => {
      const id = Math.random().toString(36).substring(2, 9);
      const autoDismissDuration =
        duration !== undefined
          ? duration
          : type === 'error'
          ? 5000
          : type === 'loading'
          ? 0 // loading toasts don't auto dismiss
          : 3500;

      setToasts((prev) => {
        // Suppress duplicates within active toasts and cap to 3 max simultaneous toasts
        const filtered = prev.filter((t) => t.message.trim().toLowerCase() !== message.trim().toLowerCase());
        return [...filtered.slice(-2), { id, message, type, duration: autoDismissDuration }];
      });

      if (autoDismissDuration > 0) {
        setTimeout(() => {
          dismiss(id);
        }, autoDismissDuration);
      }

      return id;
    },
    [dismiss]
  );

  const success = useCallback((msg: string, d?: number) => addToast(msg, 'success', d), [addToast]);
  const error = useCallback((msg: string, d?: number) => addToast(msg, 'error', d), [addToast]);
  const warning = useCallback((msg: string, d?: number) => addToast(msg, 'warning', d), [addToast]);
  const info = useCallback((msg: string, d?: number) => addToast(msg, 'info', d), [addToast]);
  const loading = useCallback((msg: string) => addToast(msg, 'loading', 0), [addToast]);

  const promise = useCallback(
    async <T,>(
      prom: Promise<T>,
      msgs: { loading: string; success: string | ((data: T) => string); error: string | ((err: any) => string) }
    ): Promise<T> => {
      const toastId = loading(msgs.loading);
      try {
        const result = await prom;
        dismiss(toastId);
        const successMsg = typeof msgs.success === 'function' ? msgs.success(result) : msgs.success;
        success(successMsg);
        return result;
      } catch (err: any) {
        dismiss(toastId);
        const errorMsg = typeof msgs.error === 'function' ? msgs.error(err) : msgs.error;
        error(errorMsg);
        throw err;
      }
    },
    [loading, dismiss, success, error]
  );

  return (
    <ToastContext.Provider value={{ toast: addToast, success, error, warning, info, loading, dismiss, promise }}>
      {children}

      {/* Global Toast Notification Container with Framer Motion AnimatePresence */}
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
              className={`pointer-events-auto flex items-center justify-between gap-3 p-3.5 rounded-2xl shadow-xl border backdrop-blur-md ${
                t.type === 'success'
                  ? 'bg-[#123C35] text-white border-[#123C35]/80'
                  : t.type === 'error'
                  ? 'bg-[#991B1B] text-white border-red-700'
                  : t.type === 'warning'
                  ? 'bg-[#78350F] text-white border-amber-600'
                  : t.type === 'loading'
                  ? 'bg-[#172126] text-white border-gray-700'
                  : 'bg-white text-[#172126] border-[#E2DDD2]'
              }`}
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
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
