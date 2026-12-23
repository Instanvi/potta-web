'use client';

import DeleteDialog from '@/components/shared/DeleteDialog';
import useDeleteCustomer from '../hooks/useDeleteCustomer';

export default function DeleteModal({
  customerID,
  open,
  setOpen,
}: {
  customerID: string;
  open: boolean;
  setOpen: (open: boolean) => void;
}) {
  const remove = useDeleteCustomer();
  return <DeleteDialog open={open} setOpen={setOpen} noun="customer" onDelete={() => remove.mutateAsync(customerID)} />;
}
