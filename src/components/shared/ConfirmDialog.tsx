'use client';

import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@potta/components/shadcn/dialog';
import { Button } from '@potta/components/shadcn/button';
import { AppSpinner } from '@/components/ui/loaders';

/** Keeps the text while the box closes; by then the caller has often cleared what it was about. */
const KeepWhileClosing = React.memo(
  function KeepWhileClosing({ children }: { open: boolean; children: React.ReactNode }) {
    return <>{children}</>;
  },
  (_previous, next) => !next.open,
);

/**
 * The one confirmation box: title, one sentence, Cancel, then the action. Use it for every delete
 * and every step that cannot be taken back. While the action runs it shows a spinner and stays open.
 */
export default function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmText = 'Confirm',
  destructive = true,
  isLoading = false,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: React.ReactNode;
  confirmText?: string;
  destructive?: boolean;
  isLoading?: boolean;
  /** Return the promise to keep the spinner until it is done. The caller closes the box. */
  onConfirm: () => unknown;
}) {
  const [running, setRunning] = useState(false);
  const pending = running || isLoading;

  const confirm = async () => {
    setRunning(true);
    try {
      await onConfirm();
    } catch {
      // The action shows its own error; the box stays open to try again.
    } finally {
      setRunning(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!pending) onOpenChange(next);
      }}
    >
      <DialogContent
        role="alertdialog"
        showClose={false}
        className="max-w-md"
        // An answer is needed: a click beside the box is not one.
        onInteractOutside={(event) => event.preventDefault()}
      >
        <KeepWhileClosing open={open}>
          <DialogHeader className="space-y-2 text-left">
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription asChild>
              <div className={description ? undefined : 'sr-only'}>{description ?? title}</div>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:space-x-0">
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
              Cancel
            </Button>
            <Button
              variant={destructive ? 'destructive' : 'default'}
              onClick={() => void confirm()}
              disabled={pending}
              aria-busy={pending}
            >
              {pending ? <AppSpinner size={16} className="text-current" /> : null}
              {confirmText}
            </Button>
          </DialogFooter>
        </KeepWhileClosing>
      </DialogContent>
    </Dialog>
  );
}
