'use client';

import type { ReactNode } from 'react';
import { toast } from 'sonner';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import { apiErrorMessage } from '@/app/(routes)/_shared/format';

/** Asks before deleting one record, then says how it went. */
export default function DeleteDialog({
  open,
  setOpen,
  noun,
  description = 'This cannot be undone.',
  onDelete,
}: {
  open: boolean;
  setOpen: (open: boolean) => void;
  /** What is deleted, in lower case: "customer". */
  noun: string;
  description?: ReactNode;
  onDelete: () => Promise<unknown>;
}) {
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={setOpen}
      title={`Delete ${noun}?`}
      description={description}
      confirmText="Delete"
      onConfirm={async () => {
        try {
          await onDelete();
          toast.success(`${noun.charAt(0).toUpperCase()}${noun.slice(1)} deleted`);
          setOpen(false);
        } catch (error) {
          toast.error(apiErrorMessage(error, `Could not delete the ${noun}. Try again.`));
          throw error;
        }
      }}
    />
  );
}
