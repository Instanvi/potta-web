'use client';

import DeleteDialog from '@/components/shared/DeleteDialog';
import useDeleteProduct from '../_hooks/useDeleteProduct';

export default function DeleteModal({
  productID,
  open,
  setOpen,
}: {
  productID: string;
  open: boolean;
  setOpen: (open: boolean) => void;
}) {
  const remove = useDeleteProduct();
  return <DeleteDialog open={open} setOpen={setOpen} noun="product" onDelete={() => remove.mutateAsync(productID)} />;
}
