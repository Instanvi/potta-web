'use client';

import type { ReactNode } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/shadcn/dialog';
import { cn } from '@/lib/utils';

type Props = {
  title?: string;
  /** Widest it may get, for example `max-w-md`. */
  width?: string;
  children: ReactNode;
  open: boolean;
  setOpen: (value: boolean) => void;
};

/** Titled box in the middle of the screen. To ask "are you sure?", use ConfirmDialog. */
export default function Modal({ title, children, width = 'max-w-2xl', open, setOpen }: Props) {
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent aria-describedby={undefined} className={cn('block p-0', width)}>
        <DialogTitle className={title ? 'px-6 pb-2 pr-12 pt-6' : 'sr-only'}>{title ?? 'Dialog'}</DialogTitle>
        {children}
      </DialogContent>
    </Dialog>
  );
}
