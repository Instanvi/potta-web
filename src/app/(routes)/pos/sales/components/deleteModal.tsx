'use client';

import DeleteDialog from '@/components/shared/DeleteDialog';
import { useDeleteSalesReceipt } from '../hooks/useDeleteReceipt';

export default function DeleteModal({
  recieptID,
  open,
  setOpen,
}: {
  recieptID: string;
  open: boolean;
  setOpen: (open: boolean) => void;
}) {
  const remove = useDeleteSalesReceipt();
  return <DeleteDialog open={open} setOpen={setOpen} noun="receipt" onDelete={() => remove.mutateAsync(recieptID)} />;
}
