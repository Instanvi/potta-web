'use client';

import type { ReactNode } from 'react';
import ConfirmDialog from '@/components/shared/ConfirmDialog';

interface Props {
  open: boolean;
  title: string;
  message: ReactNode;
  confirmText?: string;
  danger?: boolean;
  isLoading?: boolean;
  onConfirm: () => unknown;
  onClose: () => void;
}

/** The shared confirmation box, for screens that keep the open record in state. */
export default function ConfirmModal({ open, title, message, confirmText, danger = false, isLoading, onConfirm, onClose }: Props) {
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title={title}
      description={message}
      confirmText={confirmText}
      destructive={danger}
      isLoading={isLoading}
      onConfirm={onConfirm}
    />
  );
}
