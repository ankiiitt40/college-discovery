'use client';

import React from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary';
  pending?: boolean;
  onConfirm: () => void | Promise<void>;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  pending = false,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={(next: boolean) => !pending && onOpenChange(next)}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[110] bg-black/50 backdrop-blur-xs" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-[111] max-h-[90vh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl border border-[#E2DDD2] bg-[#F7F5EF] p-6 shadow-2xl focus:outline-none">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                  variant === 'danger' ? 'bg-red-100 text-red-700' : 'bg-[#E4EDE6] text-[#123C35]'
                }`}
              >
                <AlertTriangle className="h-4 w-4" />
              </div>
              <Dialog.Title className="text-base font-bold text-[#172126]">
                {title}
              </Dialog.Title>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                disabled={pending}
                className="rounded-lg p-1 text-gray-400 hover:bg-white hover:text-gray-700 disabled:opacity-40"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>

          <Dialog.Description className="mt-3 text-xs leading-relaxed text-[#4B5563]">
            {description}
          </Dialog.Description>

          <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
            <Dialog.Close asChild>
              <button
                type="button"
                disabled={pending}
                className="rounded-xl border border-[#D5CEBF] bg-white px-4 py-2 text-xs font-semibold text-[#172126] hover:bg-[#FAF8F5] disabled:opacity-50"
              >
                {cancelLabel}
              </button>
            </Dialog.Close>
            <button
              type="button"
              disabled={pending}
              onClick={onConfirm}
              className={`rounded-xl px-4 py-2 text-xs font-bold text-white transition-colors disabled:opacity-60 ${
                variant === 'danger'
                  ? 'bg-red-600 hover:bg-red-700'
                  : 'bg-[#123C35] hover:bg-[#1B544B]'
              }`}
            >
              {pending ? 'Processing...' : confirmLabel}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
