'use client';

import DeleteDialog from '@/components/shared/DeleteDialog';
import useDeleteVendor from '../hooks/useDeleteVendor';

export default function DeleteModal({
  vendorID,
  open,
  setOpen,
}: {
  vendorID: string;
  open: boolean;
  setOpen: (open: boolean) => void;
}) {
  const remove = useDeleteVendor();
  return <DeleteDialog open={open} setOpen={setOpen} noun="vendor" onDelete={() => remove.mutateAsync(vendorID)} />;
}
