'use client';

import DeleteDialog from '@/components/shared/DeleteDialog';
import { useDeleteVoucher } from '../_hooks/hooks';

export default function DeleteModal({
  voucherID,
  open,
  setOpen,
}: {
  voucherID: string;
  open: boolean;
  setOpen: (open: boolean) => void;
}) {
  const remove = useDeleteVoucher();
  return <DeleteDialog open={open} setOpen={setOpen} noun="voucher" onDelete={() => remove.mutateAsync(voucherID)} />;
}
